# ADR 0002: Adapter Pattern for Filesystem, Git, and Terminal Subsystems

## Status
Accepted

## Context
ln(e) is designed to run as a cross-platform desktop application (via Tauri or Node backend) while remaining testable in headless CI environments and capable of running in pure web browsers with the File System Access API. Tightly coupling UI components to direct OS filesystem calls or Node APIs would break cross-platform portability and make automated testing fragile.

## Decision
All interactions with the operating system are abstracted behind strict TypeScript interfaces:
1. `IFilesystemAdapter`: Provides file reading, writing, deletion, directory tree traversal, and change notifications.
   - Implementations: `NodeFilesystemAdapter`, `BrowserFileSystemAdapter`, `MemoryFilesystemAdapter`.
2. `IGitAdapter`: Provides Git repository status, diffing, staging, committing, and branching.
   - Implementations: `CliGitAdapter` (spawns native `git` binary), `MockGitAdapter` (for test suites).
3. `ITerminalManager`: Provides PTY process allocation and byte streaming.

## Consequences
- 100% of the UI, Document Engine, Knowledge Graph, and Search can be tested using the in-memory adapter without touching the real disk.
- Clean separation between frontend presentation and backend operating system logic.
- Effortless migration across packaging runtimes (Tauri, Electron, or Web).
