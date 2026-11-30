# ln(e)

> **A local-first technical knowledge, math, vector canvas, and live collaborative workspace.**

`ln(e)` brings together plain-text Markdown, offline KaTeX math, Mermaid diagrams, an interactive `.lnecanvas` diagramming engine, integrated Git/GitHub version control, and real-time collaborative editing — with **no account wall or proprietary lock-in**.

---

## Features at a Glance

### 1. Technical Notes, Math & CodeMirror 6 (`@lne/parser`, `@lne/renderer`, `@lne/graph`)
- **Four View Modes:** Switch seamlessly between **Preview**, **Editor**, **Split View**, and **Knowledge Graph** (`⌥1` – `⌥4`).
- **Rich Technical Markdown:** YAML frontmatter, `#nested/tags`, `[[wikilinks]]` with hover previews and unresolved-link detection, callout blocks (`> [!NOTE]`), syntax-highlighted fenced code blocks, Mermaid diagrams, and **offline bundled KaTeX** inline/display LaTeX math.
- **Knowledge Graph & Outline Inspector:** Interactive force-directed note graph, automated heading Outline, outgoing links, backlinks, and safe project-wide wikilink **Refactoring** when renaming notes.
- **Note Templates & Snapshots:** Start from built-in technical templates and browse or restore per-note **Version History** snapshots or `.lne` vault **Backups**.
- **Image Paste & Drop:** Paste screenshots from the clipboard or drop images straight into the editor to save and embed them in your vault (`![[asset.png]]`).

