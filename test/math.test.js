import assert from 'node:assert/strict'
import test from 'node:test'
import { parseMarkdown, walk } from '../src/parse.js'
import { collectSourceRanges } from '../src/protected-ranges.js'

function collect(source, options) {
  return collectSourceRanges(source, parseMarkdown(source, options), options)
}

test('recognizes all math styles without altering their source', () => {
  const inline = ['$x_i$', '\\(\\frac{a}{b}\\)']
  const display = ['$$x^2$$', '$$\nx_i + y\n$$', '\\[x+y\\]']
  const source = 'Before ' + inline.join(' then ') + ' and ' + display.join('\n\n')
  const result = collect(source, { latex: true })
  const math = result.units.flatMap(unit => unit.parts).filter(part => part.type === 'math')
  assert.deepEqual(math.map(part => source.slice(part.start, part.end)), inline)
  for (const formula of display) {
    const start = source.indexOf(formula)
    assert.ok(result.protectedRanges.some(range => range.start <= start && range.end >= start + formula.length), formula)
  }
  assert.deepEqual(result.diagnostics, [])
})

test('respects escapes and Markdown precedence around math', () => {
  const source = 'Cost \\$10, literal \\\\(x\\\\), $n$, \x60$hidden$\x60, [link](https://example.org/$path).\n\n~~~text\n$hidden$\n~~~'
  const result = collect(source, { latex: true })
  assert.deepEqual(result.diagnostics, [])
  assert.deepEqual(result.units.flatMap(unit => unit.parts).filter(part => part.type === 'math')
    .map(part => source.slice(part.start, part.end)), ['$n$'])
})

test('protects disabled or unresolved math up to the correct boundary', () => {
  const source = 'Left $x$ right.\n\nBefore \\(y\\) end.\n\n\\[a+b\\]\n\nFinal'
  const disabled = collect(source, { latex: false })
  assert.equal(disabled.units.flatMap(unit => unit.parts).filter(part => part.type === 'math').length, 0)
  for (const raw of ['$x$', '\\(y\\)', '\\[a+b\\]']) {
    const start = source.indexOf(raw)
    assert.ok(disabled.closedBoundaries.has(start))
    assert.ok(disabled.closedBoundaries.has(start + raw.length))
  }
  assert.ok(disabled.units[0].parts.some(part => part.value === 'Left '))
  for (const latex of [false, true]) {
    for (const opening of ['\\[', '$$']) {
      const nested = '> ' + opening + '\n> x = y\n\nOutside'
      const result = collect(nested, { latex })
      assert.ok(result.diagnostics.some(item => item.code === 'AMBIGUOUS_MATH' &&
        item.start === 2 && item.end === nested.indexOf('\n\n')))
      assert.ok(result.units.at(-1).parts.some(part => part.value === 'Outside'))
    }
    for (const source of ['Prose \\(x', '$$\nx + y', '\\[\nx + y']) {
      assert.ok(collect(source, { latex }).diagnostics.some(item =>
        item.code === 'AMBIGUOUS_MATH' && item.end === source.length))
    }
  }
})

test('distinguishes an escaped literal dollar from an adjacent math opener', () => {
  const source = 'متن *API* \\$$unclosed پیرامون'
  for (const latex of [false, true]) {
    const result = collect(source, { latex })
    assert.deepEqual(result.units[0].parts, [])
    assert.ok(result.diagnostics.some(item => item.code === 'AMBIGUOUS_MATH'))
  }
})

test('protects backslash inline math when the apparent closer is escaped', () => {
  for (const source of ['متن \\(a\\\\) API ب', 'متن \\(a\\\\) inside b\\) API ب']) {
    for (const latex of [false, true]) {
      const result = collect(source, { latex })
      assert.deepEqual(result.units[0].parts, [])
      assert.ok(result.diagnostics.some(item => item.code === 'AMBIGUOUS_MATH'))
    }
  }
})

test('protects Mermaid independently of recognition', () => {
  const source = '~~~mermaid\nflowchart LR\n A --> B\n~~~\n\n~~~mermaid-example\nbody\n~~~\n\n~~~text\nbody\n~~~'
  const code = [...walk(parseMarkdown(source))].map(entry => entry.node).filter(node => node.type === 'code')
  assert.equal(code.length, 3)
  for (const mermaid of [false, true]) {
    const result = collect(source, { mermaid })
    assert.equal(result.protectedRanges.length, 3)
    for (const [index, range] of result.protectedRanges.entries()) {
      assert.equal(source.slice(range.start, range.end),
        source.slice(code[index].position.start.offset, code[index].position.end.offset))
    }
    assert.equal(result.mermaidRanges.length, mermaid ? 1 : 0)
  }
})
