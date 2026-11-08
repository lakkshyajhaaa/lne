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
  Sparkles,
  AlertCircle,
  X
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
  } = useWorkspace();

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
    if (!fileNameInput.trim()) {
      setNewFileInputPath(null);
      return;
    }
    const name = fileNameInput.endsWith('.md') ? fileNameInput : `${fileNameInput}.md`;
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

  const handleRenameSubmit = async (oldPath: string) => {
    if (!renameInput.trim()) {
      setRenamingPath(null);
      return;
    }
    const parent = oldPath.split('/').slice(0, -1).join('/') || '/';
    const newName = renameInput.endsWith('.md') ? renameInput : `${renameInput}.md`;
    const newPath = parent === '/' ? `/${newName}` : `${parent}/${newName}`;
    await renameFile(oldPath, newPath);
    setRenamingPath(null);
    setRenameInput('');
  };

  const renderTree = (nodes: FileNode[], depth: number = 0) => {
    return nodes.map((node) => {
      const isFolder = node.isDirectory;
      const isCollapsed = collapsedFolders.has(node.path);
      const isActive = activeFilePath === node.path;

      return (
        <div key={node.path} className="flex flex-col select-none">
          {renamingPath === node.path ? (
            <div className="flex items-center px-2 py-1 bg-lne-elevated rounded mx-1" style={{ paddingLeft: `${depth * 14 + 8}px` }}>
              <input
                type="text"
                value={renameInput}
                onChange={(e) => setRenameInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleRenameSubmit(node.path);
                  if (e.key === 'Escape') setRenamingPath(null);
                }}
                autoFocus
                className="w-full bg-lne-paper border border-lne-accent rounded px-1.5 py-0.5 text-xs text-lne-text outline-none"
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
              style={{ paddingLeft: `${depth * 14 + 8}px` }}
              className={`group flex items-center justify-between py-1.5 pr-2 rounded mx-1 text-xs cursor-pointer transition-colors ${
                isActive
                  ? 'bg-lne-accent/15 text-lne-accent font-medium border-l-2 border-lne-accent'
                  : 'text-lne-text-secondary hover:text-lne-text hover:bg-lne-elevated/60'
              }`}
            >
              <div className="flex items-center gap-1.5 truncate">
                {isFolder ? (
                  <>
                    {isCollapsed ? (
                      <ChevronRight className="w-3.5 h-3.5 text-lne-text-muted shrink-0" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5 text-lne-text-muted shrink-0" />
                    )}
                    {isCollapsed ? (
                      <Folder className="w-3.5 h-3.5 text-amber-500/80 shrink-0" />
                    ) : (
                      <FolderOpen className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                    )}
                  </>
                ) : (
                  <FileText className={`w-3.5 h-3.5 shrink-0 ${isActive ? 'text-lne-accent' : 'text-lne-text-muted'}`} />
                )}
                <span className="truncate">{node.name.replace(/\.(md|markdown)$/i, '')}</span>
              </div>

              {/* Action buttons on hover */}
              <div className="opacity-0 group-hover:opacity-100 flex items-center gap-1 shrink-0">
                {isFolder && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setNewFileInputPath(node.path);
                      setCollapsedFolders((prev) => {
                        const next = new Set(prev);
                        next.delete(node.path);
                        return next;
                      });
                    }}
                    className="p-0.5 hover:text-lne-text hover:bg-lne-elevated rounded"
                    title="New File in Folder"
                  >
                    <Plus className="w-3 h-3" />
                  </button>
                )}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setRenamingPath(node.path);
                    setRenameInput(node.name);
                  }}
                  className="p-0.5 hover:text-lne-text hover:bg-lne-elevated rounded"
                  title="Rename"
                >
                  <Edit2 className="w-3 h-3" />
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    if (confirm(`Delete ${node.name}?`)) {
                      deleteFile(node.path);
                    }
                  }}
                  className="p-0.5 hover:text-red-500 hover:bg-lne-elevated rounded"
                  title="Delete"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            </div>
          )}

          {/* New file input in folder */}
          {newFileInputPath === node.path && (
            <div className="flex items-center px-2 py-1 mx-1" style={{ paddingLeft: `${(depth + 1) * 14 + 8}px` }}>
              <input
                type="text"
                placeholder="Note name..."
                value={fileNameInput}
                onChange={(e) => setFileNameInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleCreateFileSubmit(node.path);
                  if (e.key === 'Escape') setNewFileInputPath(null);
                }}
                autoFocus
                className="w-full bg-lne-paper border border-lne-accent rounded px-1.5 py-0.5 text-xs text-lne-text outline-none"
              />
            </div>
          )}

          {/* New folder input in folder */}
          {newFolderNameInput === node.path && (
            <div className="flex items-center px-2 py-1 mx-1" style={{ paddingLeft: `${(depth + 1) * 14 + 8}px` }}>
              <input
                type="text"
                placeholder="Folder name..."
                value={fileNameInput}
                onChange={(e) => setFileNameInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleCreateFolderSubmit(node.path);
                  if (e.key === 'Escape') setNewFolderNameInput(null);
                }}
                autoFocus
                className="w-full bg-lne-paper border border-lne-accent rounded px-1.5 py-0.5 text-xs text-lne-text outline-none"
              />
            </div>
          )}

          {/* Recursive children */}
          {isFolder && !isCollapsed && node.children && (
            <div>{renderTree(node.children, depth + 1)}</div>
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
            style={{ paddingLeft: `${depth * 14 + 8}px` }}
            className="flex items-center justify-between py-1.5 pr-2 rounded mx-1 hover:bg-lne-elevated/60 cursor-pointer text-xs group transition-colors"
          >
            <div className="flex items-center gap-1.5 text-lne-text-secondary group-hover:text-lne-accent font-mono truncate">
              {hasChildren ? (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleTag(node.fullPath);
                  }}
                  className="p-0.5 hover:text-lne-text"
                >
                  {isCollapsed ? (
                    <ChevronRight className="w-3 h-3 text-lne-text-muted" />
                  ) : (
                    <ChevronDown className="w-3 h-3 text-lne-text-muted" />
                  )}
                </button>
              ) : (
                <Hash className="w-3 h-3 text-lne-text-muted group-hover:text-lne-accent" />
              )}
              <span className="truncate">{node.segment}</span>
            </div>
            <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-lne-paper border border-lne-border text-lne-text-muted">
              {node.count}
            </span>
          </div>

          {hasChildren && !isCollapsed && (
            <div>{renderTagTree(node.children, depth + 1)}</div>
          )}
        </div>
      );
    });
  };

  if (!isOpen) return null;

  return (
    <aside className="w-64 border-r border-lne-border bg-lne-surface flex flex-col shrink-0 select-none transition-colors duration-200">
      {/* Sidebar Navigation Tabs */}
      <div className="flex items-center border-b border-lne-border bg-lne-paper/60 px-2 py-1.5 gap-1 text-lne-text-secondary">
        <button
          onClick={() => setActiveSidebarTab('files')}
          className={`flex items-center gap-1.5 px-2 py-1 rounded text-xs transition-colors ${
            activeSidebarTab === 'files'
              ? 'bg-lne-surface border border-lne-border text-lne-accent font-medium shadow-sm'
              : 'hover:text-lne-text hover:bg-lne-elevated'
          }`}
          title="Explorer"
        >
          <FolderTree className="w-3.5 h-3.5" />
          <span>Files</span>
        </button>

        <button
          onClick={() => setActiveSidebarTab('search')}
          className={`flex items-center gap-1.5 px-2 py-1 rounded text-xs transition-colors ${
            activeSidebarTab === 'search'
              ? 'bg-lne-surface border border-lne-border text-lne-accent font-medium shadow-sm'
              : 'hover:text-lne-text hover:bg-lne-elevated'
          }`}
          title="Search Workspace"
        >
          <Search className="w-3.5 h-3.5" />
          <span>Search</span>
        </button>

        <button
          onClick={() => setActiveSidebarTab('tags')}
          className={`flex items-center gap-1.5 px-2 py-1 rounded text-xs transition-colors ${
            activeSidebarTab === 'tags'
              ? 'bg-lne-surface border border-lne-border text-lne-accent font-medium shadow-sm'
              : 'hover:text-lne-text hover:bg-lne-elevated'
          }`}
          title="Tags"
        >
          <Tag className="w-3.5 h-3.5" />
          <span>Tags</span>
        </button>

        <button
          onClick={() => {
            setActiveSidebarTab('graph');
            setViewMode('graph');
          }}
          className={`flex items-center gap-1.5 px-2 py-1 rounded text-xs transition-colors ${
            activeSidebarTab === 'graph'
              ? 'bg-lne-surface border border-lne-border text-lne-accent font-medium shadow-sm'
              : 'hover:text-lne-text hover:bg-lne-elevated'
          }`}
          title="Knowledge Graph"
        >
          <Share2 className="w-3.5 h-3.5" />
        </button>

        {onClose && (
          <button
            onClick={onClose}
            className="md:hidden ml-auto p-1 rounded hover:bg-lne-elevated text-lne-text-muted hover:text-lne-text"
            title="Close sidebar"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Content Area */}
      <div className="flex-1 overflow-y-auto py-2">
        {/* FILES TAB */}
        {activeSidebarTab === 'files' && (
          <div>
            <div className="flex items-center justify-between px-3 pb-2 text-[11px] font-semibold text-lne-text-muted uppercase tracking-wider font-mono">
              <span>Files</span>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => setIsTemplatesModalOpen(true)}
                  className="p-1 hover:text-lne-accent hover:bg-lne-elevated rounded"
                  title="New Note from Template"
                >
                  <Sparkles className="w-3.5 h-3.5 text-lne-accent" />
                </button>
                <button
                  onClick={() => setNewFileInputPath('/')}
                  className="p-1 hover:text-lne-text hover:bg-lne-elevated rounded"
                  title="New Blank Note"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => setNewFolderNameInput('/')}
                  className="p-1 hover:text-lne-text hover:bg-lne-elevated rounded"
                  title="New Folder"
                >
                  <FolderPlus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Root new file input */}
            {newFileInputPath === '/' && (
              <div className="px-3 py-1">
                <input
                  type="text"
                  placeholder="New note name..."
                  value={fileNameInput}
                  onChange={(e) => setFileNameInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleCreateFileSubmit('/');
                    if (e.key === 'Escape') setNewFileInputPath(null);
                  }}
                  autoFocus
                  className="w-full bg-lne-paper border border-lne-accent rounded px-2 py-1 text-xs text-lne-text outline-none"
                />
              </div>
            )}

            {/* Root new folder input */}
            {newFolderNameInput === '/' && (
              <div className="px-3 py-1">
                <input
                  type="text"
                  placeholder="New folder name..."
                  value={fileNameInput}
                  onChange={(e) => setFileNameInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleCreateFolderSubmit('/');
                    if (e.key === 'Escape') setNewFolderNameInput(null);
                  }}
                  autoFocus
                  className="w-full bg-lne-paper border border-lne-accent rounded px-2 py-1 text-xs text-lne-text outline-none"
                />
              </div>
            )}

            {renderTree(fileTree)}
          </div>
        )}

        {/* SEARCH TAB */}
        {activeSidebarTab === 'search' && (
          <div className="px-3 flex flex-col gap-3">
            <div className="relative">
              <input
                type="text"
                placeholder="Search notes or tag:systems..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                autoFocus
                className="w-full bg-lne-paper border border-lne-border focus:border-lne-accent rounded-md px-2.5 py-1.5 text-xs text-lne-text outline-none pl-7"
              />
              <Search className="w-3.5 h-3.5 text-lne-text-muted absolute left-2 top-2.5" />
            </div>

            {/* Quick tag filter pills */}
            <div className="flex flex-wrap gap-1">
              {['systems', 'math', 'guide'].map((quickTag) => (
                <button
                  key={quickTag}
                  onClick={() => setSearchQuery(`tag:${quickTag}`)}
                  className="px-2 py-0.5 rounded text-[10px] font-mono bg-lne-paper border border-lne-border hover:border-lne-accent hover:text-lne-accent text-lne-text-muted transition-colors"
                >
                  #{quickTag}
                </button>
              ))}
            </div>

            {/* Broken Links Alert if any exist */}
            {brokenLinks.length > 0 && (
              <div className="p-2 rounded bg-amber-950/20 border border-amber-500/30 text-[11px] text-amber-400">
                <div className="flex items-center gap-1.5 font-semibold mb-1">
                  <AlertCircle className="w-3 h-3 text-amber-400" />
                  <span>{brokenLinks.length} Broken Link(s)</span>
                </div>
                <div className="text-[10px] text-amber-400/80 font-mono">
                  {brokenLinks.map((b) => b.target).join(', ')}
                </div>
              </div>
            )}

            {/* Search match count */}
            <div className="text-[11px] text-lne-text-muted font-mono">
              {searchQuery ? `${searchResults.length} matches found` : 'Type to search across workspace'}
            </div>

            {/* Results list */}
            <div className="flex flex-col gap-2">
              {searchResults.map((r, i) => (
                <div
                  key={`${r.path}-${r.line}-${i}`}
                  onClick={() => openFile(r.path)}
                  className="p-2 rounded bg-lne-paper border border-lne-border hover:border-lne-accent cursor-pointer transition-colors"
                >
                  <div className="flex items-center justify-between text-xs font-medium text-lne-accent mb-0.5">
                    <span className="truncate">{r.title}</span>
                    <span className="text-[10px] font-mono text-lne-text-muted">L{r.line}</span>
                  </div>
                  <div className="text-[11px] text-lne-text-secondary line-clamp-2 font-mono bg-lne-surface p-1 rounded border border-lne-border/60">
                    {r.snippet}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAGS TAB */}
        {activeSidebarTab === 'tags' && (
          <div className="px-3 flex flex-col gap-1">
            <div className="text-[11px] font-semibold text-lne-text-muted uppercase tracking-wider mb-2 font-mono">
              Hierarchical Taxonomy
            </div>
            {tagTree.length > 0 ? (
              renderTagTree(tagTree)
            ) : (
              <div className="text-lne-text-muted italic py-2 text-xs">No tags in workspace</div>
            )}
          </div>
        )}

        {/* GRAPH TAB */}
        {activeSidebarTab === 'graph' && (
          <div className="px-3 py-2 text-xs text-lne-text-secondary font-mono">
            <p className="mb-3">Interactive force-directed knowledge graph is active in the central canvas.</p>
            <button
              onClick={() => setViewMode('graph')}
              className="w-full py-1.5 bg-lne-accent hover:bg-lne-accent-hover text-white rounded text-xs font-medium transition-colors"
            >
              Open Full Graph View
            </button>
          </div>
        )}
      </div>
    </aside>
  );
};
