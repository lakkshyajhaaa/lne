# ln(e) Development Roadmap

This roadmap outlines the phased development plan for **ln(e)**. Each phase produces working, verifiable software without placeholder interactions.

---

## Phase 1 — MVP Foundation (Completed)

The objective of Phase 1 is a rock-solid, production-grade technical workspace foundation.

- [x] **Architecture & Specification Blueprint**
  - [x] Product specification analysis
  - [x] Modular software architecture definition
  - [x] Repository monorepo structure
  - [x] Dependency compatibility audit
  - [x] Document storage and `.lne` workspace format specification
  - [x] Editor and rendering pipeline architecture
  - [x] Workspace UI layout design
  - [x] Risk mitigation and trade-off analysis
  - [x] Architectural Decision Records (ADRs 0001-0004)
- [x] **Core Packages Implementation**
  - [x] `@lne/core`: EventBus, state management, models
  - [x] `@lne/fs-adapter`: Memory & Node/Web filesystem adapters
  - [x] `@lne/parser`: Unified AST, frontmatter, wikilinks, headings, tags
  - [x] `@lne/renderer`: KaTeX math, Mermaid diagrams, code highlighting
  - [x] `@lne/search`: Inverted index and query engine
  - [x] `@lne/graph`: Knowledge graph indexer, backlinks, orphan detection
  - [x] `@lne/git-adapter`: Git status parser, diff viewer bridge
- [x] **Workspace Application UI**
  - [x] Swiss minimalist interface (Dark & Light modes)
  - [x] Workspace manager (Create, open, file tree, new file/folder, rename, delete)
  - [x] CodeMirror 6 editor with live syntax highlighting and line numbers
  - [x] Synchronized live preview pane (split view & single view modes)
  - [x] KaTeX math formulas ($\ln(e) = 1$, equations, matrices)
  - [x] Mermaid diagrams (flowcharts, sequence diagrams, class diagrams)
  - [x] Global workspace search with real-time match highlighting
  - [x] Document outline navigation
  - [x] Export document to Markdown and formatted HTML
  - [x] Unit and integration test suite (25/25 passing)

---

## Phase 2 — Connected Knowledge Management (Completed)

Focus on deep relational knowledge tools.

- [x] **Wikilink Parsing & Resolution Engine:** Support for aliases `[[Target|Alias]]`, anchor headings `[[Target#Heading]]`, duplicate title resolution by directory proximity, and case-insensitive resolution.
- [x] **Bidirectional Backlinks:** Context excerpts, line numbers, and fast lookup.
- [x] **Safe, Previewable Wikilink Refactoring:** Automatic occurrence detection, line-by-line diff preview modal, atomic multi-file refactoring, and rollback snapshot recovery when notes are renamed.
- [x] **Hierarchical Tag Taxonomy:** Segment parsing (`#cs/systems/os`), tree taxonomy builder, collapsible tag tree navigation, and path prefix search.
- [x] **Interactive Force-Directed Knowledge Graph:** Real-time physics canvas (repulsion, spring tension, center gravity), velocity damping, drag-and-drop node physics, zoom & pan, filter search, and click-to-open.
- [x] **Document Outlines & Templates Engine:** Built-in technical specifications, CS lecture, and daily developer log templates with automated frontmatter; smooth outline heading navigation.
- [x] **Dead & Broken Link Detection:** Workspace-wide detection of unresolved links with alerts and targets tracking.
- [x] **Integration Test Suite:** 31/31 unit and integration tests passing.

---

## Phase 3 — Developer Tooling & Git Integration (Completed)

Deep integration with the developer toolchain.

- [x] **Visual Git Staging & Branch Management:** Staging individual files, unstage, Stage All, Unstage All, Branch creation and checkout.
- [x] **Visual Line-by-Line Diff Viewer:** Unified git diff parser with line numbering, addition/deletion counters, and interactive stage/unstage toggle.
- [x] **Commit History & Remote Synchronization:** Interactive commit history timeline, commit message dialog, remote push and pull controls with ahead/behind counters.
- [x] **Integrated Terminal Session Manager:** Multi-terminal tabs (`lne`, `pwsh`, `bash`, `cmd`), working directory awareness (`pwd`, `cd`, `ls`), command history navigation (Up/Down arrow keys).
- [x] **Standalone `lne` CLI & Terminal Command Integration:** Built-in commands `lne new`, `lne search`, `lne export`, `lne push`, `lne pull`, `lne status`, and `git` commands executed directly inside the terminal.
- [x] **Integration Test Suite:** 33/33 unit and integration tests passing.

---

## Phase 4 — Advanced Platform & Packaging

Performance, persistence, and desktop distribution.

- [x] **Full-Text Search Engine (FTS5 / BM25):** BM25 term frequency-inverse document frequency weighting, prefix wildcards (`*`), exact phrase quoting (`"..."`), and metadata filters (`tag:`, `path:`).
- [x] **Disposable & Rebuildable Index Cache:** Fast serialization and deserialization via `.lne/index.json` with zero database lock-in.
- [x] **External Modification & 3-Way Conflict Resolution:** Detects background external file changes when editor buffer is dirty; interactive modal with 3 reconciliation strategies (`keep_memory`, `accept_disk`, `save_both`).
- [x] **Workspace Backup & Disaster Recovery:** Point-in-time snapshot creation, local storage in `.lne/backups/`, and 1-click workspace restoration.
- [x] **Sandboxed Plugin & Extension Host:** Declared permission scopes (`read-workspace`, `write-workspace`, `ui-statusbar`, `custom-renderer`, `fs:read`, `fs:write`), dynamic enable/disable toggling, and built-in sample extensions.
- [x] **Test Verification:** 11 test suites and 42 tests passing with 100% success.
- [ ] Tauri v2 native desktop builds (Windows `.msi`/`.exe`, macOS `.dmg`, Linux `.deb`/`.AppImage`)

---

## Phase 5 — Ecosystem & Collaboration

- [ ] Real-time local-first collaboration via Yjs CRDT
- [ ] Optional local AI assistance (Ollama / Gemini / OpenAI)
- [ ] Plugin registry and community themes
