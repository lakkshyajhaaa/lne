# ADR 0003: Plain Markdown with YAML Frontmatter as Universal Storage Format

## Status
Accepted

## Context
A core product principle of ln(e) is: *"Your knowledge belongs to you. Markdown is the source of truth. Zero vendor lock-in."*
Many existing tools store notes in proprietary databases, encrypted blobs, or obscure JSON structures, preventing users from accessing their files if the application is unavailable.

## Decision
1. **Source of Truth:** All notes are standard UTF-8 encoded `.md` files stored in normal filesystem directories.
2. **Metadata:** Document metadata (tags, aliases, custom properties) is stored directly inside the file using standard YAML frontmatter bounded by `---`.
3. **Links & Tags:** Internal links use the standard `[[Target Note]]` syntax. Tags use `#tag` syntax.
4. **Workspace Metadata Directory (`.lne/`):** Each workspace contains a `.lne/` folder holding workspace configuration (`workspace.json`), pinned notes, and cached search indexes.
5. **Disposable Cache:** The `.lne` cache can be completely deleted at any time without any data loss. The application automatically re-indexes the Markdown files upon opening.

## Consequences
- Notes can be opened, edited, and searched using Git, VS Code, Vim, Obsidian, or standard Unix command-line utilities.
- Complete data ownership and longevity.
