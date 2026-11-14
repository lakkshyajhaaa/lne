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
  PenTool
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
    const trimmed = fileNameInput.trim();
    if (!trimmed) {
      setNewFileInputPath(null);
      return;
    }
    const name = trimmed.endsWith('.lnecanvas') || trimmed.endsWith('.md') || trimmed.endsWith('.markdown')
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
        newName = (trimmed.endsWith('.md') || trimmed.endsWith('.markdown')) ? trimmed : `${trimmed}.md`;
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
            <div className="flex items-center px-2 py-1 bg-[#F5ECCC] dark:bg-[#2A2A26] rounded-xl mx-2 my-0.5" style={{ paddingLeft: `${depth * 14 + 10}px` }}>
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
                className="w-full bg-white dark:bg-[#1E1E1C] border border-[#FF5B18] rounded-lg px-2.5 py-1 text-xs text-[#171717] dark:text-white outline-none font-mono"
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
              style={{ paddingLeft: `${depth * 14 + 10}px` }}
              className={`group flex items-center justify-between py-1.5 pr-2 rounded-xl mx-1.5 my-0.5 text-xs cursor-pointer transition-all duration-150 ${
                isActive
                  ? 'bg-[#FFFFFF] dark:bg-[#22221F] text-[#171717] dark:text-[#FFCA08] font-bold shadow-xs border-l-2 border-[#FFCA08]'
                  : 'text-[#171717]/70 dark:text-[#F7F5F0]/70 hover:text-[#171717] dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/5 font-medium'
              }`}
            >
              <div className="flex items-center gap-2 truncate">
                {isFolder ? (
                  <>
                    {isCollapsed ? (
                      <ChevronRight className="w-3.5 h-3.5 opacity-40 shrink-0" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5 opacity-40 shrink-0" />
                    )}
                    {isCollapsed ? (
                      <Folder className="w-3.5 h-3.5 text-[#FFCA08] shrink-0" />
                    ) : (
                      <FolderOpen className="w-3.5 h-3.5 text-[#FFCA08] shrink-0" />
                    )}
                  </>
                ) : isCanvas ? (
                  <PenTool className={`w-3.5 h-3.5 shrink-0 ${isActive ? 'text-[#FF5B18]' : 'text-[#FFCA08]'}`} />
                ) : (
                  <FileText className={`w-3.5 h-3.5 shrink-0 ${isActive ? 'text-[#FF5B18]' : 'opacity-40'}`} />
                )}
                <span className="truncate">{node.name.replace(/\.(md|markdown|lnecanvas)$/i, '')}</span>
              </div>

              {/* Action buttons on hover */}
              <div className="opacity-0 group-hover:opacity-100 flex items-center gap-0.5 shrink-0 transition-opacity">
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
                    className="p-1 hover:text-[#171717] dark:hover:text-white hover:bg-black/10 dark:hover:bg-white/10 rounded-md transition-colors"
                    title="New Note in Folder"
                  >
                    <Plus className="w-3 h-3 opacity-70" />
                  </button>
                )}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setRenamingPath(node.path);
                    setRenameInput(node.isDirectory ? node.name : node.name.replace(/\.(md|markdown|lnecanvas)$/i, ''));
                  }}
                  className="p-1 hover:text-[#171717] dark:hover:text-white hover:bg-black/10 dark:hover:bg-white/10 rounded-md transition-colors"
                  title="Rename"
                >
                  <Edit2 className="w-3 h-3 opacity-70" />
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    if (confirm(`Delete ${node.name}?`)) {
                      deleteFile(node.path);
                    }
                  }}
                  className="p-1 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-md transition-colors"
                  title="Delete"
                >
                  <Trash2 className="w-3 h-3 opacity-70 hover:opacity-100 text-rose-500" />
                </button>
              </div>
            </div>
          )}

          {/* New file input in folder */}
          {newFileInputPath === node.path && (
            <div className="flex items-center px-2 py-1 mx-2 my-0.5" style={{ paddingLeft: `${(depth + 1) * 14 + 10}px` }}>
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
                className="w-full bg-white dark:bg-[#1E1E1C] border border-[#FF5B18] rounded-xl px-2.5 py-1 text-xs text-[#171717] dark:text-white outline-none font-sans shadow-sm"
              />
            </div>
          )}

          {/* New folder input in folder */}
          {newFolderNameInput === node.path && (
            <div className="flex items-center px-2 py-1 mx-2 my-0.5" style={{ paddingLeft: `${(depth + 1) * 14 + 10}px` }}>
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
                className="w-full bg-white dark:bg-[#1E1E1C] border border-[#FF5B18] rounded-xl px-2.5 py-1 text-xs text-[#171717] dark:text-white outline-none font-sans shadow-sm"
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
            style={{ paddingLeft: `${depth * 14 + 10}px` }}
            className="flex items-center justify-between py-1.5 pr-2.5 rounded-xl mx-1.5 my-0.5 hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer text-xs group transition-colors"
          >
            <div className="flex items-center gap-1.5 text-[#171717]/70 dark:text-[#F7F5F0]/70 group-hover:text-[#FF5B18] truncate">
              {hasChildren ? (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleTag(node.fullPath);
                  }}
                  className="p-0.5 hover:text-[#171717] dark:hover:text-white"
                >
                  {isCollapsed ? (
                    <ChevronRight className="w-3 h-3 opacity-50" />
                  ) : (
                    <ChevronDown className="w-3 h-3 opacity-50" />
                  )}
                </button>
              ) : (
                <Hash className="w-3.5 h-3.5 text-[#B6DD91]" />
              )}
              <span className="truncate font-sans font-medium">{node.segment}</span>
            </div>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-[#B8DDE0]/40 dark:bg-white/10 text-[#171717]/70 dark:text-white/70 font-semibold">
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
    <aside className="w-64 border-r border-[#171717]/10 dark:border-white/10 bg-[#F7F5F0]/60 dark:bg-[#1A1A18]/90 flex flex-col shrink-0 select-none transition-colors duration-200">
      {/* 1. Sidebar Navigation Header & Tabs */}
      <div className="p-2.5 border-b border-[#171717]/10 dark:border-white/10 flex items-center gap-1.5">
        <div className="flex items-center bg-[#FFFFFF] dark:bg-[#252522] p-1 rounded-full border border-[#171717]/10 dark:border-white/10 gap-1 shadow-xs flex-1">
          <button
            onClick={() => setActiveSidebarTab('files')}
            className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-full text-xs transition-all ${
              activeSidebarTab === 'files'
                ? 'bg-[#171717] text-white dark:bg-[#FFCA08] dark:text-[#171717] font-bold shadow-sm'
                : 'text-[#171717]/60 dark:text-[#F7F5F0]/60 hover:text-[#171717] dark:hover:text-white font-medium'
            }`}
            title="File Explorer"
          >
            <FolderTree className="w-3.5 h-3.5" />
            <span className="font-sans">Files</span>
          </button>

          <button
            onClick={() => setActiveSidebarTab('search')}
            className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-full text-xs transition-all ${
              activeSidebarTab === 'search'
                ? 'bg-[#171717] text-white dark:bg-[#FFCA08] dark:text-[#171717] font-bold shadow-sm'
                : 'text-[#171717]/60 dark:text-[#F7F5F0]/60 hover:text-[#171717] dark:hover:text-white font-medium'
            }`}
            title="Search Workspace"
          >
            <Search className="w-3.5 h-3.5" />
            <span className="font-sans">Search</span>
          </button>

          <button
            onClick={() => setActiveSidebarTab('tags')}
            className={`p-1.5 rounded-full text-xs transition-all ${
              activeSidebarTab === 'tags'
                ? 'bg-[#171717] text-white dark:bg-[#FFCA08] dark:text-[#171717] font-bold shadow-sm'
                : 'text-[#171717]/60 dark:text-[#F7F5F0]/60 hover:text-[#171717] dark:hover:text-white font-medium'
            }`}
            title="Taxonomy & Tags"
          >
            <Tag className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={() => {
              setActiveSidebarTab('graph');
              setViewMode('graph');
            }}
            className={`p-1.5 rounded-full text-xs transition-all ${
              activeSidebarTab === 'graph'
                ? 'bg-[#171717] text-white dark:bg-[#FFCA08] dark:text-[#171717] font-bold shadow-sm'
                : 'text-[#171717]/60 dark:text-[#F7F5F0]/60 hover:text-[#171717] dark:hover:text-white'
            }`}
            title="Knowledge Graph Canvas"
          >
            <Share2 className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Collapse Sidebar Button (Desktop & Mobile) */}
        <button
          onClick={() => {
            if (onClose) onClose();
            else setIsSidebarOpen(false);
          }}
          className="p-1.5 hover:bg-black/5 dark:hover:bg-white/5 text-[#171717]/50 dark:text-white/40 hover:text-[#171717] dark:hover:text-white rounded-full transition-colors"
          title="Collapse Explorer Panel (⌥B)"
        >
          <PanelLeftClose className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* 2. Content Area */}
      <div className="flex-1 overflow-y-auto py-2.5">
        {/* FILES TAB */}
        {activeSidebarTab === 'files' && (
          <div>
            {/* Section Header with contextual action controls */}
            <div className="flex items-center justify-between px-3.5 pb-2 text-[11px] font-bold text-[#171717]/50 dark:text-white/40 tracking-wider">
              <span>EXPLORER</span>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => setIsTemplatesModalOpen(true)}
                  className="p-1 hover:text-[#FF5B18] hover:bg-black/5 dark:hover:bg-white/5 rounded-md transition-colors"
                  title="New note from template"
                >
                  <LayoutTemplate className="w-3.5 h-3.5 text-[#FF5B18]" />
                </button>
                <button
                  onClick={() => createFile('/', 'Untitled Canvas.lnecanvas')}
                  className="p-1 hover:text-[#FF5B18] hover:bg-black/5 dark:hover:bg-white/5 rounded-md transition-colors"
                  title="New visual canvas"
                >
                  <PenTool className="w-3.5 h-3.5 text-[#FFCA08]" />
                </button>
                <button
                  onClick={() => setNewFileInputPath('/')}
                  className="p-1 hover:text-[#171717] dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/5 rounded-md transition-colors"
                  title="New blank note"
                >
                  <Plus className="w-3.5 h-3.5 opacity-70" />
                </button>
                <button
                  onClick={() => setNewFolderNameInput('/')}
                  className="p-1 hover:text-[#171717] dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/5 rounded-md transition-colors"
                  title="New folder"
                >
                  <FolderPlus className="w-3.5 h-3.5 opacity-70" />
                </button>
              </div>
            </div>

            {/* Root new file input */}
            {newFileInputPath === '/' && (
              <div className="px-3.5 py-1">
                <input
                  type="text"
                  placeholder="Note title..."
                  value={fileNameInput}
                  onChange={(e) => setFileNameInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleCreateFileSubmit('/');
                    if (e.key === 'Escape') setNewFileInputPath(null);
                  }}
                  autoFocus
                  className="w-full bg-white dark:bg-[#20201D] border border-[#FF5B18] rounded-xl px-2.5 py-1.5 text-xs text-[#171717] dark:text-white outline-none font-sans shadow-sm"
                />
              </div>
            )}

            {/* Root new folder input */}
            {newFolderNameInput === '/' && (
              <div className="px-3.5 py-1">
                <input
                  type="text"
                  placeholder="Folder name..."
                  value={fileNameInput}
                  onChange={(e) => setFileNameInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleCreateFolderSubmit('/');
                    if (e.key === 'Escape') setNewFolderNameInput(null);
                  }}
                  autoFocus
                  className="w-full bg-white dark:bg-[#20201D] border border-[#FF5B18] rounded-xl px-2.5 py-1.5 text-xs text-[#171717] dark:text-white outline-none font-sans shadow-sm"
                />
              </div>
            )}

            {/* File Tree */}
            <div className="flex flex-col">
              {fileTree.length > 0 ? (
                renderTree(fileTree)
              ) : (
                <div className="p-6 text-center text-xs text-[#171717]/50 dark:text-white/50">
                  <p>No notes in workspace.</p>
                  <button
                    onClick={() => createFile('/', 'Welcome.md')}
                    className="mt-3 px-3 py-1.5 rounded-full bg-[#171717] dark:bg-[#FFCA08] text-white dark:text-[#171717] font-semibold text-xs"
                  >
                    Create first note
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* SEARCH TAB */}
        {activeSidebarTab === 'search' && (
          <div className="px-3.5 flex flex-col gap-3">
            <div className="relative">
              <input
                type="text"
                placeholder="Search notes (e.g. tag:cs)..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                autoFocus
                className="w-full bg-white dark:bg-[#20201D] border border-[#171717]/15 dark:border-white/15 focus:border-[#FF5B18] rounded-xl pl-8 pr-3 py-1.5 text-xs text-[#171717] dark:text-white outline-none font-sans shadow-xs transition-colors"
              />
              <Search className="w-3.5 h-3.5 opacity-40 absolute left-2.5 top-2.5" />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-2.5 text-[#171717]/40 dark:text-white/40 hover:text-[#171717]"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>

            {brokenLinks.length > 0 && (
              <div className="p-3 rounded-2xl bg-[#FFCA08]/15 border border-[#FFCA08]/40 text-xs">
                <div className="flex items-center gap-1.5 font-bold text-[#171717] dark:text-[#FFCA08] mb-1">
                  <AlertCircle className="w-3.5 h-3.5 text-[#FF5B18]" />
                  <span>Unresolved Links ({brokenLinks.length})</span>
                </div>
                <div className="text-[11px] text-[#171717]/70 dark:text-white/70 truncate font-mono">
                  {brokenLinks.map((b) => b.target).join(', ')}
                </div>
              </div>
            )}

            {/* Search Match Count */}
            <div className="text-[11px] text-[#171717]/50 dark:text-white/40 font-mono flex items-center justify-between">
              <span>{searchQuery ? `${searchResults.length} matches found` : 'Type to search workspace'}</span>
              {searchQuery && <span className="text-[#FF5B18] font-bold">BM25</span>}
            </div>

            {/* Results List */}
            <div className="flex flex-col gap-2">
              {searchResults.map((r, i) => (
                <div
                  key={`${r.path}-${r.line}-${i}`}
                  onClick={() => openFile(r.path)}
                  className="p-3 rounded-2xl bg-white dark:bg-[#20201D] border border-[#171717]/10 dark:border-white/10 hover:border-[#171717] dark:hover:border-white cursor-pointer transition-colors group shadow-xs"
                >
                  <div className="flex items-center justify-between text-xs font-bold text-[#FF5B18] mb-1">
                    <span className="truncate group-hover:underline">{r.title}</span>
                    <span className="text-[10px] font-mono text-[#171717]/40 dark:text-white/40 font-normal">Line {r.line}</span>
                  </div>
                  <div className="text-[11px] text-[#171717]/70 dark:text-white/70 line-clamp-2 font-mono bg-[#F7F5F0] dark:bg-[#171717] p-1.5 rounded-lg border border-[#171717]/5 dark:border-white/5">
                    {r.snippet}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAGS TAB */}
        {activeSidebarTab === 'tags' && (
          <div className="px-3.5 flex flex-col gap-1.5">
            <div className="text-[11px] font-bold text-[#171717]/50 dark:text-white/40 tracking-wider mb-1">
              TAXONOMY
            </div>
            {tagTree.length > 0 ? (
              renderTagTree(tagTree)
            ) : (
              <div className="text-[#171717]/40 dark:text-white/40 italic py-4 text-xs text-center">
                No tags defined in workspace
              </div>
            )}
          </div>
        )}

        {/* GRAPH TAB */}
        {activeSidebarTab === 'graph' && (
          <div className="px-3.5 py-2 text-xs text-[#171717]/70 dark:text-white/70 space-y-3">
            <p className="leading-relaxed">
              Interactive force-directed knowledge graph displays bidirectional linkages and clusters.
            </p>
            <button
              onClick={() => setViewMode('graph')}
              className="w-full py-2.5 bg-[#171717] dark:bg-[#FFCA08] hover:bg-[#FF5B18] text-white dark:text-[#171717] rounded-full text-xs font-bold transition-all shadow-sm"
            >
              Open Full Graph Canvas
            </button>
          </div>
        )}
      </div>
    </aside>
  );
};
