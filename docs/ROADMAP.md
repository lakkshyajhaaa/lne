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

## Phase 2 — Connected Knowledge Management

Focus on deep relational knowledge tools.

- [ ] Interactive 2D Knowledge Graph visualization (force-directed canvas)
- [ ] Dynamic backlinks panel with highlighted context excerpts
- [ ] Tag explorer with nested hierarchy (`#cs/os/memory`)
- [ ] Note templating engine (daily notes, technical specifications, lecture notes)
- [ ] Renaming refactoring (automatic update of incoming wikilinks)
- [ ] Orphan note filter and dead-link detection

---

## Phase 3 — Developer Tooling & Git Integration

Deep integration with the developer toolchain.

- [ ] Visual Git staging, unstaging, commit, and branch switching panel
- [ ] Visual side-by-side and inline diff viewer
- [ ] Integrated xterm.js terminal panel connected to local shells (pwsh, bash, zsh)
- [ ] Standalone `lne` CLI tool (`lne init`, `lne open`, `lne new`, `lne search`)
- [ ] SSH authentication and remote push/pull

---

## Phase 4 — Advanced Platform & Packaging

Performance, persistence, and desktop distribution.

- [ ] SQLite FTS5 persistent indexing engine
- [ ] File watcher external sync and conflict resolution
- [ ] Tauri v2 native desktop builds (Windows `.msi`/`.exe`, macOS `.dmg`, Linux `.deb`/`.AppImage`)
- [ ] Plugin extension host with sandboxed permissions

---

## Phase 5 — Ecosystem & Collaboration

- [ ] Real-time local-first collaboration via Yjs CRDT
- [ ] Optional local AI assistance (Ollama / Gemini / OpenAI)
- [ ] Plugin registry and community themes
