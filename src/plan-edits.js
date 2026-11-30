import { analyzeUnit, LRM, RLM, LRI, RLI, PDI } from './bidi-analysis.js'
import { diagnostic } from './protected-ranges.js'

const attention = /[*_~]/
const flankingSensitive = /[\s\p{P}\p{S}]/u

export function safeBoundary(source, ranges, boundaries, offset) {
  if (!boundaries[offset] || ranges.closedBoundaries.has(offset)) return false
  const left = source[offset - 1]
  const right = source[offset]
  // A control has neither Markdown whitespace nor punctuation semantics.
  return !(left && right && (
    (attention.test(left) && flankingSensitive.test(right)) ||
    (attention.test(right) && flankingSensitive.test(left))
  ))
}

export function planEdits(source, ranges, options, boundaries) {
  const insertions = []
  const diagnostics = []
  const unicode = options.mode === 'unicode'
  const canInsert = offset => safeBoundary(source, ranges, boundaries, offset)

  function insert(offset, text, kind, order) {
    insertions.push({ offset, text, kind, order })
  }

  function wrap(start, end, opener, closer, kind) {
    if (!canInsert(start) || !canInsert(end)) {
      diagnostics.push(diagnostic('UNSAFE_BOUNDARY', 'Preserved a span with an unsafe insertion boundary.', start, end))
      return
    }
    if (opener !== LRM || source[start - 1] !== LRM) insert(start, opener, kind, 3)
    if (closer !== LRM || source[end] !== LRM) insert(end, closer, kind, 1)
  }

  for (const unit of ranges.units) {
    if (!unit.parts.length) continue
    const { base, anchor, runs, technical, leadingMark, scopes, hasRli, diagnostics: issues } =
      analyzeUnit(source, unit, { useLeadingMark: unicode })
    diagnostics.push(...issues)
    if (!unicode && (hasRli || leadingMark?.text === LRM || leadingMark?.text === RLM ||
      scopes.some(scope => scope.type === LRI && scope.wholeCode))) {
      return { insertions: [], diagnostics, modeConflict: true }
    }
    if (unicode && anchor !== null && canInsert(anchor)) {
      const mark = base === 'rtl' ? RLM : LRM
      if (source[anchor - 1] !== mark) insert(anchor, mark, 'block-mark', 2)
    }
    for (const { start, end, direction } of runs) {
      if (unicode || direction === 'ltr') wrap(start, end, direction === 'rtl' ? RLI : LRI, PDI, 'isolate')
    }
    if (unicode) {
      for (const { type, start, end } of technical) {
        if (type === 'math' && options.latex) wrap(start, end, LRM, LRM, 'inline-math')
        if (type === 'code' && base === 'rtl') wrap(start, end, LRI, PDI, 'inline-code')
      }
    }
  }
  return { insertions, diagnostics }
}
