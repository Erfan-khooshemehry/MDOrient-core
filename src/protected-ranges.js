import { nodeRange, walk } from './parse.js'
import { collectMath, mathCues } from './math-ranges.js'

const unitTypes = new Set(['paragraph', 'heading', 'tableCell'])
const containers = new Set(['emphasis', 'strong', 'delete', 'link', 'linkReference'])
const opaqueTypes = new Set([
  'html', 'yaml', 'toml', 'code', 'inlineCode', 'definition', 'image', 'imageReference',
  'footnoteReference', 'thematicBreak', 'break'
])
const voidTags = new Set('area base br col embed hr img input link meta param source track wbr'.split(' '))
const rawTextTags = new Set(['script', 'style', 'textarea', 'title'])

export function diagnostic(code, message, start, end) {
  return { code, message, start, end }
}

export function mergeRanges(ranges, joinAdjacent = true) {
  const merged = []
  for (const range of [...ranges].sort((a, b) => a.start - b.start || b.end - a.end)) {
    if (range.start >= range.end) continue
    const last = merged.at(-1)
    if (last && (last.end > range.start || (joinAdjacent && last.end === range.start))) {
      last.end = Math.max(last.end, range.end)
    } else {
      merged.push({ start: range.start, end: range.end })
    }
  }
  return merged
}

// Ranges passed here are merged and sorted.
function firstOverlap(ranges, start) {
  let lo = 0
  let hi = ranges.length
  while (lo < hi) {
    const mid = (lo + hi) >>> 1
    if (ranges[mid].end <= start) lo = mid + 1
    else hi = mid
  }
  return lo
}

export function intersects(ranges, start, end) {
  const index = firstOverlap(ranges, start)
  return index < ranges.length && ranges[index].start < end
}

export function insideRange(ranges, offset) {
  const range = ranges[firstOverlap(ranges, offset)]
  return Boolean(range && range.start < offset)
}

