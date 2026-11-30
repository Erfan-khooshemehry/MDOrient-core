import { nodeRange, parseMarkdown, walk } from './parse.js'

function escaped(source, start) {
  let index = start
  while (source[index - 1] === '\\') index--
  return (start - index) % 2 === 1
}

export function mathCues(source) {
  const cues = []
  for (const match of source.matchAll(/\$+|\\[([]/g)) {
    const raw = match[0]
    const skip = escaped(source, match.index) ? (raw[0] === '$' ? 1 : raw.length) : 0
    if (skip < raw.length) {
      cues.push({ start: match.index + skip, end: match.index + raw.length, delimiter: raw.slice(skip) })
    }
  }
  return cues
}

function closedDisplay(source, range) {
  const raw = source.slice(range.start, range.end).trimEnd()
  if (raw.startsWith('\\[')) {
    return raw.endsWith('\\]') && !escaped(raw, raw.length - 2)
  }
  const opening = raw.match(/^\$+/)?.[0].length
  const closing = raw.match(/[\r\n][\t >]*(\$+)$/)?.[1].length
  return opening !== undefined && closing >= opening
}

export function collectMath(source, root, latex, cues) {
  const opaque = []
  const intervals = []
  const inline = new Set()
  const inlineRanges = []
  if (!latex && !cues.length) return { opaque, intervals, inline, inlineRanges }
  for (const { node, scopeEnd } of walk(latex ? root : parseMarkdown(source, { latex: true }))) {
    if (node.type !== 'math' && node.type !== 'inlineMath') continue
    const range = nodeRange(node)
    if (node.type === 'inlineMath' && source.startsWith('\\(', range.start) &&
      (!source.startsWith('\\)', range.end - 2) || escaped(source, range.end - 2))) {
      // An escaped lookalike is not a verified endpoint. The unresolved cue
      // protects the containing prose instead of allowing a partial wrap.
      continue
    }
    if (node.type === 'math' && !closedDisplay(source, range)) {
      opaque.push({ start: range.start, end: scopeEnd, ambiguous: true })
      intervals.push({ start: range.start, end: scopeEnd })
      continue
    }
    intervals.push(range)
    const isInline = node.type === 'inlineMath' && !source.startsWith('$$', range.start)
    if (isInline) inlineRanges.push(range)
    if (latex && isInline) inline.add(range.start)
    else opaque.push(range)
  }
  return { opaque, intervals, inline, inlineRanges }
}
