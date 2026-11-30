import { detectDirection, getEmbeddingLevels, UNICODE_VERSION } from 'bidi-shaper'
import { graphemeSegments } from 'unicode-segmenter/grapheme'
import { diagnostic } from './protected-ranges.js'

export const unicodeBidiVersion = UNICODE_VERSION
export const unicodeGraphemeVersion = '17.0.0'
export const LRM = '\u200E'
export const RLM = '\u200F'
export const LRI = '\u2066'
export const RLI = '\u2067'
export const FSI = '\u2068'
export const PDI = '\u2069'
const ALM = '\u061C'
const controlOrText = /[\u061C\u200E\u200F\u202A-\u202E\u2066-\u2069]|[^\u061C\u200E\u200F\u202A-\u202E\u2066-\u2069\r\n\u2028\u2029]+/gu
const brackets = new Map([['(', ')'], ['[', ']'], ['{', '}'], ['«', '»'], ['（', '）']])

export function graphemeBoundaries(source) {
  const boundaries = new Uint8Array(source.length + 1)
  for (const { index } of graphemeSegments(source)) boundaries[index] = 1
  boundaries[source.length] = 1
  return boundaries
}

function appendRuns(runs, { text, start }, base) {
  const direction = base === 'rtl' ? 'ltr' : 'rtl'
  const parity = direction === 'rtl' ? 1 : 0
  const levels = getEmbeddingLevels(text, { direction: base })
  if (!levels.some(level => (level & 1) === parity)) return

  let codePointIndex = 0
  let first = -1
  let last = -1
  let allowedStart = 0
  function finish(limit) {
    if (first === -1) return
    let from = first
    let to = last
    const before = text.slice(allowedStart, first)
    const after = text.slice(last, limit)
    from -= before.match(/\p{Nd}+(?:[.,]\p{Nd}+)*$/u)?.[0].length ?? 0
    to += after.match(/^\p{Nd}+(?:[.,]\p{Nd}+)*/u)?.[0].length ?? 0
    if (direction === 'ltr') {
      to += text.slice(to, to + 3).match(/^(?:\+{1,2}|#)(?![+\p{L}\p{N}#])/u)?.[0].length ?? 0
    }
    const closing = brackets.get(text[from - 1])
    if (closing) {
      const numericTail = text.slice(to, limit).match(/^[ \t]+\p{Nd}+(?:[.,]\p{Nd}+)*/u)?.[0].length ?? 0
      if (text[to] === closing || (numericTail && text[to + numericTail] === closing)) {
        from--
        to += (text[to] === closing ? 0 : numericTail) + 1
      }
    }
    if (runs.length && runs.at(-1).end > start + from) from = runs.at(-1).end - start
    runs.push({ start: start + from, end: start + to, direction })
    first = -1
    last = -1
  }

  for (const { segment, index } of graphemeSegments(text)) {
    const matches = (levels[codePointIndex] & 1) === parity
    for (const character of segment) codePointIndex++
    if (!matches) {
      finish(index)
      allowedStart = index + segment.length
    } else if (detectDirection(segment) === direction) {
      if (first === -1) first = index
      last = index + segment.length
    }
  }
  finish(text.length)
}

export function analyzeUnit(source, unit, { useLeadingMark = true } = {}) {
  const scopes = []
  const stack = []
  const technical = []
  const textSlices = []
  const diagnostics = []
  const mathBoundaries = new Set(unit.parts.filter(part => part.type === 'math')
    .flatMap(part => [part.start - 1, part.end]))
  let base = 'auto'
  let anchor = null
  let leadingMark = null
  let multipleLeadingMarks = false
  let invalid = false
  let hasRli = false

  for (const part of unit.parts) {
    if (part.type !== 'text') {
      if (!stack.length) technical.push(part)
      else if (part.type === 'code' && stack.length === 1 && stack[0].start + 1 === part.start) {
        stack[0].codeEnd = part.end
      }
      continue
    }
    const literal = part.start !== undefined && part.value === source.slice(part.start, part.end)
    for (const token of part.value.matchAll(controlOrText)) {
      const text = token[0]
      const start = part.start + token.index
      if (text === LRI || text === RLI || text === FSI) {
        stack.push({ type: text, start, literal: part.literal, nested: false, part })
        hasRli ||= text === RLI
        if (stack.length > 1) stack[0].nested = true
        if (!literal) invalid = true
      } else if (text === PDI) {
        const opened = stack.pop()
        if (!opened || !literal) invalid = true
        else if (!stack.length) {
          scopes.push({
            type: opened.type, start: opened.start, end: start + 1,
            literal: opened.literal && part.literal, nested: opened.nested,
            textOnly: opened.part === part, wholeCode: opened.codeEnd === start
          })
        }
      } else if (/^[\u202A-\u202E]$/u.test(text)) {
        invalid = true
      } else if (text === LRM || text === RLM || text === ALM) {
        if (!stack.length && base === 'auto' && !(text === LRM && mathBoundaries.has(start))) {
          multipleLeadingMarks = leadingMark !== null
          leadingMark ??= { text, start, literal: part.literal }
          if (useLeadingMark) base = text === LRM ? 'ltr' : 'rtl'
        }
      } else if (!stack.length) {
        if (base === 'auto') {
          const direction = detectDirection(text)
          if (direction !== 'neutral') {
            base = direction
            if (part.literal) {
              for (const { segment, index } of graphemeSegments(text)) {
                if (detectDirection(segment) !== 'neutral') {
                  anchor = start + index
                  break
                }
              }
            }
          }
        }
        if (part.literal) textSlices.push({ text, start })
      }
    }
  }

  if (invalid || stack.length) {
    diagnostics.push(diagnostic('AMBIGUOUS_BIDI', 'Preserved a unit with ambiguous directional controls.', unit.start, unit.end))
    return { base, anchor: null, runs: [], scopes: [], technical: [], leadingMark: null, hasRli, diagnostics }
  }

  const runs = []
  if (base !== 'auto') {
    for (const slice of textSlices) appendRuns(runs, slice, base)
  }
  return { base, anchor, runs, scopes, technical, leadingMark, multipleLeadingMarks, hasRli, diagnostics }
}
