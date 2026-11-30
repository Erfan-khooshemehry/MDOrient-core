import assert from 'node:assert/strict'
import test from 'node:test'
import { transformMarkdown } from '../src/index.js'

test('reports all three edit detail levels using original UTF-16 offsets', () => {
  const source = '\uFEFF# 🙂 Hello'
  const basic = transformMarkdown(source, { includeEdits: 'simple' })
  const full = transformMarkdown(source, { includeEdits: 'advanced' })
  const noEdits = transformMarkdown(source, { includeEdits: 'false' })
  assert.equal(basic.markdown, '\uFEFF# 🙂 \u200EHello')
  assert.equal(full.markdown, basic.markdown)
  assert.equal(noEdits.markdown, basic.markdown)
  assert.ok(!('edits' in noEdits) && !('edits' in transformMarkdown(source)))
  assert.deepEqual(basic.edits, [{ offset: 6, text: '\u200E' }])
  assert.deepEqual(full.edits, [{ offset: 6, outputOffset: 6, text: '\u200E', kind: 'block-mark' }])
  assert.deepEqual(transformMarkdown('', { includeEdits: 'advanced' }).edits, [])
  const math = transformMarkdown('متن $a$\\(b\\)', { latex: true, includeEdits: 'advanced' })
  assert.deepEqual(math.edits.map(edit => [edit.offset, edit.outputOffset, edit.text, edit.kind]), [
    [0, 0, '\u200F', 'block-mark'], [4, 5, '\u200E', 'inline-math'],
    [7, 9, '\u200E', 'inline-math'], [12, 15, '\u200E', 'inline-math']
  ])
})

test('validates public input and does not mutate options', () => {
  for (const [source, options] of [[null], ['hello', null], ['hello', []],
    ['hello', { mode: 'auto' }], ['hello', { latex: 1 }], ['hello', { mermaid: 'true' }],
    ['hello', { includeEdits: false }], ['hello', { includeEdits: 'all' }]]) {
    assert.throws(() => transformMarkdown(source, options), TypeError)
  }
  assert.equal(transformMarkdown('hello', Object.freeze({ latex: true })).metadata.mode, 'unicode')
})
