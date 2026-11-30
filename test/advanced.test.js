import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { reverseEdits, transformMarkdown } from '../src/index.js'
import { parseMarkdown } from '../src/parse.js'

const advanced = { mode: 'advanced', latex: true, includeEdits: 'advanced' }
const spec = readFileSync(new URL('../../../architecture/BiDiMD-Core-Architecture.md', import.meta.url), 'utf8')
const stylesheet = spec.replaceAll('\r\n', '\n').match(/^```html\n(<style>\n[\s\S]*?<\/style>)\n```$/m)[1]

test('embeds the specified stylesheet verbatim with either Mermaid setting', () => {
  for (const mermaid of [false, true]) {
    const result = transformMarkdown('English', { ...advanced, mermaid })
    assert.equal(result.markdown, stylesheet + '\n\nEnglish')
    assert.equal(result.edits[0].text, stylesheet + '\n\n')
  }
  const output = transformMarkdown('English', advanced).markdown
  assert.deepEqual(transformMarkdown(output, { ...advanced, mermaid: true }).edits, [])
})

test('isolates ordinary LTR prose only', () => {
  const source = 'در زبان C++ از \x60code\x60 و $x$ فارسی\n\nEnglish فارسی text'
  const result = transformMarkdown(source, { ...advanced, mermaid: true })
  assert.ok(result.markdown.endsWith('در زبان \u2066C++\u2069 از \x60code\x60 و $x$ فارسی\n\nEnglish فارسی text'))
  assert.match(result.markdown, /unicode-bidi:\s*plaintext/)
  for (const selector of ['.katex', 'mjx-container', 'code', 'pre', '.mermaid', 'blockquote', 'dd, dt']) {
    assert.ok(result.markdown.includes(selector), selector)
  }
  assert.equal(result.edits[0].kind, 'stylesheet')
  const compact = transformMarkdown(source, { ...advanced, includeEdits: 'simple', mermaid: true })
  assert.equal(compact.markdown, result.markdown)
  assert.deepEqual(compact.edits, result.edits.map(({ offset, text }) => ({ offset, text })))
})

test('places and deduplicates the stylesheet', () => {
  const source = '\uFEFF---\r\ntitle: فارسی\r\n---\r\n\r\n<style>p { color: red }</style>\r\n\r\n~~~html\r\n' +
    stylesheet.replaceAll('\n', '\r\n') + '\r\n~~~\r\n\r\nدر زبان API از'
  const transformed = transformMarkdown(source, advanced)
  const style = transformed.edits[0].text
  assert.ok(transformed.markdown.startsWith('\uFEFF---\r\ntitle: فارسی\r\n---\r\n' + stylesheet))
  assert.equal(style, stylesheet + '\r\n\r\n')
  assert.ok(transformed.markdown.includes('<style>p { color: red }</style>'))
  assert.deepEqual(parseMarkdown(transformed.markdown).children.slice(0, 2).map(node => node.type), ['yaml', 'html'])
  assert.deepEqual(transformMarkdown(transformed.markdown, advanced).edits, [])
  assert.equal(transformMarkdown('', advanced).markdown, '')
  assert.equal(transformMarkdown(' \r\n\t', advanced).markdown, ' \r\n\t')
  const ambiguous = transformMarkdown('---\nkey: فارسی', advanced)
  assert.equal(ambiguous.markdown, '---\nkey: فارسی')
  assert.ok(ambiguous.diagnostics.some(item => item.code === 'STYLE_LOCATION_UNSAFE'))
  assert.ok(transformMarkdown('---\n\nProse', advanced).markdown.startsWith(stylesheet))
})

test('preserves edited styles with either stylesheet marker', () => {
  const body = '\n\nمتن API'
  for (const input of [
    '<style id="bidimd-core-style">\n/* authored CSS */\n</style>' + body,
    stylesheet.replace('text-align: start', 'text-align: end') + body,
    stylesheet.replace('<style>', '<style media="print">') + body
  ]) {
    const collision = transformMarkdown(input, advanced)
    assert.equal(collision.markdown, input)
    assert.ok(collision.diagnostics.some(item => item.code === 'STYLE_MARKER_CONFLICT'))
  }
})

test('recognizes legacy styles for cleanup before embedding the current template', () => {
  const legacy = `<style id="bidimd-core-style">
/* BiDiMD Core style v1 */
:where(p, h1, h2, h3, h4, h5, h6, li, th, td):not(:where([dir], [dir] *, [style], [style] *, bdi, bdi *, bdo, bdo *)):not(:where([align])) {
  unicode-bidi: plaintext;
  text-align: start;
}
:where(code, pre, .katex, .katex-display, .MathJax, .MathJax_Display, mjx-container, .math-inline, .math-display):not(:where([dir], [dir] *, [style], [style] *, bdi, bdi *, bdo, bdo *)) {
  direction: ltr;
  unicode-bidi: isolate;
}
:where(pre):not(:where([dir], [dir] *, [style], [style] *, bdi, bdi *, bdo, bdo *)) { text-align: left; }
:where(.katex-display, .MathJax_Display, mjx-container[display="true"], .math-display):not(:where([dir], [dir] *, [style], [style] *, bdi, bdi *, bdo, bdo *)) { text-align: center; }
</style>`
  for (const oldStyle of [legacy, legacy.replace('.math-inline, .math-display)', '.math-inline, .math-display, .mermaid)')]) {
    const input = oldStyle + '\r\n\r\nEnglish'
    const result = transformMarkdown(input, advanced)
    assert.equal(result.markdown, input)
    assert.ok(result.diagnostics.some(item => item.code === 'STYLE_PROFILE_MISMATCH'))
    assert.equal(reverseEdits(input), 'English')
    assert.equal(transformMarkdown(reverseEdits(input), advanced).markdown, stylesheet + '\n\nEnglish')
  }
})

test('rejects direct mode switches when recognizable formatting exists', () => {
  const previous = transformMarkdown('در متن C++ از', advanced).markdown
  assert.equal(transformMarkdown(previous).diagnostics.at(-1).code, 'MODE_SWITCH_REQUIRES_ORIGINAL')
  for (const source of ['\u200EHello', '\u200Fمتن', 'Hello \u2067متن\u2069', '\u2066\x60x\x60\u2069', '\u200E$x$\u200E']) {
    const result = transformMarkdown(source, { ...advanced, latex: false })
    assert.equal(result.markdown, source)
    assert.ok(result.diagnostics.some(item => item.code === 'MODE_SWITCH_REQUIRES_ORIGINAL'))
  }
})
