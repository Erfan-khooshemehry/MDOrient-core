import assert from 'node:assert/strict'
import test from 'node:test'
import { reverseEdits, transformMarkdown } from '../src/index.js'

test('cleans manually edited Markdown in both modes with default reporting', () => {
  const original = '\uFEFF---\r\ntitle: Sample\r\n---\r\n\r\nمتن C++ از $x$\\(y\\) و \x60code\x60 فارسی\r\n\r\n' +
    '~~~mermaid\r\nflowchart LR\r\n  A --> B\r\n~~~\r\n\r\n<style>p { color: red }</style>'
  for (const mode of ['unicode', 'advanced']) {
    for (const mermaid of [false, true]) {
      const result = transformMarkdown(original, { mode, latex: true, mermaid })
      assert.ok(!('edits' in result))
      assert.notEqual(result.markdown, original)
      const manuallyEdited = result.markdown.replace('C++', 'TypeScript').replace('title: Sample', 'title: Revised')
      const clean = reverseEdits(manuallyEdited)
      assert.equal(clean, original.replace('C++', 'TypeScript').replace('title: Sample', 'title: Revised'))
      assert.equal(reverseEdits(clean), clean)
    }
  }
})

test('preserves protected content, altered styles, and unmatched controls', () => {
  const source = '\u2068Author\u2069 and \u2069 stray\n\n<span dir="rtl">\u200Fفارسی</span>\n\n' +
    '~~~text\n\u200Ekeep\n~~~\n\n$\u200Ex$\n\n\x60\u2066x\u2069\x60'
  assert.equal(reverseEdits(source), source)
  const styled = transformMarkdown('English', { mode: 'advanced' }).markdown
  const edited = styled.replace('text-align: start', 'text-align: end')
  assert.notEqual(styled, edited)
  assert.equal(reverseEdits(edited), edited)
  assert.throws(() => reverseEdits(null), TypeError)
})

test('cleans recognizable lookalikes and allows a mode change', () => {
  assert.equal(reverseEdits('\u200EAuthored mark'), 'Authored mark')
  const source = 'متن API فارسی'
  const unicode = transformMarkdown(source).markdown
  const advanced = transformMarkdown(reverseEdits(unicode), { mode: 'advanced' })
  assert.ok(advanced.markdown.includes('\n   BiDiMD — Hybrid CSS + Unicode Test\n'))
  assert.equal(reverseEdits(advanced.markdown), source)
})

test('preserves recognizable stylesheet text embedded in authored HTML', () => {
  const style = transformMarkdown('English', { mode: 'advanced', includeEdits: 'advanced' }).edits[0].text
  const source = '<div>\n\n' + style + '</div>\n\nمتن API فارسی'
  assert.equal(reverseEdits(source), source)
  const result = transformMarkdown(source, { mode: 'advanced', includeEdits: 'advanced' })
  assert.equal(result.edits[0].kind, 'stylesheet')
  assert.equal(reverseEdits(result.markdown), source)
})

test('preserves ambiguous sequences of authored leading marks', () => {
  for (const source of ['\u200E\u200EABC', '\u200E \u200Fمتن', '\u200F \u200EHello']) {
    assert.equal(reverseEdits(source), source)
  }
})