function htmlRanges(source, nodes, diagnostics) {
  const ranges = []
  const stack = []
  const tag = /<!--[\s\S]*?(?:-->|$)|<!\[CDATA\[[\s\S]*?(?:\]\]>|$)|<\?[\s\S]*?(?:\?>|$)|<!(?:"[^"]*"|'[^']*'|[^"'<>])*?>|<(\/?)([a-z][a-z0-9:-]*)(?=[\s/>])(?:"[^"]*"|'[^']*'|[^"'<>])*?>/gi
  for (const { node, scopeEnd } of nodes) {
    const { start, end } = nodeRange(node)
    tag.lastIndex = 0
    const raw = source.slice(start, end)
    for (const token of raw.matchAll(tag)) {
      if (!token[2]) continue
      const name = token[2].toLowerCase()
      const closing = token[1] === '/'
      const top = stack.at(-1)
      if (top && rawTextTags.has(top.name) && !(closing && name === top.name)) continue
      if (!closing && !voidTags.has(name)) {
        stack.push({ name, start: start + token.index, scopeEnd })
      } else if (closing && top?.name === name) {
        ranges.push({ start: stack.pop().start, end: start + token.index + token[0].length })
      }
    }
  }
  for (const { start, scopeEnd } of stack) {
    ranges.push({ start, end: scopeEnd })
    diagnostics.push(diagnostic('AMBIGUOUS_HTML', 'Could not locate a matching HTML end tag.', start, scopeEnd))
  }
  return ranges
}

function extensionRanges(source, root, units, opaque, diagnostics) {
  const ranges = []
  const start = source.charCodeAt(0) === 0xFEFF ? 1 : 0
  const initial = source.slice(start).match(/^(---|\+\+\+|;;;)[ \t]*(?:\r\n|[\r\n]|$)/)
  const frontMatter = ['yaml', 'toml'].includes(root.children[0]?.type)
  const thematicBreak = initial?.[1] === '---' &&
    /^(?:[ \t]*(?:\r\n|[\r\n]|$))/.test(source.slice(start + initial[0].length))
  let leadingUnsafe = Boolean(initial && !frontMatter && !thematicBreak)
  if (leadingUnsafe) {
    ranges.push({ start, end: source.length })
    diagnostics.push(diagnostic('UNSUPPORTED_SYNTAX', 'Could not identify the bounds of leading metadata.', start, source.length))
  }

  const openings = []
  let unitIndex = 0
  const firstContent = source.search(/\S/)
  function preserveOpen({ start, scopeEnd }) {
    ranges.push({ start, end: scopeEnd })
    diagnostics.push(diagnostic('UNSUPPORTED_SYNTAX', 'Could not identify the closing directive fence.', start, scopeEnd))
  }
  const directives = /(?:^|(?<=[\r\n]))\uFEFF?(?:[ \t]*(?:>|(?:[-+*]|\d{1,9}[.)])[ \t]+))*[ \t]*(:{3,})([^\r\n]*)/g
  for (const marker of source.matchAll(directives)) {
    const end = marker.index + marker[0].length
    const start = end - marker[1].length - marker[2].length
    if (intersects(opaque, start, end)) continue
    while (unitIndex < units.length && units[unitIndex].end <= start) unitIndex++
    const unit = units[unitIndex]
    if (!unit || unit.start > start) continue
    while (openings.length && openings.at(-1).scopeEnd <= start) preserveOpen(openings.pop())
    const opening = openings.at(-1)
    if (opening?.scopeEnd === unit.scopeEnd && !marker[2].trim()) {
      if (marker[1].length >= opening.length) {
        ranges.push({ start: openings.pop().start, end })
      }
    } else {
      openings.push({ start, scopeEnd: unit.scopeEnd, length: marker[1].length })
      if (marker.index <= firstContent && firstContent < end) leadingUnsafe = true
    }
  }
  for (const opening of openings) preserveOpen(opening)

  for (const alert of source.matchAll(/(?:^|(?<=[\r\n]))[ \t>]*>[ \t]*\[![A-Z]+\][ \t]*(?=[\r\n]|$)/g)) {
    const start = alert.index + alert[0].indexOf('[')
    const end = alert.index + alert[0].length
    if (!intersects(opaque, start, end)) ranges.push({ start, end })
  }

  for (const { start, end } of units) {
    const suffix = /(?:^|\s)\{(?:[#.][\w-]+|[\w-]+=[^{}\r\n]+)\}[ \t]*$/u
    if (suffix.test(source.slice(start, end)) && !intersects(opaque, end - 1, end)) {
      ranges.push({ start, end })
      diagnostics.push(diagnostic('UNSUPPORTED_SYNTAX', 'Preserved a block with extension attribute syntax.', start, end))
    }
  }
  return { ranges, leadingUnsafe }
}

function addTextParts(source, blocked, parts, child, start, end, writable) {
  const literal = source.slice(start, end) === child.value
  if (!intersects(blocked, start, end)) {
    parts.push({ type: 'text', start, end, value: child.value, literal: writable && literal })
    return
  }
  if (!literal) return

  // A protected middle span can share a literal mdast Text node with ordinary prose.
  let from = start
  for (let i = firstOverlap(blocked, start); i < blocked.length && blocked[i].start < end; i++) {
    const cut = blocked[i]
    if (cut.start > from) {
      parts.push({ type: 'text', start: from, end: cut.start, value: source.slice(from, cut.start), literal: writable })
    }
    from = cut.end
  }
  if (from < end) parts.push({ type: 'text', start: from, end, value: source.slice(from, end), literal: writable })
}

function textParts(node, source, blocked, inlineMath, parts, writable = true) {
  for (const child of node.children ?? []) {
    if (!child.position) {
      const { start, end } = nodeRange(node)
      if (child.type === 'text' && !intersects(blocked, start, end)) {
        parts.push({ type: 'text', value: child.value, literal: false })
      }
      continue
    }
    const { start, end } = nodeRange(child)
    if (child.type === 'text') {
      addTextParts(source, blocked, parts, child, start, end, writable)
    } else if (child.type === 'inlineCode' || child.type === 'inlineMath') {
      if (writable && !intersects(blocked, start, end) &&
        (child.type === 'inlineCode' || inlineMath.has(start))) {
        parts.push({ type: child.type === 'inlineCode' ? 'code' : 'math', start, end })
      }
    } else if (containers.has(child.type)) {
      if (child.type === 'link' && source[start] !== '[') continue
      textParts(child, source, blocked, inlineMath, parts, writable &&
        (child.type !== 'linkReference' || child.referenceType === 'full'))
    }
  }
}

function unresolvedMath(source, cues, units, recognized, diagnostics) {
  const ranges = []
  let unitIndex = 0
  let protectedUntil = 0
  for (const cue of cues) {
    if (cue.start < protectedUntil || intersects(recognized, cue.start, cue.end)) continue
    while (unitIndex < units.length && units[unitIndex].end <= cue.start) unitIndex++
    const unit = units[unitIndex]
    if (!unit || unit.start > cue.start) continue
    const display = cue.delimiter === '\\[' || cue.delimiter.startsWith('$$')
    const lineStart = Math.max(source.lastIndexOf('\n', cue.start - 1), source.lastIndexOf('\r', cue.start - 1)) + 1
    const flow = unit.start === cue.start || /^[ \t>]*$/.test(source.slice(lineStart, cue.start))
    const range = display && flow
      ? { start: cue.start, end: unit.scopeEnd }
      : { start: unit.start, end: unit.end }
    ranges.push(range)
    diagnostics.push(diagnostic('AMBIGUOUS_MATH', 'Preserved an unresolved math delimiter.', range.start, range.end))
    protectedUntil = range.end
  }
  return ranges
}

export function collectSourceRanges(source, root, options = {}) {
  const units = []
  const opaque = []
  const html = []
  const closedBoundaries = new Set()
  const mermaidRanges = []
  const diagnostics = []
  for (const { node, scopeEnd } of walk(root)) {
    if (!node.position) continue
    const range = nodeRange(node)
    if (unitTypes.has(node.type)) units.push({ ...range, node, scopeEnd, parts: [] })
    if (opaqueTypes.has(node.type)) opaque.push(range)
    if (node.type === 'html') html.push({ node, scopeEnd })
    if (node.type === 'code' && options.mermaid && node.lang?.toLowerCase() === 'mermaid') {
      mermaidRanges.push(range)
    }
    if (node.type === 'link' && source[range.start] !== '[') {
      opaque.push(range)
      closedBoundaries.add(range.start)
      closedBoundaries.add(range.end)
    } else if (node.type === 'link' || node.type === 'linkReference') {
      if (node.type === 'linkReference' && node.referenceType !== 'full') {
        opaque.push(range)
      } else {
        const labelStart = node.children[0]?.position?.start.offset ?? range.end
        const labelEnd = node.children.at(-1)?.position?.end.offset ?? range.end
        opaque.push({ start: range.start, end: labelStart }, { start: labelEnd, end: range.end })
      }
    }
  }
  const htmlEnclosures = mergeRanges(htmlRanges(source, html, diagnostics), false)
  const literals = mergeRanges([...opaque, ...htmlEnclosures])
  const extension = extensionRanges(source, root, units, literals, diagnostics)
  const existing = mergeRanges([...literals, ...extension.ranges])
  const cues = mathCues(source).filter(cue => !intersects(existing, cue.start, cue.end))
  const math = collectMath(source, root, options.latex, cues)
  for (const range of math.opaque) {
    closedBoundaries.add(range.start)
    closedBoundaries.add(range.end)
    if (range.ambiguous) {
      diagnostics.push(diagnostic('AMBIGUOUS_MATH', 'Preserved math without a verified closing delimiter.', range.start, range.end))
    }
  }
  const ambiguous = unresolvedMath(source, cues, units, mergeRanges(math.intervals), diagnostics)
  const blocked = mergeRanges([...htmlEnclosures, ...extension.ranges, ...math.opaque, ...ambiguous])
  for (const unit of units) textParts(unit.node, source, blocked, math.inline, unit.parts)
  return {
    units, protectedRanges: mergeRanges([...opaque, ...blocked, ...math.intervals]), closedBoundaries, mermaidRanges,
    htmlEnclosures, inlineMathRanges: math.inlineRanges.filter(range => !intersects(existing, range.start, range.end)),
    leadingUnsafe: extension.leadingUnsafe, diagnostics
  }
}
