import assert from 'node:assert/strict'
import { Buffer } from 'node:buffer'
import { platform, release, arch } from 'node:os'
import { performance } from 'node:perf_hooks'
import { reverseEdits, transformMarkdown } from '@bidimd/core'

const section = [
  '## یک نمونه برای BiDiMD',
  '',
  'در این متن C++ و (API 2) و café را با \x60x > y\x60 و $x_i + y$ مقایسه می‌کنیم.',
  'English documentation includes فارسی and עברית in the same paragraph.',
  '',
  '| فارسی API | English فارسی |',
  '| :--- | ---: |',
  '| متن C++ | $x$ |',
  '',
  'نمونه [guide](https://example.org/path) و <bdi>فارسی</bdi>.',
  '',
  '\\[x^2+y^2=z^2\\]',
  '',
  '~~~mermaid',
  'flowchart LR',
  '  A --> B',
  '~~~',
  '',
  ''
].join('\n')

console.log('BiDiMD Core ' + process.version + ' on ' + platform() + ' ' + release() + ' ' + arch())
const results = []
for (const target of [16, 128, 512]) {
  const source = section.repeat(Math.ceil(target * 1024 / Buffer.byteLength(section)))
  const bytes = Buffer.byteLength(source)
  for (const mode of ['unicode', 'advanced']) {
    const options = { mode, latex: true, mermaid: true }
    const warm = transformMarkdown(source, options)
    assert.notEqual(warm.markdown, source)
    assert.equal(reverseEdits(warm.markdown), source)
    const durations = []
    for (let sample = 0; sample < 3; sample++) {
      const start = performance.now()
      const result = transformMarkdown(source, options)
      durations.push(performance.now() - start)
      assert.equal(result.markdown, warm.markdown)
    }
    const [min, median, max] = durations.sort((a, b) => a - b)
    results.push({
      mode, bytes,
      'median ms': +median.toFixed(1),
      'min ms': +min.toFixed(1),
      'max ms': +max.toFixed(1),
      'MiB/s': +(bytes * 1000 / (median * 1024 ** 2)).toFixed(2)
    })
  }
}
console.table(results)