### 2. Native `.lnecanvas` Vector Canvas (`@lne/canvas`)
- **Full Diagramming Toolset:** Select (`V`), Pan (`H` / `Space+Drag`), Rectangle (`R`), Ellipse (`O`), Line (`L`), Arrow (`A`), Freehand Pen (`P`), Text (`T`), Eraser (`E`), and ephemeral Laser Pointer (`K`).
- **Curved Arrows & Hugging Labels:** Curve lines/arrows with interactive bend handles, drag bend offsets, and attach **path-hugging labels** directly onto arrows (either from a selected arrow or via the Text tool's **Arrow** mode).
- **Edge-Bound Connectors:** Arrows starting or ending inside boxes automatically snap (`startBinding` / `endBinding`) to the shape perimeter and follow as boxes are moved.
- **Architectural Fills & Styling:** Stroke colors, widths, `solid` / `dashed` / `dotted` styles, and `solid` / `hatch` / `stipple` fill patterns, plus wikilinked nodes (double-click to open target notes) and layer ordering / locking / grouping.
- **Live Note Embeds & Multi-Format Export:** Embed `![[Architecture Diagram.lnecanvas]]` live inside any Markdown note, inspect or edit the underlying JSON in Source/Split view, toggle grid snapping (dots/lines), and export diagrams as **SVG**, **PNG**, **JPG**, **WebP**, or **PDF**.

### 3. Local-First Persistence & Native OS Disk Vaults (`@lne/fs-adapter`)
- **Browser IndexedDB Vault:** Edits auto-persist locally to the browser's `lne-workspace-vault` IndexedDB store across reloads, with `beforeunload` warnings for unsaved changes.
- **Mount Real OS Folders (`Open folder`):** Work directly against local directories via the File System Access API (`DirectoryHandleFilesystemAdapter`) with instant hot-swapping.
- **Drag-and-Drop & Import:** Drop `.md`, `.lnecanvas`, or image files onto the workspace or import folders directly from the sidebar.
- **PWA Offline Ready:** Ships with a web app manifest, bundled KaTeX assets, and a Service Worker (`/sw.js`) for reliable offline loading.

### 4. Share & Live Collaborative Editing (`server/collab-relay.mjs`)
- **Real-Time Multi-Peer Rooms (`#/workspace?room=...&file=...`):** Start a live session from the **Share** modal to co-edit notes in real time over `BroadcastChannel` (instant cross-tab sync) and WebSockets (`/ws/collab`), using minimal diff patching.
- **Live Presence & Activity Feed:** View online peer pills in the header, colored **remote cursors & selection highlights** inside CodeMirror, and a live line-level **Live changes** activity feed.
- **Zero-Server Snapshot Links (`#/workspace?snap=...`):** Compress and share a self-contained note + its embedded `.lnecanvas` diagrams right inside the URL fragment — no backend required for read/fork sharing.

### 5. Developer Workflow, Git, Terminal & CLI (`@lne/git-adapter`, `@lne/cli`)
- **Integrated Source Control & GitHub Sync:** Stage/unstage hunks & files, inspect side-by-side diffs (`DiffViewer`), manage branches, explore commits & rollback, create/merge Pull Requests, create Tags/Releases, resolve sync conflicts, and authenticate via GitHub PAT or serverless OAuth (`/api/github/oauth`).
- **Command Palette (`⌘K` / `Ctrl+K`) & BM25 Search (`@lne/search`):** Instant keyboard navigation across workspace files and actions, plus full-text BM25 ranked search.
- **Multi-Tab Integrated Terminal (`Ctrl+\``):** Run workspace/Git commands inside bottom terminal tabs.
- **Sandboxed Plugin Host:** Enable/disable workspace extensions with scoped permission badges in the **Plugins** modal.
- **Workspace CLI (`@lne/cli`):** Initialize vaults, create notes, search, export HTML, and sync from your shell (`lne init`, `new`, `search`, `export`, `push`, `pull`, `status`).

---

## Quick Start

```bash
# Install workspace dependencies
npm install

# Start Vite dev server + built-in WebSocket collab relay (/ws/collab)
npm run dev

# Build production bundle (@lne/desktop)
npm run build

# Run full unit & integration test suite (Vitest)
npm test
```

Open `http://localhost:5173/` for the landing page, or jump straight into `http://localhost:5173/#/workspace`.

### Optional Deployment & Environment Configuration

- **Production Collaborative Relay:** Start the standalone zero-dependency RFC 6455 WebSocket relay via `node server/collab-relay.mjs` (listens on port `8787`, `/ws/collab` by default) and configure `VITE_COLLAB_WS_URL=wss://your-relay.example.com/ws/collab` when building the frontend. In local development (`npm run dev`), Vite mounts `/ws/collab` automatically.
- **GitHub OAuth (Optional):** Set `VITE_GITHUB_CLIENT_ID`, `GITHUB_CLIENT_ID`, and `GITHUB_CLIENT_SECRET` to enable one-click GitHub OAuth through [`api/github/oauth.ts`](./api/github/oauth.ts) (compatible with Vite dev and Vercel serverless deployments). Users can also connect anytime with a personal access token (PAT).

---

## Keyboard Shortcuts

### Workspace

| Shortcut | Action |
| --- | --- |
| `⌘K` / `Ctrl+K` | Open Command Palette (files & actions) |
| `⌘S` / `Ctrl+S` | Save current file |
| `⌘E` / `Ctrl+E` | Toggle Preview/Canvas & Editor/Source |
| `⌥1` – `⌥4` | Switch Preview / Editor / Split / Graph view |
| `⌥B` | Toggle Explorer sidebar |
| `⌥O` | Toggle Outline / Backlinks inspector |
| `Ctrl+\`` | Toggle bottom Terminal / Git panel |
| `Esc` | Close active modal, drawer, or prompt |

### Vector Canvas (`.lnecanvas`)

| Key / Shortcut | Tool / Action |
| --- | --- |
| `V` | Select & move |
| `H` / `Space+Drag` | Pan canvas |
| `R` / `O` | Rectangle / Ellipse |
| `L` / `A` | Line / Arrow |
| `P` / `T` / `E` / `K` | Pen / Text / Eraser / Laser pointer |
| `Ctrl/⌘+Z` / `Ctrl/⌘+Shift+Z` | Undo / Redo |
| `Ctrl/⌘+D` | Duplicate selected elements |

---

## Workspace Architecture

```text
apps/desktop            React + Vite workspace UI, CodeMirror 6, & landing page
packages/core           Shared domain models & EventBus
packages/parser         Frontmatter YAML, Markdown AST, tags, & wikilinks
packages/renderer       Sanitized HTML, offline KaTeX, Mermaid, & .lnecanvas embeds
packages/canvas         .lnecanvas schema, SceneGraph, edge binding, & SVG/PNG/PDF export
packages/search         BM25 full-text & tag search engine
packages/graph          Knowledge graph topology & safe wikilink refactoring
packages/fs-adapter     Memory, IndexedDB vault, & File System Access API adapters
packages/git-adapter    Mock Git & GitHub REST/Git sync adapter
packages/cli            Standalone `lne` CLI commands
server/collab-relay.mjs Zero-dependency RFC 6455 WebSocket room relay
api/github/oauth.ts     Stateless GitHub OAuth code exchange handler
```

## License

[MIT](./LICENSE)
