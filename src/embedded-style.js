import { nodeRange } from './parse.js'
import { diagnostic, insideRange } from './protected-ranges.js'

const stylesheet = `<style>
/* ==========================================
   BiDiMD — Hybrid CSS + Unicode Test
   ========================================== */

/* Automatic direction for text blocks */
:is(
  p, h1, h2, h3, h4, h5, h6,
  li, blockquote, th, td, dd, dt
) {
  unicode-bidi: plaintext;
  text-align: start;
}

/* Inline code */
:not(pre) > code {
  direction: ltr !important;
  unicode-bidi: isolate !important;
}

/* Fenced code blocks */
pre,
pre code {
  direction: ltr !important;
  text-align: left !important;
}

/* Inline LaTeX — KaTeX / MathJax */
.katex,
.katex-html,
mjx-container,
.MathJax {
  direction: ltr !important;
  unicode-bidi: isolate !important;
}

/* Display LaTeX */
.katex-display,
mjx-container[display="true"] {
  direction: ltr !important;
  unicode-bidi: isolate !important;
  text-align: center;
}

/* Mermaid diagrams */
.mermaid {
  direction: ltr !important;
  unicode-bidi: isolate !important;
  text-align: center;
}
</style>`

const stylesheetBanner = /^\n\/\* =+\n   BiDiMD — Hybrid CSS \+ Unicode Test\n/
const legacyStyleId = 'bidimd-core-style'
const exclude = ':not(:where([dir], [dir] *, [style], [style] *, bdi, bdi *, bdo, bdo *))'
// These templates are used only to recognize documents from the previous version.
const legacyTemplate = mermaid => [
  '<style id="' + legacyStyleId + '">',
  '/* BiDiMD Core style v1 */',
  ':where(p, h1, h2, h3, h4, h5, h6, li, th, td)' + exclude + ':not(:where([align])) {',
  '  unicode-bidi: plaintext;',
  '  text-align: start;',
  '}',
  ':where(code, pre, .katex, .katex-display, .MathJax, .MathJax_Display, mjx-container, .math-inline, .math-display' +
    (mermaid ? ', .mermaid' : '') + ')' + exclude + ' {',
  '  direction: ltr;',
  '  unicode-bidi: isolate;',
  '}',
  ':where(pre)' + exclude + ' { text-align: left; }',
  ':where(.katex-display, .MathJax_Display, mjx-container[display="true"], .math-display)' + exclude +
    ' { text-align: center; }',
  '</style>'
].join('\n')
const legacyStyles = [legacyTemplate(false), legacyTemplate(true)]

export function findStyleBlocks(source, root, htmlEnclosures) {
  const blocks = []
  for (const node of root.children) {
    if (node.type !== 'html') continue
    const range = nodeRange(node)
    if (insideRange(htmlEnclosures, range.start)) continue
    const raw = source.slice(range.start, range.end).replace(/\r\n?/g, '\n')
    const open = raw.match(/^[ \t]*<style(?=[\s>])((?:"[^"]*"|'[^']*'|[^"'>])*)>/i)
    if (!open) continue
    if (stylesheetBanner.test(raw.slice(open[0].length))) {
      blocks.push({ ...range, kind: raw === stylesheet ? 'current' : 'conflict' })
      continue
    }
    const attributes = open[1].matchAll(/\s+([^\s"'=<>/]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g)
    if (![...attributes].some(([, name, a, b, c]) => name.toLowerCase() === 'id' && (a ?? b ?? c) === legacyStyleId)) {
      continue
    }
    blocks.push({ ...range, kind: legacyStyles.includes(raw) ? 'legacy' : 'conflict' })
  }
  return blocks
}

export function planEmbeddedStyle(source, root, blocks, leadingUnsafe) {
  const diagnostics = []
  const [style] = blocks
  if (style && (style.kind === 'conflict' || blocks.length > 1)) {
    diagnostics.push(diagnostic('STYLE_MARKER_CONFLICT', 'Preserved a conflicting BiDiMD stylesheet marker.', style.start, style.end))
    return { diagnostics, conflict: true }
  }
  if (style?.kind === 'legacy') {
    diagnostics.push(diagnostic('STYLE_PROFILE_MISMATCH', 'Clean the legacy BiDiMD stylesheet before embedding the current stylesheet.', style.start, style.end))
    return { diagnostics, conflict: true }
  }
  if (style || !source.trim()) return { diagnostics }
  if (leadingUnsafe) {
    diagnostics.push(diagnostic('STYLE_LOCATION_UNSAFE', 'Could not locate a safe site for the BiDiMD stylesheet.', 0, source.length))
    return { diagnostics }
  }

  const newline = source.match(/\r\n|[\r\n]/)?.[0] ?? '\n'
  const leading = root.children[0]
  let offset = source.charCodeAt(0) === 0xFEFF ? 1 : 0
  let prefix = ''
  if (leading?.type === 'yaml' || leading?.type === 'toml') {
    offset = leading.position.end.offset
    const terminator = source.slice(offset).match(/^[ \t]*(?:\r\n|[\r\n])/)?.[0]
    if (terminator) offset += terminator.length
    else prefix = newline
  }
  const text = prefix + stylesheet + newline + newline
  return { insertion: { offset, text, kind: 'stylesheet', order: 0 }, diagnostics }
}
