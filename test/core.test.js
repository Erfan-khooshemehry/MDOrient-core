import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { reverseEdits, transformMarkdown } from '@bidimd/core'
import { parseMarkdown, walk } from '../src/parse.js'

const fixture = readFileSync(new URL('./fixtures/core-features.md', import.meta.url), 'utf8')

function syntax(markdown, stylesheet = false) {
  return [...walk(parseMarkdown(markdown, { latex: true }))]
    .filter(({ node }) => node.type !== 'text' &&
      !(stylesheet && node.type === 'html' && node.value.includes('\n   BiDiMD — Hybrid CSS + Unicode Test\n')))
    .map(({ node }) => [node.type, node.depth, node.url, node.title, node.alt, node.identifier,
      node.referenceType, node.checked, node.align, node.lang, node.value])
}

test('the full Markdown fixture preserves syntax in both modes', () => {
  const protectedSource = [
    '---\ntitle: "BiDiMD Core — فارسی و English"\nlanguage: fa\n---',
    '$$\n\\left[ \\frac{a}{b} \\right]\n$$',
    '\\[\n  \\sum_{i=1}^{n} i = \\frac{n(n+1)}{2}\n\\]',
    '<span dir="rtl" title="a > b">فارسی <bdi>English</bdi></span>',
    '<style>\np.author { color: navy; }\n</style>',
    '~~~mermaid\nflowchart LR\n  A[فارسی] --> B[English]\n~~~',
    ':::note\n\nاین بلوک vendor-specific باید دست‌نخورده بماند.\n\n:::',
    '## عنوان افزونه {#keep-anchor}'
  ]
  const originalSyntax = syntax(fixture)
  for (const mode of ['unicode', 'advanced']) {
    const options = { mode, latex: true, mermaid: true, includeEdits: 'advanced' }
    const { markdown, edits } = transformMarkdown(fixture, options)
    assert.ok(edits.length > 0)
    assert.ok(markdown.includes('\u2066C++\u2069'))
    for (const value of protectedSource) assert.ok(markdown.includes(value), value)
    assert.deepEqual(syntax(markdown, mode === 'advanced'), originalSyntax)
    if (mode === 'unicode') {
      assert.ok(markdown.includes('\u200E$x_i + y$\u200E'))
      assert.ok(markdown.includes('\u200EEnglish first, then \u2067فارسی\u2069 and \u2067עברית\u2069 in the same paragraph.'))
    } else {
      assert.ok(markdown.includes('\n   BiDiMD — Hybrid CSS + Unicode Test\n'))
      assert.ok(markdown.includes('English first, then فارسی and עברית in the same paragraph.'))
    }
    assert.deepEqual(transformMarkdown(markdown, options).edits, [])
    assert.equal(reverseEdits(markdown), fixture)
  }
})

test('preserves BOM and CRLF on the full fixture', () => {
  const source = '\uFEFF' + fixture.replace(/\r?\n/g, '\r\n')
  for (const mode of ['unicode', 'advanced']) {
    const output = transformMarkdown(source, { mode, latex: true, mermaid: true }).markdown
    assert.ok(output.startsWith('\uFEFF---\r\n'))
    const cleaned = reverseEdits(output)
    assert.doesNotMatch(cleaned, /(?<!\r)\n/)
    assert.equal(cleaned, source)
  }
})
