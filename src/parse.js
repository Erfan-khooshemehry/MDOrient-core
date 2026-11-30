import { unified } from 'unified'
import remarkParse from 'remark-parse'
import remarkGfm from 'remark-gfm'
import remarkFrontmatter from 'remark-frontmatter'
import remarkMath from 'remark-math-extended'

export const parserVersion = 'remark-parse@11.0.0'

const base = unified().use(remarkParse).use(remarkGfm).use(remarkFrontmatter, ['yaml', 'toml']).freeze()
const withMath = base().use(remarkMath).freeze()

export function parseMarkdown(source, { latex = false } = {}) {
  const root = (latex ? withMath : base).parse(source)
  if (source.charCodeAt(0) === 0xFEFF) {
    for (const { node } of walk(root)) {
      if (node.position) {
        node.position.start.offset++
        node.position.end.offset++
      }
    }
  }
  return root
}

export function* walk(root) {
  const stack = [{ node: root, scopeEnd: root.position.end.offset }]
  while (stack.length) {
    const { node, scopeEnd } = stack.pop()
    yield { node, scopeEnd }
    const children = node.children ?? []
    const end = ['blockquote', 'listItem', 'footnoteDefinition'].includes(node.type)
      ? node.position.end.offset
      : scopeEnd
    for (let i = children.length - 1; i >= 0; i--) {
      stack.push({ node: children[i], scopeEnd: end })
    }
  }
}

export function nodeRange(node) {
  return { start: node.position.start.offset, end: node.position.end.offset }
}
