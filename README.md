# BiDiMD Core

BiDiMD Core prepares Markdown for reading when right-to-left prose, such as Persian, Arabic, or Hebrew, is mixed with left-to-right text, code, and mathematical notation. It returns Markdown with targeted directional controls and, in Advanced mode, an embedded stylesheet.

- Detects paragraph direction and text runs using Unicode bidirectional properties and grapheme boundaries.
- Inserts formatting into the original source to preserve Markdown syntax, whitespace, and protected content.
- Produces repeatable output and can report skipped edits or return their source offsets.
- Runs as a JavaScript ES module. The caller handles file I/O and rendering.

## Transformation modes



| Mode | suitable for | Prose | Code, math, and diagrams |
| --- | --- | --- | --- |
| `unicode` | simple `.md` viewers: viewers without CSS support, such as [GitHub](https://github.com/), [GitLab](https://about.gitlab.com/), [Discord](https://discord.com/), etc. | Adds LRM or RLM for block direction and directional isolates around opposite-direction runs where safe. | Can isolate inline code in RTL prose and add LRM outside recognized inline math delimiters; but might not work properly specially for not-supporting `.md` viewers. |
| `advanced` | advanced `.md` viewers: viewers that support CSS rendering, such as [VS Code](https://code.visualstudio.com/), [Obsidian](https://obsidian.md/), [Markdot](https://play.google.com/store/apps/details?id=com.estsoft.almd), etc. | Isolates LTR runs in RTL prose and embeds a fixed `<style>` block. | Uses CSS for rendered code, math, and Mermaid in viewers that apply embedded styles. |

## Installation

When the package is available from your npm registry, install it in your project:

```sh
npm install @bidimd/core
```

To work from a repository checkout, run `npm ci` at its root. The examples and development commands use Node.js 24 or later.

## Quick start

```js
import { transformMarkdown } from '@bidimd/core'

const source = 'در زبان C++ از'
const { markdown, diagnostics, edits } = transformMarkdown(source, {
  mode: 'unicode',
  includeEdits: 'simple'
})

console.log(markdown)
console.log(diagnostics)
console.log(edits)
```

Before and after, with escapes showing the invisible characters:

```text
Before:   در زبان C++ از
Unicode:  \u200fدر زبان \u2066C++\u2069 از
Advanced: در زبان \u2066C++\u2069 از
```

The Advanced output also contains the embedded stylesheet. To convert a file, save this as `convert.mjs` and run `node convert.mjs` alongside `input.md`:

```js
import { readFileSync, writeFileSync } from 'node:fs'
import { transformMarkdown } from '@bidimd/core'

const source = readFileSync('input.md', 'utf8')
const result = transformMarkdown(source, { mode: 'advanced', latex: true })
writeFileSync('output.md', result.markdown, 'utf8')
```

## API

### `transformMarkdown(source, options?)`

Pass a Markdown string. Invalid input or invalid values for the options below throw `TypeError`.

| Option | Default | Values and behavior |
| --- | --- | --- |
| `mode` | `'unicode'` | `'unicode'` or `'advanced'` |
| `latex` | `false` | Set to `true` to recognize supported LaTeX delimiters. Math-like spans are conservatively protected with the option off. |
| `mermaid` | `false` | Set to `true` to recognize Mermaid fences. Fence contents are protected in either setting, and the Advanced stylesheet always contains Mermaid rules. |
| `includeEdits` | `'false'` | `'false'` omits edit records, `'simple'` reports source offsets and insertions, and `'advanced'` adds output offsets and edit kinds. Use strings for all three values. |

The result contains:

- `markdown` — the transformed Markdown string.
- `diagnostics` — entries with `code`, `message`, `start`, and `end`. The offsets form a half-open range in the original source.
- `metadata` — `mode`, `engineVersion`, `parserVersion`, `unicodeBidiVersion`, and `unicodeGraphemeVersion`.
- `edits` — when requested, ordered `{ offset, text }` records. Detailed reporting adds `outputOffset` and `kind`. Enabled reporting returns an empty array when there are no edits.

All offsets count JavaScript UTF-16 code units.

### `reverseEdits(source)`

Returns the Markdown string after removing recognizable BiDiMD controls and styles. It works on current Markdown without edit records, including documents manually edited after transformation. To switch modes, start from the original Markdown or clean up the transformed Markdown first:

```js
import { reverseEdits, transformMarkdown } from '@bidimd/core'

const transformed = transformMarkdown('در زبان C++ از')
const cleaned = reverseEdits(transformed.markdown)
const { markdown } = transformMarkdown(cleaned, { mode: 'advanced' })
```

Cleanup can remove authored directional controls that match BiDiMD's insertion patterns. Edited styles and ambiguous controls can remain.

## Markdown compatibility

- CommonMark and GFM parsing includes headings, emphasis, links, nested lists, tables, task lists, strikethrough, autolinks, and footnotes. Leading YAML and TOML front matter is preserved.
- Optional LaTeX recognition covers `$...$`, `$$...$$`, `\(...\)`, and `\[...\]`. Unresolved or unsafe delimiters may be skipped with a diagnostic. Math display depends on the viewer's delimiter support.
- The engine preserves fenced code, Mermaid source, link targets, and authored HTML and CSS. Ambiguous syntax may be left intact instead of edited.
- Advanced styles require a viewer that applies embedded CSS. Heading IDs, alignment, and the appearance of mixed-direction text can vary by renderer.

## Development

From the repository root:

```sh
npm ci
npm test
npm run benchmark:core
```

In a standalone checkout, `npm test` currently reports a missing stylesheet fixture in `test/advanced.test.js`. Run `node --test test/core.test.js` for the public Markdown fixture, which exercises both modes. The benchmark measures both modes on mixed Markdown of roughly 16, 128, and 512 KiB.

See the [changelog](CHANGELOG.md) for notable changes.
