import assert from 'node:assert/strict'
import test from 'node:test'
import { parseMarkdown } from '../src/parse.js'
import { collectSourceRanges } from '../src/protected-ranges.js'

function analyze(source) {
  return collectSourceRanges(source, parseMarkdown(source), {})
}

function writable(source) {
  return analyze(source).units.flatMap(unit => unit.parts)
    .filter(part => part.type === 'text' && part.literal)
    .map(({ start, end }) => source.slice(start, end))
}

test('preserves reference identities and autolinks', () => {
  const source = '[label][ref] [ref] [ref][] <https://example.org> www.example.org\n\n[ref]: /target "title"'
  const root = parseMarkdown(source)
  assert.equal(root.children[1].url, '/target')
  assert.equal(root.children[1].title, 'title')
  assert.deepEqual(writable(source).filter(value => value.trim()), ['label'])
})

test('maps GFM and CommonMark surfaces with BOM and CRLF', () => {
  const source = '\uFEFF# Header\r\n\r\nSetext\r\n------\r\n\r\n> - [x] ~~Task~~ and *emphasis* ![alt](/image)\r\n\r\n| A | B |\r\n| :- | -: |\r\n| C | D |\r\n\r\nHere[^n].\r\n\r\n[^n]: Note'
  const root = parseMarkdown(source)
  assert.equal(root.children[0].position.start.offset, 1)
  const surfaces = writable(source)
  for (const value of ['Header', 'Setext', 'Task', 'emphasis', 'A', 'B', 'C', 'D', 'Note']) {
    assert.ok(surfaces.includes(value), value)
  }
  assert.ok(!surfaces.includes('alt'))
  assert.deepEqual(writable('word &amp; \\* end'), [])
  assert.equal(parseMarkdown('\uFEFF\uFEFFHello').children[0].position.start.offset, 1)
})

test('protects the full HTML element across Markdown nodes', () => {
  const source = 'Outside <span title=">" dir="rtl">فارسی <b>English</b></span> after <br> tail\n\n<div>\n\nInner فارسی\n\n</div>\n\nLast\n\n<style>p::after { content: "<b>" }</style>\n\nDone'
  const surfaces = writable(source).join('|')
  for (const value of ['Outside ', ' after ', ' tail', 'Last', 'Done']) {
    assert.ok(surfaces.includes(value), value)
  }
  assert.doesNotMatch(surfaces, /Inner|فارسی|English|content/)
  const unclosed = analyze('Before <span>فارسی\n\nLater English')
  assert.equal(unclosed.diagnostics[0].code, 'AMBIGUOUS_HTML')
  assert.equal(writable('Before <span>فارسی\n\nLater English').join(''), 'Before ')
  assert.equal(writable('Test <!-- <div> --> end').join(''), 'Test  end')
})

test('protects unsupported constructs and leading front matter', () => {
  for (const fence of ['---', '+++']) {
    const source = fence + '\nkey: فارسی\n' + fence + '\n\nVisible'
    assert.deepEqual(writable(source), ['Visible'])
    assert.equal(analyze(source).leadingUnsafe, false)
  }
  assert.equal(analyze('---\nkey: فارسی\n\nMaybe body').leadingUnsafe, true)
  assert.equal(analyze('---\n\nBody').leadingUnsafe, false)
  assert.deepEqual(writable(':::\n\nProtected فارسی\n\n:::\n\nVisible'), ['Visible'])
  assert.deepEqual(writable('Title {#id}\n\nVisible'), ['Visible'])
  assert.equal(analyze('Text\n\n::: note\n\nProtected').diagnostics[0].code, 'UNSUPPORTED_SYNTAX')
})

test('protects directive fences in quotes and lists within their containing scope', () => {
  for (const source of [
    '> :::note\n>\n> متن API\n>\n> :::\n\nVisible',
    '- :::note\n\n  متن API\n\n  :::\n\nVisible',
    '> :::note\n>\n> متن API\n\nVisible',
    ':::outer\n\n:::inner\n\nمتن API\n\n:::\n\nمتن XYZ\n\n:::\n\nVisible'
  ]) {
    assert.deepEqual(writable(source), ['Visible'], source)
  }
  assert.deepEqual(writable('> [!NOTE]\n>\n> Visible'), ['Visible'])
})
