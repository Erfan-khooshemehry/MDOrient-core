import { parseMarkdown, parserVersion } from './parse.js'
import { collectSourceRanges, diagnostic } from './protected-ranges.js'
import { graphemeBoundaries, unicodeBidiVersion, unicodeGraphemeVersion, LRM } from './bidi-analysis.js'
import { planEdits } from './plan-edits.js'
import { applyInsertions } from './apply-edits.js'
import { findStyleBlocks, planEmbeddedStyle } from './embedded-style.js'

export { reverseEdits } from './reverse-edits.js'

const engineVersion = '0.1.0'
const defaults = { mode: 'unicode', latex: false, mermaid: false, includeEdits: 'false' }

/**
 * Transform Markdown with insertions into the original string.
 * @param {string} source
 * @param {{mode?: 'unicode' | 'advanced', latex?: boolean, mermaid?: boolean,
 *   includeEdits?: 'false' | 'simple' | 'advanced'}} [options]
 */
export function transformMarkdown(source, options = {}) {
  if (typeof source !== 'string') throw new TypeError('Markdown source must be a string.')
  if (!options || typeof options !== 'object' || Array.isArray(options)) {
    throw new TypeError('Transform options must be an object.')
  }
  const settings = { ...defaults, ...options }
  const { mode, includeEdits, latex, mermaid } = settings
  if (!['unicode', 'advanced'].includes(mode)) throw new TypeError('Invalid transform mode.')
  if (!['false', 'simple', 'advanced'].includes(includeEdits)) throw new TypeError('Invalid includeEdits value.')
  if (typeof latex !== 'boolean' || typeof mermaid !== 'boolean') throw new TypeError('Invalid syntax flags.')

  const root = parseMarkdown(source, settings)
  const ranges = collectSourceRanges(source, root, settings)
  const boundaries = graphemeBoundaries(source)
  const styles = findStyleBlocks(source, root, ranges.htmlEnclosures)
  const planned = planEdits(source, ranges, settings, boundaries)
  const modeConflict = planned.modeConflict ||
    (mode === 'unicode' && styles.some(style => style.kind !== 'conflict')) ||
    (mode === 'advanced' && ranges.inlineMathRanges.some(({ start, end }) =>
      source[start - 1] === LRM || source[end] === LRM))
  if (modeConflict) {
    planned.insertions = []
    planned.diagnostics.push(diagnostic('MODE_SWITCH_REQUIRES_ORIGINAL',
      'Clean existing directional formatting before switching modes.', 0, source.length))
  } else if (mode === 'advanced') {
    const style = planEmbeddedStyle(source, root, styles, ranges.leadingUnsafe)
    planned.diagnostics.push(...style.diagnostics)
    if (style.conflict) planned.insertions = []
    if (style.insertion) planned.insertions.push(style.insertion)
  }
  const { markdown, edits } = applyInsertions(source, planned.insertions, boundaries)
  const diagnostics = ranges.diagnostics.concat(planned.diagnostics)
    .sort((a, b) => a.start - b.start || a.end - b.end)
  const result = { markdown, diagnostics, metadata: {
    mode, engineVersion, parserVersion, unicodeBidiVersion, unicodeGraphemeVersion
  } }
  if (includeEdits === 'advanced') result.edits = edits
  if (includeEdits === 'simple') result.edits = edits.map(({ offset, text }) => ({ offset, text }))
  return result
}
