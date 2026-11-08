# ADR 0001: Selection of CodeMirror 6 over TipTap

## Status
Accepted

## Context
ln(e) requires a Markdown-native editor capable of handling large technical documents with code blocks, mathematical notation ($\LaTeX$), and diagrams. The two primary candidates evaluated were **TipTap** (built on ProseMirror) and **CodeMirror 6**.

## Analysis
- **TipTap / ProseMirror:**
  - Designed primarily for WYSIWYG rich text document authoring.
  - Requires translating Markdown into an internal JSON schema AST on load, and serializing back to Markdown on save.
  - This round-trip conversion often modifies raw Markdown whitespace, alters custom link formatting, changes list indentation, and can mangle non-standard syntax.
  - Modifying the underlying text directly requires traversing schema nodes.
- **CodeMirror 6:**
  - Modern, modular, and designed from scratch for code and structured markup.
  - Operates directly on the raw text string buffer. Markdown source code is preserved with 100% fidelity.
  - Features Lezer, an incremental parser that can parse Markdown and sub-languages (LaTeX, JavaScript, Python) with extreme speed.
  - Supports live preview through CodeMirror Decorations (inline widgets, replace decorations) as well as side-by-side synchronized split panes.
  - Extensible with full Vim keybindings, autocomplete, multiple cursors, and virtualized scrolling for massive files.

## Decision
We select **CodeMirror 6** as the core editor foundation for ln(e).

## Consequences
- Zero loss or modification of user Markdown files.
- Excellent performance even on multi-thousand-line documents.
- Full control over custom syntax extensions (e.g. `[[wikilinks]]`, `#tags`, math blocks).
