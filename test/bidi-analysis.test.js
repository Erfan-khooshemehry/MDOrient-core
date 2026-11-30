import assert from 'node:assert/strict'
import test from 'node:test'
import { analyzeUnit, graphemeBoundaries } from '../src/bidi-analysis.js'
import { parseMarkdown } from '../src/parse.js'
import { collectSourceRanges } from '../src/protected-ranges.js'

function inspect(source) {
  const ranges = collectSourceRanges(source, parseMarkdown(source))
  return analyzeUnit(source, ranges.units[0])
}

function runs(source) {
  return inspect(source).runs.map(({ start, end }) => source.slice(start, end))
}

test('classifies multilingual prose and contextual punctuation', () => {
  assert.equal(inspect('در زبان C++ از').base, 'rtl')
  assert.equal(inspect('English فارسی text').base, 'ltr')
  assert.equal(inspect('123 🙂 ?').base, 'auto')
  assert.equal(inspect('؟').base, 'rtl')
  for (const value of ['C++', 'C#', 'α + β', 'café', 'русский', '(API 2)']) {
    assert.deepEqual(runs('متن ' + value + ' فارسی'), [value])
  }
  assert.deepEqual(runs('English עברית text'), ['עברית'])
  assert.deepEqual(runs('متن 123 فارسی'), [])
  assert.deepEqual(runs('متن C, فارسی'), ['C'])
  assert.deepEqual(runs('متن API [docs](/guide) test فارسی'), ['API', 'docs', 'test'])
})

test('maps astral and combining clusters to source', () => {
  const ltr = 'متن \u{10400} cafe\u0301 فارسی'
  const rtl = 'Intro \u{1E900} 👨‍👩‍👧‍👦 می\u200Cروم end'
  assert.deepEqual(runs(ltr), ['\u{10400} cafe\u0301'])
  assert.deepEqual(runs(rtl), ['\u{1E900} 👨‍👩‍👧‍👦 می\u200Cروم'])
  for (const source of [ltr, rtl]) {
    const boundaries = graphemeBoundaries(source)
    for (const { start, end } of inspect(source).runs) {
      assert.ok(boundaries[start] && boundaries[end])
    }
  }
  assert.equal(graphemeBoundaries('e\u0301')[1], 0)
  assert.equal(graphemeBoundaries('\u{1E900}')[1], 0)
})

test('preserves authored directional scopes including scopes spanning AST siblings', () => {
  const authored = 'متن \u2066API \u2067עברית\u2069 docs\u2069 و XYZ'
  assert.deepEqual(runs(authored), ['XYZ'])
  assert.equal(inspect('متن \u2066\x60code\x60\u2069 و XYZ').technical.length, 0)
  assert.equal(inspect('\u200Eمتن فارسی').base, 'ltr')
  assert.equal(inspect('\u200Eمتن فارسی').anchor, null)
  for (const source of ['متن \u2069XYZ', 'متن \u2066XYZ', 'متن \u202EXYZ']) {
    assert.deepEqual(runs(source), [])
    assert.ok(inspect(source).diagnostics.some(item => item.code === 'AMBIGUOUS_BIDI'))
  }
})
