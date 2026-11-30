import { analyzeUnit, LRM, RLM, LRI, RLI } from './bidi-analysis.js'
import { findStyleBlocks } from './embedded-style.js'
import { parseMarkdown } from './parse.js'
import { collectSourceRanges, mergeRanges } from './protected-ranges.js'

/**
 * Remove recognizable BiDiMD formatting from the current Markdown.
 * @param {string} source
 * @returns {string}
 */
export function reverseEdits(source) {
  if (typeof source !== 'string') throw new TypeError('Markdown source must be a string.')
  const options = { latex: true }
  const root = parseMarkdown(source, options)
  const ranges = collectSourceRanges(source, root, options)
  const removals = []
  for (const style of findStyleBlocks(source, root, ranges.htmlEnclosures)) {
    if (style.kind === 'conflict') continue
    const separator = source.slice(style.end, style.end + 4).match(/^(\r\n|[\r\n])\1/)?.[0]
    removals.push({ start: style.start, end: style.end + (separator?.length ?? 0) })
  }

  const removeControl = offset => removals.push({ start: offset, end: offset + 1 })
  for (const unit of ranges.units) {
    const { scopes, technical, leadingMark, multipleLeadingMarks } =
      analyzeUnit(source, unit, { useLeadingMark: false })
    if (leadingMark?.literal && !multipleLeadingMarks && (leadingMark.text === LRM || leadingMark.text === RLM)) {
      removeControl(leadingMark.start)
    }
    for (const { type, start, end } of technical) {
      if (type !== 'math') continue
      if (source[start - 1] === LRM) removeControl(start - 1)
      if (source[end] === LRM) removeControl(end)
    }
    for (const scope of scopes) {
      if (!scope.literal || scope.nested || (scope.type !== LRI && scope.type !== RLI)) continue
      const prose = scope.textOnly && !/[\r\n\u2028\u2029]/u.test(source.slice(scope.start + 1, scope.end - 1)) &&
        scope.end - scope.start > 2
      if (prose || (scope.type === LRI && scope.wholeCode)) {
        removeControl(scope.start)
        removeControl(scope.end - 1)
      }
    }
  }

  const chunks = []
  let from = 0
  for (const removal of mergeRanges(removals)) {
    chunks.push(source.slice(from, removal.start))
    from = removal.end
  }
  chunks.push(source.slice(from))
  return chunks.join('')
}
