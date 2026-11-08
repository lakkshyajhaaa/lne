# ln(e)

> **$\ln(e) = 1$**  
> *"Your knowledge. Your files. Your workspace."*

[![CI](https://github.com/lne-workspace/ln-e/actions/workflows/ci.yml/badge.svg)](https://github.com/lne-workspace/ln-e)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Local First](https://img.shields.io/badge/Storage-Local--First-emerald.svg)](https://localfirstweb.dev)

**ln(e)** (pronounced *L-N-E*) is an open-source, local-first technical knowledge and developer workspace. It bridges the gap between technical note-taking, mathematical derivation, architectural diagramming, connected knowledge graphs, and developer tooling into one cohesive environment.

---

## Key Features

- **Filesystem As Source of Truth:** Your documents are standard Markdown files stored locally on your machine. Zero vendor lock-in, zero proprietary databases.
- **Advanced Markdown Editor:** Built on CodeMirror 6 with live preview, split-pane editing, syntax highlighting, and autosave.
- **First-Class Technical Visualizations:**
  - Native **$\LaTeX$ mathematics** rendered with KaTeX: inline `$ \ln(e) = 1 $` and blocks.
  - Native **Mermaid diagrams**: flowcharts, sequence diagrams, class models, state machines.
  - Code syntax highlighting across 100+ programming languages.
- **Connected Knowledge Graph:**
  - Bidirectional internal linking with `[[Note Title]]` and `[[Note Title|Alias]]`.
  - Automatic backlink detection and excerpt previews.
  - Nested tag taxonomy (`#cs/algorithms`).
  - Interactive knowledge graph exploration.
- **Integrated Git Version Control:** Stage, unstage, commit, switch branches, and view visual diffs directly inside your workspace.
- **Developer Terminal & CLI:** Integrated terminal panel and standalone `lne` command-line tool.
- **Swiss Minimalist Aesthetic:** Focused, distraction-free typography and dark/light themes tailored for developers, researchers, and engineers.

---

## Repository Structure

This repository is structured as a modular TypeScript monorepo:

```
ln-e/
├── apps/
│   └── desktop/           # Vite + React + CodeMirror 6 desktop workspace application
├── packages/
│   ├── core/              # Event bus, application state, and domain models
│   ├── parser/            # Markdown AST, wikilinks, tags, and frontmatter parser
│   ├── renderer/          # KaTeX, Mermaid, and code highlighting engine
│   ├── graph/             # Knowledge graph indexing, backlinks, and orphan detection
│   ├── search/            # Full-text search and query filtering engine
│   ├── fs-adapter/        # Filesystem adapters (Node, Browser FS Access, Memory)
│   ├── git-adapter/       # Git CLI operations and diff engine
│   └── cli/               # The `lne` CLI utility
└── docs/                  # Architecture specifications and ADRs
```

---

## Quickstart

### Prerequisites
- Node.js >= 18
- npm >= 9

### Installation
```bash
git clone https://github.com/lne-workspace/ln-e.git
cd ln-e
npm install
```

### Running the Development Workspace
```bash
npm run dev
```

### Running Tests
```bash
npm test
```

### Building for Production
```bash
npm run build
```

---

## Documentation

- [Architecture Specification](docs/ARCHITECTURE.md)
- [Development Roadmap](docs/ROADMAP.md)
- [Architectural Decision Records (ADRs)](docs/ADR/)

---

## License

MIT License. See [LICENSE](LICENSE) for details.
