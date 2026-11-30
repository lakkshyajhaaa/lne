import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Search,
  FileText,
  PenTool,
  Plus,
  FolderOpen,
  Share2,
  Sun,
  Moon,
  Network,
  Columns,
  Eye,
  Edit3,
  Github,
  Archive,
  LayoutTemplate,
  Command,
  X,
} from 'lucide-react';
import { FileNode } from '@lne/core';
import { useWorkspace } from '../context/WorkspaceContext.js';

interface PaletteItem {
  id: string;
  title: string;
  subtitle: string;
  kind: 'file' | 'canvas' | 'command';
  icon: React.ReactNode;
  shortcut?: string;
  action: () => void;
}

function flattenFiles(nodes: FileNode[]): FileNode[] {
  const out: FileNode[] = [];
  for (const n of nodes) {
    if (n.isDirectory) {
      if (n.children) out.push(...flattenFiles(n.children));
    } else if (!n.path.startsWith('/.lne/')) {
      out.push(n);
    }
  }
  return out;
}

export const CommandPalette: React.FC = () => {
  const {
    isCommandPaletteOpen,
    setIsCommandPaletteOpen,
    fileTree,
    openFile,
    createFile,
    setViewMode,
    theme,
    setTheme,
    openLocalFolder,
    setIsShareModalOpen,
    setIsGitHubModalOpen,
    setIsBackupModalOpen,
    setIsTemplatesModalOpen,
  } = useWorkspace();

  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isCommandPaletteOpen) {
      setQuery('');
      setActiveIndex(0);
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [isCommandPaletteOpen]);

  const items = useMemo<PaletteItem[]>(() => {
    const files = flattenFiles(fileTree).map((f): PaletteItem => {
      const isCanvas = f.path.endsWith('.lnecanvas');
      return {
        id: `file:${f.path}`,
        title: f.name.replace(/\.(md|markdown|lnecanvas)$/i, ''),
        subtitle: f.path.slice(1),
        kind: isCanvas ? 'canvas' : 'file',
        icon: isCanvas ? (
          <PenTool className="w-4 h-4 text-[var(--ws-accent)]" strokeWidth={1.5} />
        ) : (
          <FileText className="w-4 h-4 text-[var(--ws-text-secondary)]" strokeWidth={1.5} />
        ),
        action: () => openFile(f.path),
      };
    });

    const commands: PaletteItem[] = [
      {
        id: 'cmd:new-note',
        title: 'New Markdown note',
        subtitle: 'Create a note in workspace root',
        kind: 'command',
        icon: <Plus className="w-4 h-4 text-[var(--ws-text-secondary)]" strokeWidth={1.5} />,
        action: () => createFile('/', 'Untitled Note.md'),
      },
      {
        id: 'cmd:new-canvas',
        title: 'New .lnecanvas diagram',
        subtitle: 'Create a vector diagram canvas',
        kind: 'command',
        icon: <PenTool className="w-4 h-4 text-[var(--ws-accent)]" strokeWidth={1.5} />,
        action: () => createFile('/', 'Untitled Canvas.lnecanvas'),
      },
      {
        id: 'cmd:share',
        title: 'Share & collaborate live',
        subtitle: 'Start a live collaborative session or copy snapshot link',
        kind: 'command',
        icon: <Share2 className="w-4 h-4 text-[var(--ws-accent)]" strokeWidth={1.5} />,
        action: () => setIsShareModalOpen(true),
      },
      {
        id: 'cmd:open-folder',
        title: 'Open local folder vault',
        subtitle: 'Mount an existing Obsidian or Markdown folder from disk',
        kind: 'command',
        icon: <FolderOpen className="w-4 h-4 text-[var(--ws-text-secondary)]" strokeWidth={1.5} />,
        action: () => openLocalFolder(),
      },
      {
        id: 'cmd:theme',
        title: `Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`,
        subtitle: 'Toggle Paper & Ink appearance',
        kind: 'command',
        icon: theme === 'dark' ? (
          <Sun className="w-4 h-4 text-[#FFCA08]" strokeWidth={1.5} />
        ) : (
          <Moon className="w-4 h-4 text-[var(--ws-text-secondary)]" strokeWidth={1.5} />
        ),
        action: () => setTheme(theme === 'dark' ? 'light' : 'dark'),
      },
      {
        id: 'cmd:preview',
        title: 'View: Preview / Canvas',
        subtitle: 'Switch active pane to rendered view',
        kind: 'command',
        shortcut: '⌥1',
        icon: <Eye className="w-4 h-4 text-[var(--ws-text-secondary)]" strokeWidth={1.5} />,
        action: () => setViewMode('preview'),
      },
      {
        id: 'cmd:edit',
        title: 'View: Editor / Source',
        subtitle: 'Switch active pane to CodeMirror editor',
        kind: 'command',
        shortcut: '⌥2',
        icon: <Edit3 className="w-4 h-4 text-[var(--ws-text-secondary)]" strokeWidth={1.5} />,
        action: () => setViewMode('edit'),
      },
      {
        id: 'cmd:split',
        title: 'View: Split view',
        subtitle: 'Side-by-side editor and live preview',
        kind: 'command',
        shortcut: '⌥3',
        icon: <Columns className="w-4 h-4 text-[var(--ws-text-secondary)]" strokeWidth={1.5} />,
        action: () => setViewMode('split'),
      },
      {
        id: 'cmd:graph',
        title: 'View: Knowledge graph',
        subtitle: 'Explore linked notes visually',
        kind: 'command',
        shortcut: '⌥4',
        icon: <Network className="w-4 h-4 text-[var(--ws-text-secondary)]" strokeWidth={1.5} />,
        action: () => setViewMode('graph'),
      },
      {
        id: 'cmd:templates',
        title: 'Insert from template',
        subtitle: 'Create a note from built-in templates',
        kind: 'command',
        icon: <LayoutTemplate className="w-4 h-4 text-[var(--ws-text-secondary)]" strokeWidth={1.5} />,
        action: () => setIsTemplatesModalOpen(true),
      },
      {
        id: 'cmd:backup',
        title: 'Vault backups & import',
        subtitle: 'Import files, restore snapshots, or reset sample vault',
        kind: 'command',
        icon: <Archive className="w-4 h-4 text-[var(--ws-text-secondary)]" strokeWidth={1.5} />,
        action: () => setIsBackupModalOpen(true),
      },
      {
        id: 'cmd:github',
        title: 'GitHub repository sync',
        subtitle: 'Connect, commit, pull, or push to GitHub',
        kind: 'command',
        icon: <Github className="w-4 h-4 text-[var(--ws-text-secondary)]" strokeWidth={1.5} />,
        action: () => setIsGitHubModalOpen(true),
      },
    ];

    const q = query.trim().toLowerCase();
    const all = [...files, ...commands];
    if (!q) return all;

    return all.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q)
    );
  }, [
    fileTree,
    query,
    openFile,
    createFile,
    setIsShareModalOpen,
    openLocalFolder,
    theme,
    setTheme,
    setViewMode,
    setIsTemplatesModalOpen,
    setIsBackupModalOpen,
    setIsGitHubModalOpen,
  ]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  if (!isCommandPaletteOpen) return null;

  const runItem = (item: PaletteItem) => {
    setIsCommandPaletteOpen(false);
    item.action();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 flex items-start justify-center pt-[12vh] p-4"
      onClick={() => setIsCommandPaletteOpen(false)}
    >
      <div
        className="w-full max-w-xl bg-[var(--ws-surface)] border border-[var(--ws-border-strong)] rounded-2xl shadow-[0_20px_60px_rgba(0,0,0,0.22)] dark:shadow-[0_20px_60px_rgba(0,0,0,0.6)] overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2.5 px-4 py-3 border-b border-[var(--ws-border)] bg-[var(--ws-bg-deep)]">
          <Search className="w-4 h-4 text-[var(--ws-text-muted)] shrink-0" strokeWidth={1.5} />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                e.preventDefault();
                setIsCommandPaletteOpen(false);
              } else if (e.key === 'ArrowDown') {
                e.preventDefault();
                setActiveIndex((prev) => (items.length > 0 ? (prev + 1) % items.length : 0));
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setActiveIndex((prev) =>
                  items.length > 0 ? (prev - 1 + items.length) % items.length : 0
                );
              } else if (e.key === 'Enter' && items[activeIndex]) {
                e.preventDefault();
                runItem(items[activeIndex]);
              }
            }}
            placeholder="Jump to note, canvas, or command..."
            className="flex-1 bg-transparent text-sm text-[var(--ws-text-primary)] placeholder:text-[var(--ws-text-muted)] outline-none"
          />
          <button
            onClick={() => setIsCommandPaletteOpen(false)}
            className="w-7 h-7 rounded-lg flex items-center justify-center text-[var(--ws-text-muted)] hover:text-[var(--ws-text-primary)] hover:bg-[var(--ws-raised)] ws-transition"
            title="Close (Esc)"
          >
            <X className="w-4 h-4" strokeWidth={1.5} />
          </button>
        </div>

        <div className="max-h-[55vh] overflow-y-auto p-1.5 flex flex-col gap-0.5">
          {items.length === 0 ? (
            <div className="py-10 text-center text-xs text-[var(--ws-text-muted)]">
              No matching notes or commands.
            </div>
          ) : (
            items.map((item, idx) => (
              <button
                key={item.id}
                onClick={() => runItem(item)}
                onMouseEnter={() => setActiveIndex(idx)}
                className={`w-full px-3 py-2.5 rounded-xl flex items-center justify-between gap-3 text-left ws-transition ${
                  idx === activeIndex
                    ? 'bg-[var(--ws-raised)] text-[var(--ws-text-primary)]'
                    : 'text-[var(--ws-text-secondary)] hover:bg-[var(--ws-bg)]'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-7 h-7 rounded-lg bg-[var(--ws-bg)] border border-[var(--ws-border)] flex items-center justify-center shrink-0">
                    {item.icon}
                  </div>
                  <div className="min-w-0">
                    <div className="text-[13px] font-medium text-[var(--ws-text-primary)] truncate">
                      {item.title}
                    </div>
                    <div className="text-[11px] font-mono text-[var(--ws-text-muted)] truncate">
                      {item.subtitle}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {item.shortcut && (
                    <kbd className="px-1.5 py-0.5 rounded bg-[var(--ws-bg)] border border-[var(--ws-border)] text-[10px] font-mono text-[var(--ws-text-muted)]">
                      {item.shortcut}
                    </kbd>
                  )}
                  <span className="text-[10px] uppercase tracking-wider font-mono text-[var(--ws-text-muted)]">
                    {item.kind}
                  </span>
                </div>
              </button>
            ))
          )}
        </div>

        <div className="px-4 py-2 border-t border-[var(--ws-border)] bg-[var(--ws-bg-deep)] flex items-center justify-between text-[11px] text-[var(--ws-text-muted)] font-mono">
          <span className="flex items-center gap-1">
            <Command className="w-3 h-3" strokeWidth={1.5} />K to toggle
          </span>
          <span>↑↓ navigate · Enter open</span>
        </div>
      </div>
    </div>
  );
};
