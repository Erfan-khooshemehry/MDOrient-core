import assert from 'node:assert/strict'
import test from 'node:test'
import { transformMarkdown } from '../src/index.js'
import { parseMarkdown, walk } from '../src/parse.js'

test('transforms mixed prose without rewriting Markdown', () => {
  const source = '# در زبان C++ از\n\n> - [x] English فارسی text\n\nمتن \x60\x60std::vector<\x60>\x60\x60 فارسی'
  const expected = '# \u200Fدر زبان \u2066C++\u2069 از\n\n> - [x] \u200EEnglish \u2067فارسی\u2069 text\n\n\u200Fمتن \u2066\x60\x60std::vector<\x60>\x60\x60\u2069 فارسی'
  assert.equal(transformMarkdown(source).markdown, expected)
  assert.equal(transformMarkdown('123 🙂 ?').markdown, '123 🙂 ?')
})

test('puts LRM outside both inline math delimiters', () => {
  const source = 'متن $x_i$\\(y\\) و $$m$$ متن\n\n\\[a=b\\]'
  const expected = '\u200Fمتن \u200E$x_i$\u200E\\(y\\)\u200E و $$m$$ متن\n\n\\[a=b\\]'
  assert.equal(transformMarkdown(source, { latex: true }).markdown, expected)
  const disabled = transformMarkdown(source).markdown
  for (const formula of ['$x_i$', '\\(y\\)', '$$m$$', '\\[a=b\\]']) {
    assert.ok(disabled.includes(formula))
    assert.ok(!disabled.includes('\u200E' + formula) && !disabled.includes(formula + '\u200E'))
  }
})

test('keeps graphemes spanning a protected endpoint', () => {
  for (const token of ['\x60x\x60', '$x$']) {
    const source = 'متن ' + token + '\u0301 فارسی'
    const result = transformMarkdown(source, { latex: true })
    assert.equal(result.markdown, '\u200F' + source)
    assert.ok(result.diagnostics.some(item => item.code === 'UNSAFE_BOUNDARY'))
  }
})

test('preserves syntax at edit boundaries', () => {
  const source = '| Header | متن API |\n| :- | -: |\n| متن *C++* | English فارسی |\n\n' +
    'متن www.example.org **English** [API][ref] [ref][] ![alt](/pic) فارسی $x$\n\n[ref]: /docs "title"'
  const result = transformMarkdown(source, { latex: true })
  function outline(markdown) {
    return [...walk(parseMarkdown(markdown, { latex: true }))]
      .filter(({ node }) => node.type !== 'text')
      .map(({ node }) => [node.type, node.url, node.title, node.identifier, node.value, node.align])
  }
  assert.deepEqual(outline(result.markdown), outline(source))
  assert.ok(result.markdown.includes('| \u200EHeader | \u200Fمتن \u2066API\u2069 |'))
  assert.ok(result.markdown.includes('[\u2066API\u2069][ref] [ref][]'))
})

test('uses read-only prose for direction when GFM autolinks lack source positions', () => {
  const source = 'متن [www.example.org] *API* فارسی'
  const body = 'متن [www.example.org] *\u2066API\u2069* فارسی'
  assert.equal(transformMarkdown(source).markdown, body)
  assert.ok(transformMarkdown(source, { mode: 'advanced' }).markdown.endsWith(body))
})

test('is idempotent with existing and generated controls', () => {
  const options = { latex: true, includeEdits: 'advanced' }
  for (const source of [
    'متن \u200E$x$\\(x\\) و \x60code\x60 فارسی API',
    '$x$متن API',
    'متن \u2066API \u2067עברית\u2069 docs\u2069 و XYZ',
    'متن \u2069XYZ',
    'متن \u2066XYZ',
    '\u200Eمتن فارسی'
  ]) {
    const first = transformMarkdown(source, options)
    const second = transformMarkdown(first.markdown, options)
    assert.equal(second.markdown, first.markdown, source)
    assert.deepEqual(second.edits, [], source)
  }
})
