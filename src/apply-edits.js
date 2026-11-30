export function applyInsertions(source, insertions, boundaries) {
  const ordered = insertions.sort((a, b) => a.offset - b.offset || a.order - b.order)
  const chunks = []
  const edits = []
  let cursor = 0
  let added = 0
  for (let i = 0; i < ordered.length;) {
    const { offset, kind } = ordered[i]
    if (!Number.isInteger(offset) || offset < cursor || offset > source.length || !boundaries[offset]) {
      throw new RangeError('Invalid source insertion boundary.')
    }
    let text = ''
    let combined = false
    while (i < ordered.length && ordered[i].offset === offset) {
      const next = ordered[i++]
      if (next.text !== '\u200E' || !text.endsWith('\u200E')) text += next.text
      combined ||= next.kind !== kind
    }
    edits.push({ offset, outputOffset: offset + added, text, kind: combined ? 'combined' : kind })
    chunks.push(source.slice(cursor, offset), text)
    added += text.length
    cursor = offset
  }
  chunks.push(source.slice(cursor))
  return { markdown: chunks.join(''), edits }
}
