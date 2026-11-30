import React, { useState } from 'react';
import {
  FolderTree,
  Search,
  Tag,
  Share2,
  FileText,
  Folder,
  FolderOpen,
  Plus,
  Trash2,
  Edit2,
  ChevronDown,
  ChevronRight,
  FolderPlus,
  Hash,
  LayoutTemplate,
  AlertCircle,
  X,
  PanelLeftClose,
  PenTool,
  Upload,
  HardDrive,
  Database,
} from 'lucide-react';
import { FileNode } from '@lne/core';
import { SerializableTagNode } from '@lne/parser';
import { useWorkspace } from '../context/WorkspaceContext.js';

interface SidebarProps {
  isOpen?: boolean;
  onClose?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  isOpen = true,
  onClose,
}) => {
  const {
    fileTree,
    activeFilePath,
    activeSidebarTab,
    searchQuery,
    searchResults,
    tagTree,
    brokenLinks,
    openFile,
    createFile,
    createFolder,
    renameFile,
    deleteFile,
    setActiveSidebarTab,
    setSearchQuery,
    setViewMode,
    setIsTemplatesModalOpen,
    setIsSidebarOpen,
    confirmAction,
    vaultKind,
    vaultLabel,
    openLocalFolder,
    importVaultFiles,
    setIsCommandPaletteOpen,
  } = useWorkspace();
  const fileImportRef = React.useRef<HTMLInputElement>(null);

  const [collapsedFolders, setCollapsedFolders] = useState<Set<string>>(new Set());
  const [collapsedTags, setCollapsedTags] = useState<Set<string>>(new Set());
  const [newFileInputPath, setNewFileInputPath] = useState<string | null>(null);
  const [newFolderNameInput, setNewFolderNameInput] = useState<string | null>(null);
  const [fileNameInput, setFileNameInput] = useState('');
  const [renamingPath, setRenamingPath] = useState<string | null>(null);
  const [renameInput, setRenameInput] = useState('');

  const toggleFolder = (path: string) => {
    setCollapsedFolders((prev) => {
      const next = new Set(prev);
      if (next.has(path)) {
        next.delete(path);
      } else {
        next.add(path);
      }
      return next;
    });
  };

  const toggleTag = (fullPath: string) => {
    setCollapsedTags((prev) => {
      const next = new Set(prev);
      if (next.has(fullPath)) {
        next.delete(fullPath);
      } else {
        next.add(fullPath);
      }
      return next;
    });
  };

  const handleCreateFileSubmit = async (parentDir: string) => {
    const trimmed = fileNameInput.trim();
    if (!trimmed) {
      setNewFileInputPath(null);
      return;
    }
    const name =
      trimmed.endsWith('.lnecanvas') || trimmed.endsWith('.md') || trimmed.endsWith('.markdown')
        ? trimmed
        : `${trimmed}.md`;
    await createFile(parentDir, name);
    setFileNameInput('');
    setNewFileInputPath(null);
  };

  const handleCreateFolderSubmit = async (parentDir: string) => {
    if (!fileNameInput.trim()) {
      setNewFolderNameInput(null);
      return;
    }
    await createFolder(parentDir, fileNameInput.trim());
    setFileNameInput('');
    setNewFolderNameInput(null);
  };

  const handleRenameSubmit = async (oldPath: string, isFolder: boolean = false) => {
    const trimmed = renameInput.trim();
    if (!trimmed) {
      setRenamingPath(null);
      return;
    }
    const parent = oldPath.split('/').slice(0, -1).join('/') || '/';
    const oldFilename = oldPath.split('/').filter(Boolean).pop() || '';

    let newName = trimmed;
    if (!isFolder) {
      const isCanvas = oldPath.endsWith('.lnecanvas');
      const isMd = oldPath.endsWith('.md') || oldPath.endsWith('.markdown');

      if (isCanvas) {
        newName = trimmed.endsWith('.lnecanvas') ? trimmed : `${trimmed}.lnecanvas`;
      } else if (isMd) {
        newName = trimmed.endsWith('.md') || trimmed.endsWith('.markdown') ? trimmed : `${trimmed}.md`;
      } else {
        const dotIndex = oldFilename.lastIndexOf('.');
        if (dotIndex > 0) {
          const originalExt = oldFilename.slice(dotIndex);
          newName = trimmed.includes('.') ? trimmed : `${trimmed}${originalExt}`;
        }
      }
    }

    if (newName === oldFilename) {
      setRenamingPath(null);
      setRenameInput('');
      return;
    }

    const newPath = parent === '/' ? `/${newName}` : `${parent}/${newName}`;
    await renameFile(oldPath, newPath);
    setRenamingPath(null);
    setRenameInput('');
  };

  const renderTree = (nodes: FileNode[], depth: number = 0) => {
    return nodes.map((node) => {
      const isFolder = node.isDirectory;
      const isCanvas = !isFolder && node.name.endsWith('.lnecanvas');
      const isCollapsed = collapsedFolders.has(node.path);
      const isActive = activeFilePath === node.path;

      return (
        <div key={node.path} className="flex flex-col select-none">
          {renamingPath === node.path ? (
            <div
              className="flex items-center px-2 py-1 mx-2 my-0.5"
              style={{ paddingLeft: `${depth * 16 + 8}px` }}
            >
              <input
                type="text"
                value={renameInput}
                onChange={(e) => setRenameInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleRenameSubmit(node.path, node.isDirectory);
                  if (e.key === 'Escape') setRenamingPath(null);
                }}
                onBlur={() => handleRenameSubmit(node.path, node.isDirectory)}
                autoFocus
                className="w-full h-7 bg-[var(--ws-surface)] border border-[var(--ws-accent)] rounded-md px-2 text-xs text-[var(--ws-text-primary)] outline-none font-mono"
              />
            </div>
          ) : (
            <div
              onClick={() => {
                if (isFolder) {
                  toggleFolder(node.path);
                } else {
                  openFile(node.path);
                  if (onClose && window.innerWidth < 768) {
                    onClose();
                  }
                }
              }}
              style={{ paddingLeft: `${depth * 16 + 8}px` }}
              className={`group flex items-center justify-between h-8 pr-2 rounded-lg mx-2 text-[13px] cursor-pointer ws-transition ${
                isActive
                  ? 'bg-[var(--ws-surface)] dark:bg-[var(--ws-raised)] text-[var(--ws-text-primary)] font-medium border border-[var(--ws-border)] dark:border-transparent dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] shadow-[0_1px_2px_rgba(0,0,0,0.04)]'
                  : 'text-[var(--ws-text-secondary)] hover:text-[var(--ws-text-primary)] hover:bg-[var(--ws-raised)] border border-transparent font-normal'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                {isFolder ? (
                  <>
                    <span className="w-3.5 h-4 flex items-center justify-center shrink-0 text-[var(--ws-text-muted)]">
                      {isCollapsed ? (
                        <ChevronRight className="w-3.5 h-3.5" strokeWidth={1.5} />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5" strokeWidth={1.5} />
                      )}
                    </span>
                    <span className="w-4 h-4 flex items-center justify-center shrink-0 text-[var(--ws-text-muted)]">
                      {isCollapsed ? (
                        <Folder className="w-4 h-4" strokeWidth={1.5} />
                      ) : (
                        <FolderOpen className="w-4 h-4" strokeWidth={1.5} />
                      )}
                    </span>
                  </>
                ) : (
                  <span
                    className={`w-4 h-4 flex items-center justify-center shrink-0 ${
                      isActive ? 'text-[var(--ws-accent)]' : 'text-[var(--ws-text-muted)]'
                    }`}
                  >
                    {isCanvas ? (
                      <PenTool className="w-4 h-4" strokeWidth={1.5} />
                    ) : (
                      <FileText className="w-4 h-4" strokeWidth={1.5} />
                    )}
                  </span>
                )}
                <span className="truncate">{node.name.replace(/\.(md|markdown|lnecanvas)$/i, '')}</span>
              </div>

              {/* Action buttons on hover (or visible on active row on touchscreens) */}
              <div
                className={`flex items-center gap-0.5 shrink-0 ws-transition ${
                  isActive ? 'opacity-80 md:opacity-0 md:group-hover:opacity-100' : 'opacity-0 group-hover:opacity-100'
                }`}
              >
                {isFolder && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setFileNameInput('');
                      setNewFolderNameInput(null);
                      setNewFileInputPath(node.path);
                      setCollapsedFolders((prev) => {
                        const next = new Set(prev);
                        next.delete(node.path);
                        return next;
                      });
                    }}
                    className="p-1 text-[var(--ws-text-muted)] hover:text-[var(--ws-text-primary)] hover:bg-black/5 dark:hover:bg-white/10 rounded ws-transition"
                    title="New note in folder"
                  >
                    <Plus className="w-3.5 h-3.5" strokeWidth={1.5} />
                  </button>
                )}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setRenamingPath(node.path);
                    setRenameInput(node.isDirectory ? node.name : node.name.replace(/\.(md|markdown|lnecanvas)$/i, ''));
                  }}
                  className="p-1 text-[var(--ws-text-muted)] hover:text-[var(--ws-text-primary)] hover:bg-black/5 dark:hover:bg-white/10 rounded ws-transition"
                  title="Rename"
                >
                  <Edit2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                </button>
                <button
                  onClick={async (e) => {
                    e.stopPropagation();
                    const ok = await confirmAction({
                      title: `Delete ${node.isDirectory ? 'folder' : 'file'}`,
                      message: `Delete "${node.name}"${node.isDirectory ? ' and all files inside it' : ''}?`,
                      confirmLabel: 'Delete',
                      destructive: true,
                    });
                    if (ok) {
                      await deleteFile(node.path);
                    }
                  }}
                  className="p-1 text-[var(--ws-text-muted)] hover:text-[var(--ws-negative)] hover:bg-black/5 dark:hover:bg-white/10 rounded ws-transition"
                  title="Delete"
                >
                  <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                </button>
              </div>
            </div>
          )}

          {newFileInputPath === node.path && (
            <div className="flex items-center px-2 py-1 mx-2" style={{ paddingLeft: `${(depth + 1) * 16 + 8}px` }}>
              <input
                type="text"
                placeholder="Note name"
                value={fileNameInput}
                onChange={(e) => setFileNameInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleCreateFileSubmit(node.path);
                  if (e.key === 'Escape') {
                    setFileNameInput('');
                    setNewFileInputPath(null);
                  }
                }}
                onBlur={() => {
                  if (fileNameInput.trim()) handleCreateFileSubmit(node.path);
                  else setNewFileInputPath(null);
                }}
                autoFocus
                className="w-full h-7 bg-[var(--ws-surface)] border border-[var(--ws-accent)] rounded-md px-2 text-xs text-[var(--ws-text-primary)] outline-none"
              />
            </div>
          )}

          {newFolderNameInput === node.path && (
            <div className="flex items-center px-2 py-1 mx-2" style={{ paddingLeft: `${(depth + 1) * 16 + 8}px` }}>
              <input
                type="text"
                placeholder="Folder name"
                value={fileNameInput}
                onChange={(e) => setFileNameInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleCreateFolderSubmit(node.path);
                  if (e.key === 'Escape') {
                    setFileNameInput('');
                    setNewFolderNameInput(null);
                  }
                }}
                onBlur={() => {
                  if (fileNameInput.trim()) handleCreateFolderSubmit(node.path);
                  else setNewFolderNameInput(null);
                }}
                autoFocus
                className="w-full h-7 bg-[var(--ws-surface)] border border-[var(--ws-accent)] rounded-md px-2 text-xs text-[var(--ws-text-primary)] outline-none"
              />
            </div>
          )}

          {isFolder && !isCollapsed && node.children && (
            <div className="flex flex-col gap-0.5">{renderTree(node.children, depth + 1)}</div>
          )}
        </div>
      );
    });
  };

  const renderTagTree = (nodes: SerializableTagNode[], depth: number = 0) => {
    return nodes.map((node) => {
      const hasChildren = node.children && node.children.length > 0;
      const isCollapsed = collapsedTags.has(node.fullPath);

      return (
        <div key={node.fullPath} className="flex flex-col select-none">
          <div
            onClick={() => {
              setSearchQuery(`tag:${node.fullPath}`);
              setActiveSidebarTab('search');
            }}
            style={{ paddingLeft: `${depth * 16 + 8}px` }}
            className="flex items-center justify-between h-8 pr-2 rounded-lg mx-2 hover:bg-[var(--ws-raised)] cursor-pointer text-[13px] group ws-transition"
          >
            <div className="flex items-center gap-2 text-[var(--ws-text-secondary)] group-hover:text-[var(--ws-text-primary)] truncate">
              {hasChildren ? (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleTag(node.fullPath);
                  }}
                  className="w-4 h-4 flex items-center justify-center text-[var(--ws-text-muted)] hover:text-[var(--ws-text-primary)]"
                >
                  {isCollapsed ? (
                    <ChevronRight className="w-3.5 h-3.5" strokeWidth={1.5} />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5" strokeWidth={1.5} />
                  )}
                </button>
              ) : (
                <span className="w-4 h-4 flex items-center justify-center shrink-0 text-[var(--ws-text-muted)]">
                  <Hash className="w-4 h-4" strokeWidth={1.5} />
                </span>
              )}
              <span className="truncate">{node.segment}</span>
            </div>
            <span className="text-xs font-mono text-[var(--ws-text-muted)] tabular-nums">
              {node.count}
            </span>
          </div>

          {hasChildren && !isCollapsed && (
            <div className="flex flex-col gap-0.5">{renderTagTree(node.children, depth + 1)}</div>
          )}
        </div>
      );
    });
  };

  if (!isOpen) return null;

  const tabClass = (active: boolean) =>
    `h-7 rounded-[6px] text-xs font-medium flex items-center justify-center gap-1.5 ws-transition ${
      active
        ? 'bg-[var(--ws-active-bg)] text-[var(--ws-active-text)]'
        : 'text-[var(--ws-text-secondary)] hover:text-[var(--ws-text-primary)] hover:bg-[var(--ws-raised)]/60'
    }`;

  return (
    <aside className="w-64 h-full border-r border-[var(--ws-border)] bg-[var(--ws-bg-deep)] flex flex-col shrink-0 select-none ws-transition">
      {/* 1. Sidebar Tab Switcher */}
      <div className="p-2.5 border-b border-[var(--ws-border)] flex items-center gap-1.5">
        <div className="flex items-center bg-[var(--ws-surface)] dark:bg-[#20201D] p-1 rounded-[10px] border border-[var(--ws-border)] gap-0.5 flex-1 min-w-0">
          <button
            onClick={() => setActiveSidebarTab('files')}
            className={`flex-1 px-1.5 ${tabClass(activeSidebarTab === 'files')}`}
            title="File explorer"
          >
            <FolderTree className="w-4 h-4 shrink-0" strokeWidth={1.5} />
            <span className="truncate">Files</span>
          </button>

          <button
            onClick={() => setActiveSidebarTab('search')}
            className={`flex-1 px-1.5 ${tabClass(activeSidebarTab === 'search')}`}
            title="Search workspace"
          >
            <Search className="w-4 h-4 shrink-0" strokeWidth={1.5} />
            <span className="truncate">Search</span>
          </button>

          <button
            onClick={() => setActiveSidebarTab('tags')}
            className={`w-7 shrink-0 ${tabClass(activeSidebarTab === 'tags')}`}
            title="Tags"
          >
            <Tag className="w-4 h-4" strokeWidth={1.5} />
          </button>

          <button
            onClick={() => {
              setActiveSidebarTab('graph');
              setViewMode('graph');
            }}
            className={`w-7 shrink-0 ${tabClass(activeSidebarTab === 'graph')}`}
            title="Knowledge graph"
          >
            <Share2 className="w-4 h-4" strokeWidth={1.5} />
          </button>
        </div>

        <button
          onClick={() => {
            if (onClose) onClose();
            else setIsSidebarOpen(false);
          }}
          className="md:hidden w-7 h-7 shrink-0 flex items-center justify-center text-[var(--ws-text-muted)] hover:text-[var(--ws-text-primary)] rounded-lg hover:bg-[var(--ws-raised)] ws-transition"
          title="Collapse explorer (⌥B)"
        >
          <PanelLeftClose className="w-4 h-4" strokeWidth={1.5} />
        </button>
      </div>

      {/* 2. Content Area */}
      <div className="flex-1 overflow-y-auto py-3">
        {/* FILES TAB */}
        {activeSidebarTab === 'files' && (
          <div>
            <div className="flex items-center justify-between px-4 pb-2 text-xs font-medium text-[var(--ws-text-muted)]">
              <span>Explorer</span>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => setIsTemplatesModalOpen(true)}
                  className="p-1 text-[var(--ws-text-muted)] hover:text-[var(--ws-text-primary)] hover:bg-[var(--ws-raised)] rounded ws-transition"
                  title="New note from template"
                >
                  <LayoutTemplate className="w-4 h-4" strokeWidth={1.5} />
                </button>
                <button
                  onClick={() => createFile('/', 'Untitled Canvas.lnecanvas')}
                  className="p-1 text-[var(--ws-text-muted)] hover:text-[var(--ws-text-primary)] hover:bg-[var(--ws-raised)] rounded ws-transition"
                  title="New canvas"
                >
                  <PenTool className="w-4 h-4" strokeWidth={1.5} />
                </button>
                <button
                  onClick={() => {
                    setFileNameInput('');
                    setNewFolderNameInput(null);
                    setNewFileInputPath('/');
                  }}
                  className="p-1 text-[var(--ws-text-muted)] hover:text-[var(--ws-text-primary)] hover:bg-[var(--ws-raised)] rounded ws-transition"
                  title="New blank note"
                >
                  <Plus className="w-4 h-4" strokeWidth={1.5} />
                </button>
                <button
                  onClick={() => {
                    setFileNameInput('');
                    setNewFileInputPath(null);
                    setNewFolderNameInput('/');
                  }}
                  className="p-1 text-[var(--ws-text-muted)] hover:text-[var(--ws-text-primary)] hover:bg-[var(--ws-raised)] rounded ws-transition"
                  title="New folder"
                >
                  <FolderPlus className="w-4 h-4" strokeWidth={1.5} />
                </button>
              </div>
            </div>

            {newFileInputPath === '/' && (
              <div className="px-3 py-1">
                <input
                  type="text"
                  placeholder="Note title"
                  value={fileNameInput}
                  onChange={(e) => setFileNameInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleCreateFileSubmit('/');
                    if (e.key === 'Escape') {
                      setFileNameInput('');
                      setNewFileInputPath(null);
                    }
                  }}
                  onBlur={() => {
                    if (fileNameInput.trim()) handleCreateFileSubmit('/');
                    else setNewFileInputPath(null);
                  }}
                  autoFocus
                  className="w-full h-8 bg-[var(--ws-surface)] border border-[var(--ws-accent)] rounded-lg px-3 text-xs text-[var(--ws-text-primary)] outline-none"
                />
              </div>
            )}

            {newFolderNameInput === '/' && (
              <div className="px-3 py-1">
                <input
                  type="text"
                  placeholder="Folder name"
                  value={fileNameInput}
                  onChange={(e) => setFileNameInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleCreateFolderSubmit('/');
                    if (e.key === 'Escape') {
                      setFileNameInput('');
                      setNewFolderNameInput(null);
                    }
                  }}
                  onBlur={() => {
                    if (fileNameInput.trim()) handleCreateFolderSubmit('/');
                    else setNewFolderNameInput(null);
                  }}
                  autoFocus
                  className="w-full h-8 bg-[var(--ws-surface)] border border-[var(--ws-accent)] rounded-lg px-3 text-xs text-[var(--ws-text-primary)] outline-none"
                />
              </div>
            )}

            <div className="flex flex-col gap-0.5">
              {fileTree.length > 0 ? (
                renderTree(fileTree)
              ) : (
                <div className="p-6 text-center text-xs text-[var(--ws-text-muted)]">
                  <p>No notes in workspace</p>
                  <button
                    onClick={() => createFile('/', 'Welcome.md')}
                    className="mt-3 h-8 px-3 rounded-lg bg-[var(--ws-accent)] text-white dark:bg-[#ededed] dark:text-[#0f0f10] font-medium text-xs"
                  >
                    Create note
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* SEARCH TAB */}
        {activeSidebarTab === 'search' && (
          <div className="px-3 flex flex-col gap-3">
            <div className="relative">
              <input
                type="text"
                placeholder="Search notes"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                autoFocus
                className="w-full h-8 bg-[var(--ws-surface)] border border-[var(--ws-border)] focus:border-[var(--ws-accent)] rounded-lg pl-8 pr-8 text-xs text-[var(--ws-text-primary)] outline-none ws-transition"
              />
              <Search className="w-4 h-4 text-[var(--ws-text-muted)] absolute left-2.5 top-2" strokeWidth={1.5} />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2 top-2 text-[var(--ws-text-muted)] hover:text-[var(--ws-text-primary)]"
                >
                  <X className="w-4 h-4" strokeWidth={1.5} />
                </button>
              )}
            </div>

            {brokenLinks.length > 0 && (
              <div className="p-3 rounded-xl bg-[var(--ws-surface)] border border-[var(--ws-border)] text-xs">
                <div className="flex items-center gap-2 font-medium text-[var(--ws-text-primary)] mb-1">
                  <AlertCircle className="w-4 h-4 text-[var(--ws-accent)]" strokeWidth={1.5} />
                  <span className="tabular-nums">Unresolved links ({brokenLinks.length})</span>
                </div>
                <div className="text-xs text-[var(--ws-text-muted)] truncate font-mono">
                  {brokenLinks.map((b) => b.target).join(', ')}
                </div>
              </div>
            )}

            <div className="text-xs text-[var(--ws-text-muted)] font-mono flex items-center justify-between px-1 tabular-nums">
              <span>{searchQuery ? `${searchResults.length} matches` : 'Type to search'}</span>
              {searchQuery && <span className="text-[var(--ws-accent)]">BM25</span>}
            </div>

            <div className="flex flex-col gap-2">
              {searchResults.map((r, i) => (
                <div
                  key={`${r.path}-${r.line}-${i}`}
                  onClick={() => {
                    openFile(r.path);
                    if (onClose && window.innerWidth < 768) {
                      onClose();
                    }
                  }}
                  className="p-3 rounded-xl bg-[var(--ws-surface)] border border-[var(--ws-border)] hover:border-[var(--ws-border-strong)] cursor-pointer ws-transition group"
                >
                  <div className="flex items-center justify-between text-xs font-medium text-[var(--ws-text-primary)] mb-1.5">
                    <span className="truncate group-hover:text-[var(--ws-accent)] ws-transition">{r.title}</span>
                    <span className="text-[11px] font-mono text-[var(--ws-text-muted)] tabular-nums shrink-0 ml-2">
                      L{r.line}
                    </span>
                  </div>
                  <div className="text-xs text-[var(--ws-text-secondary)] line-clamp-2 font-mono bg-[var(--ws-bg)] p-2 rounded-md border border-[var(--ws-border)]">
                    {r.snippet}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAGS TAB */}
        {activeSidebarTab === 'tags' && (
          <div className="flex flex-col gap-1">
            <div className="px-4 pb-2 text-xs font-medium text-[var(--ws-text-muted)]">
              Taxonomy
            </div>
            {tagTree.length > 0 ? (
              renderTagTree(tagTree)
            ) : (
              <div className="text-[var(--ws-text-muted)] py-6 text-xs text-center">
                No tags in workspace
              </div>
            )}
          </div>
        )}

        {/* GRAPH TAB */}
        {activeSidebarTab === 'graph' && (
          <div className="px-4 py-1 text-xs text-[var(--ws-text-secondary)] space-y-3">
            <p className="leading-relaxed">
              Force-directed graph of note linkages and shared tags.
            </p>
            <button
              onClick={() => {
                setViewMode('graph');
                if (onClose && window.innerWidth < 768) {
                  onClose();
                }
              }}
              className="w-full h-8 bg-[var(--ws-text-primary)] text-[var(--ws-bg-deep)] hover:opacity-90 rounded-lg text-xs font-medium ws-transition"
            >
              Open graph view
            </button>
          </div>
        )}
      </div>

      {/* Vault Footer: Storage mode, Open folder & Import */}
      <div className="px-3 py-2.5 border-t border-[var(--ws-border)] bg-[var(--ws-bg)] flex flex-col gap-2 shrink-0">
        <div className="flex items-center justify-between gap-2 text-[11px] text-[var(--ws-text-muted)] font-mono">
          <div className="flex items-center gap-1.5 min-w-0 truncate">
            {vaultKind === 'disk' ? (
              <HardDrive className="w-3.5 h-3.5 text-[var(--ws-positive)] shrink-0" strokeWidth={1.5} />
            ) : (
              <Database className="w-3.5 h-3.5 text-[var(--ws-accent)] shrink-0" strokeWidth={1.5} />
            )}
            <span className="truncate">{vaultLabel}</span>
          </div>
          <button
            onClick={() => setIsCommandPaletteOpen(true)}
            className="px-1.5 py-0.5 rounded border border-[var(--ws-border)] bg-[var(--ws-surface)] hover:text-[var(--ws-text-primary)] text-[10px] shrink-0 ws-transition"
            title="Command Palette (⌘K)"
          >
            ⌘K
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={() => openLocalFolder()}
            className="flex-1 h-7 px-2 rounded-lg border border-[var(--ws-border)] bg-[var(--ws-surface)] hover:bg-[var(--ws-raised)] hover:border-[var(--ws-border-strong)] text-[11px] font-medium text-[var(--ws-text-primary)] flex items-center justify-center gap-1.5 ws-transition"
            title="Open an Obsidian or Markdown folder from disk"
          >
            <FolderOpen className="w-3.5 h-3.5 text-[var(--ws-text-secondary)]" strokeWidth={1.5} />
            <span>Open folder</span>
          </button>

          <button
            onClick={() => fileImportRef.current?.click()}
            className="flex-1 h-7 px-2 rounded-lg border border-[var(--ws-border)] bg-[var(--ws-surface)] hover:bg-[var(--ws-raised)] hover:border-[var(--ws-border-strong)] text-[11px] font-medium text-[var(--ws-text-primary)] flex items-center justify-center gap-1.5 ws-transition"
            title="Import .md, .lnecanvas, or image files"
          >
            <Upload className="w-3.5 h-3.5 text-[var(--ws-text-secondary)]" strokeWidth={1.5} />
            <span>Import</span>
          </button>

          <input
            ref={fileImportRef}
            type="file"
            multiple
            accept=".md,.markdown,.lnecanvas,.txt,.json,image/*"
            className="hidden"
            onChange={async (e) => {
              if (e.target.files && e.target.files.length > 0) {
                await importVaultFiles(e.target.files);
                e.target.value = '';
              }
            }}
          />
        </div>
      </div>
    </aside>
  );
};
