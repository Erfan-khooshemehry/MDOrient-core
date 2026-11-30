import { readFileSync, writeFileSync } from 'node:fs'
import { transformMarkdown } from "file:///D:/CODING/BiDiMD/public/src/index.js";

const source = readFileSync('input.md', 'utf8')

const _mode = "advanced"

const result = transformMarkdown(source, {
  mode: _mode,
  latex: true,
  mermaid: true,
  includeEdits: 'simple'
})

writeFileSync(`output_${_mode}.md`, result.markdown, 'utf8')
console.log(result.diagnostics)