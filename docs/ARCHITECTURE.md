# ln(e) — Architecture & Technical Specification

> **Product:** ln(e) (Pronunciation: *L-N-E*, Logo: $\ln(e)=1$)  
> **Category:** Open-source, local-first technical knowledge and developer workspace  
> **Motto:** *"Your knowledge. Your files. Your workspace."*

---

## 1. Executive Summary & Specification Analysis

ln(e) addresses a fundamental fragmentation in current developer workflows:
- **Note-taking tools (e.g. Obsidian, Notion)** lack developer tools such as integrated Git staging/diffing, integrated terminal sessions, and deep code workflow support.
- **Code editors (e.g. VS Code)** are optimized for code manipulation but offer poor out-of-the-box knowledge graph traversal, mathematical derivation support, and connected note linking.
- **Git GUIs (e.g. GitHub Desktop)** are separate windows completely detached from documentation.

ln(e) unites these three paradigms around one single source of truth: **plain Markdown files on the local filesystem**.

---

## 2. Subsystem Architecture

The system is decomposed into 13 independent subsystems:

```
┌────────────────────────────────────────────────────────────────────────┐
│                        Presentation Layer (UI)                         │
│   Left Sidebar  │   Center Canvas (Tabs, Split, Edit)   │  Right / Bot │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │ Events & Direct Invocations
┌───────────────────────────────────▼────────────────────────────────────┐
│                       Subsystem Core Layer                             │
│  ┌─────────────────────────┐  ┌─────────────────────────────────────┐  │
│  │ Application Core        │  │ Workspace Engine                    │  │
│  │ • EventBus              │  │ • Config (.lne/workspace.json)      │  │
│  │ • State store           │  │ • Discovery & tree traversal        │  │
│  └─────────────────────────┘  └─────────────────────────────────────┘  │
│  ┌─────────────────────────┐  ┌─────────────────────────────────────┐  │
│  │ Document Engine         │  │ Knowledge Graph Engine              │  │
│  │ • Buffer management     │  │ • Wikilink resolution               │  │
│  │ • Autosave & snapshots  │  │ • Backlinks & orphan detection      │  │
│  └─────────────────────────┘  └─────────────────────────────────────┘  │
│  ┌─────────────────────────┐  ┌─────────────────────────────────────┐  │
│  │ Search & Indexing Engine│  │ Synchronization Engine              │  │
│  │ • Inverted token index  │  │ • FS diffing & conflict detection   │  │
│  │ • Tag & metadata filters│  │ • Safe backup snapshots             │  │
│  └─────────────────────────┘  └─────────────────────────────────────┘  │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │
┌───────────────────────────────────▼────────────────────────────────────┐
│                    Parsing & Rendering Pipeline                        │
│  ┌────────────────────────────────┐  ┌──────────────────────────────┐  │
│  │ Markdown & Frontmatter Parser  │  │ Visualization Engine         │  │
│  │ • Unified / Remark AST         │  │ • KaTeX math renderer        │  │
│  │ • Wikilink & Tag tokenization  │  │ • Mermaid diagram generator  │  │
│  │ • Frontmatter YAML extractor   │  │ • Syntax highlighter         │  │
│  └────────────────────────────────┘  └──────────────────────────────┘  │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │
┌───────────────────────────────────▼────────────────────────────────────┐
│                       Hardware & OS Adapters                           │
│  ┌─────────────────────────┐  ┌─────────────────────────────────────┐  │
│  │ IFilesystemAdapter      │  │ IGitAdapter                         │  │
│  │ • Node / Desktop FS     │  │ • CLI Git wrapper                   │  │
│  │ • Browser FS Access API │  │ • Visual diff generation            │  │
│  │ • In-Memory (Test/Mock) │  │ • Branch & commit management        │  │
│  └─────────────────────────┘  └─────────────────────────────────────┘  │
│  ┌─────────────────────────┐  ┌─────────────────────────────────────┐  │
│  │ ITerminalManager        │  │ IAIProvider (Optional)              │  │
│  │ • PTY process manager   │  │ • Ollama / Gemini / OpenAI          │  │
│  │ • Shell input/output    │  │ • User-provided API keys only       │  │
│  └─────────────────────────┘  └─────────────────────────────────────┘  │
└────────────────────────────────────────────────────────────────────────┘
```

---

## 3. Interfaces & Contracts

### 3.1 Filesystem Adapter Interface (`@lne/fs-adapter`)
```typescript
export interface FileStat {
  path: string;
  name: string;
  isDirectory: boolean;
  size: number;
  updatedAt: number;
}

export interface IFilesystemAdapter {
  readFile(filePath: string): Promise<string>;
  writeFile(filePath: string, content: string): Promise<void>;
  exists(filePath: string): Promise<boolean>;
  stat(filePath: string): Promise<FileStat>;
  readDir(dirPath: string): Promise<FileStat[]>;
  mkdir(dirPath: string): Promise<void>;
  rename(oldPath: string, newPath: string): Promise<void>;
  delete(filePath: string): Promise<void>;
}
```

### 3.2 Git Adapter Interface (`@lne/git-adapter`)
```typescript
export interface GitFileStatus {
  path: string;
  status: 'modified' | 'added' | 'deleted' | 'untracked' | 'renamed';
  staged: boolean;
}

export interface GitRepoStatus {
  isRepo: boolean;
  currentBranch: string;
  branches: string[];
  files: GitFileStatus[];
  ahead: number;
  behind: number;
}

export interface IGitAdapter {
  isRepository(dir: string): Promise<boolean>;
  init(dir: string): Promise<void>;
  getStatus(dir: string): Promise<GitRepoStatus>;
  stageFile(dir: string, file: string): Promise<void>;
  unstageFile(dir: string, file: string): Promise<void>;
  commit(dir: string, message: string): Promise<string>;
  getDiff(dir: string, file?: string): Promise<string>;
}
```

---

## 4. Visual Design Language (Swiss Minimalism)

ln(e) adopts a rigorous Swiss minimalist design aesthetic:
- **Tone:** Technical, sober, distraction-free.
- **Typography:** Sans-serif for navigation (`Inter`), Monospace for code, math source, and logs (`JetBrains Mono`).
- **Color Palette:**
  - Dark Theme: Neutral deep charcoal (`#090d16`), card surface (`#0f172a`), borders (`#1e293b`), typography (`#f8fafc`).
  - Light Theme: Pure paper white (`#ffffff`), sidebar (`#f8fafc`), borders (`#e2e8f0`), typography (`#0f172a`).
  - Accent: High-contrast mathematical cobalt blue (`#2563eb`).
- **Layout:** Resizable, collapsible panes with full keyboard shortcuts (`Ctrl+B` toggle left sidebar, `Ctrl+J` toggle bottom panel, `Ctrl+P` command palette / quick open).
