# Changelog

This file records notable changes to BiDiMD. It follows [Keep a Changelog 1.1.0](https://keepachangelog.com/en/1.1.0/).

## Unreleased

### Added

- Headless `@bidimd/core` package with two transformation modes, `unicode` and `advanced`, and three levels of edit reporting.
- Source protection for CommonMark and GFM, all four LaTeX delimiter forms, Mermaid fences, and authored HTML, plus Unicode 17.0.0 direction and grapheme handling.
- Manifest-free cleanup of recognizable BiDiMD formatting in current Markdown.
- Full-feature Markdown fixture, focused regression tests, and a repeatable Core benchmark.
- Public README with installation, API, and development examples.

### Changed

- Advanced Mode embeds the supplied Hybrid CSS + Unicode Test stylesheet verbatim, including the Mermaid rules under either recognition setting. Cleanup recognizes both the current block and earlier generated styles.
- Revised the planned Core MVP to use checked source insertions. A post-transform structural reparse remains a candidate for future work. It would compare the edited Markdown's syntax-bearing nodes against the input, accounting for the inserted controls and stylesheet.
