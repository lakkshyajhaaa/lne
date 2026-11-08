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
  AlertCircle
} from 'lucide-react';
import { FileNode } from '@lne/core';
import { SerializableTagNode } from '@lne/parser';
import { useWorkspace } from '../context/WorkspaceContext.js';

export const Sidebar: React.FC = () => {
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
            <div className="flex items-center px-2 py-1 bg-slate-800 rounded mx-1" style={{ paddingLeft: `${depth * 14 + 8}px` }}>
              <input
                type="text"
                value={renameInput}
                onChange={(e) => setRenameInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleRenameSubmit(node.path);
                  if (e.key === 'Escape') setRenamingPath(null);
                }}
                autoFocus
                className="w-full bg-slate-900 border border-blue-500 rounded px-1.5 py-0.5 text-xs text-white outline-none"
              />
            </div>
          ) : (
            <div
              onClick={() => {
                if (isFolder) {
                  toggleFolder(node.path);
                } else {
                  openFile(node.path);
                }
              }}
              style={{ paddingLeft: `${depth * 14 + 8}px` }}
              className={`group flex items-center justify-between py-1.5 pr-2 rounded mx-1 text-xs cursor-pointer transition-colors ${
                isActive
                  ? 'bg-blue-600/20 text-blue-300 font-medium'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
              }`}
            >
              <div className="flex items-center gap-1.5 truncate">
                {isFolder ? (
                  <>
                    {isCollapsed ? (
                      <ChevronRight className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                    )}
                    {isCollapsed ? (
                      <Folder className="w-3.5 h-3.5 text-amber-400/80 shrink-0" />
                    ) : (
                      <FolderOpen className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    )}
                  </>
                ) : (
                  <FileText className={`w-3.5 h-3.5 shrink-0 ${isActive ? 'text-blue-400' : 'text-slate-500'}`} />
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
                    className="p-0.5 hover:text-white hover:bg-slate-700/60 rounded"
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
                  className="p-0.5 hover:text-white hover:bg-slate-700/60 rounded"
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
                  className="p-0.5 hover:text-red-400 hover:bg-slate-700/60 rounded"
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
                className="w-full bg-slate-900 border border-blue-500 rounded px-1.5 py-0.5 text-xs text-white outline-none"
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
            className="flex items-center justify-between py-1.5 pr-2 rounded mx-1 hover:bg-slate-800/50 cursor-pointer text-xs group transition-colors"
          >
            <div className="flex items-center gap-1.5 text-slate-300 group-hover:text-blue-400 font-mono truncate">
              {hasChildren ? (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleTag(node.fullPath);
                  }}
                  className="p-0.5 hover:text-white"
                >
                  {isCollapsed ? (
                    <ChevronRight className="w-3 h-3 text-slate-500" />
                  ) : (
                    <ChevronDown className="w-3 h-3 text-slate-500" />
                  )}
                </button>
              ) : (
                <Hash className="w-3 h-3 text-slate-500 group-hover:text-blue-400" />
              )}
              <span className="truncate">{node.segment}</span>
            </div>
            <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-slate-800 text-slate-400">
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

  return (
    <aside className="w-64 border-r border-slate-800 bg-[#090d16] flex flex-col shrink-0 select-none">
      {/* Sidebar Navigation Tabs */}
      <div className="flex items-center border-b border-slate-800 bg-slate-950/60 px-2 py-1.5 gap-1 text-slate-400">
        <button
          onClick={() => setActiveSidebarTab('files')}
          className={`flex items-center gap-1.5 px-2 py-1 rounded text-xs transition-colors ${
            activeSidebarTab === 'files' ? 'bg-slate-800 text-white font-medium' : 'hover:text-slate-200'
          }`}
          title="Explorer"
        >
          <FolderTree className="w-3.5 h-3.5" />
          <span>Files</span>
        </button>

        <button
          onClick={() => setActiveSidebarTab('search')}
          className={`flex items-center gap-1.5 px-2 py-1 rounded text-xs transition-colors ${
            activeSidebarTab === 'search' ? 'bg-slate-800 text-white font-medium' : 'hover:text-slate-200'
          }`}
          title="Search Workspace"
        >
          <Search className="w-3.5 h-3.5" />
          <span>Search</span>
        </button>

        <button
          onClick={() => setActiveSidebarTab('tags')}
          className={`flex items-center gap-1.5 px-2 py-1 rounded text-xs transition-colors ${
            activeSidebarTab === 'tags' ? 'bg-slate-800 text-white font-medium' : 'hover:text-slate-200'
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
            activeSidebarTab === 'graph' ? 'bg-slate-800 text-white font-medium' : 'hover:text-slate-200'
          }`}
          title="Knowledge Graph"
        >
          <Share2 className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Content Area */}
      <div className="flex-1 overflow-y-auto py-2">
        {/* FILES TAB */}
        {activeSidebarTab === 'files' && (
          <div>
            <div className="flex items-center justify-between px-3 pb-2 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
              <span>Workspace Files</span>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => setIsTemplatesModalOpen(true)}
                  className="p-1 hover:text-blue-400 hover:bg-slate-800 rounded"
                  title="New Note from Template"
                >
                  <Sparkles className="w-3.5 h-3.5 text-blue-400" />
                </button>
                <button
                  onClick={() => setNewFileInputPath('/')}
                  className="p-1 hover:text-white hover:bg-slate-800 rounded"
                  title="New Blank Note"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => setNewFolderNameInput('/')}
                  className="p-1 hover:text-white hover:bg-slate-800 rounded"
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
                  className="w-full bg-slate-900 border border-blue-500 rounded px-2 py-1 text-xs text-white outline-none"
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
                  className="w-full bg-slate-900 border border-blue-500 rounded px-2 py-1 text-xs text-white outline-none"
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
                className="w-full bg-slate-900 border border-slate-700 focus:border-blue-500 rounded-md px-2.5 py-1.5 text-xs text-slate-100 outline-none pl-7"
              />
              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2 top-2.5" />
            </div>

            {/* Quick tag filter pills */}
            <div className="flex flex-wrap gap-1">
              {['systems', 'math', 'guide'].map((quickTag) => (
                <button
                  key={quickTag}
                  onClick={() => setSearchQuery(`tag:${quickTag}`)}
                  className="px-2 py-0.5 rounded text-[10px] font-mono bg-slate-800 hover:bg-blue-600 hover:text-white text-slate-400 transition-colors"
                >
                  #{quickTag}
                </button>
              ))}
            </div>

            {/* Broken Links Alert if any exist */}
            {brokenLinks.length > 0 && (
              <div className="p-2 rounded bg-amber-950/20 border border-amber-500/30 text-[11px] text-amber-300">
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
            <div className="text-[11px] text-slate-500">
              {searchQuery ? `${searchResults.length} matches found` : 'Type to search across workspace'}
            </div>

            {/* Results list */}
            <div className="flex flex-col gap-2">
              {searchResults.map((r, i) => (
                <div
                  key={`${r.path}-${r.line}-${i}`}
                  onClick={() => openFile(r.path)}
                  className="p-2 rounded bg-slate-900/60 border border-slate-800/80 hover:border-blue-500/50 cursor-pointer transition-colors"
                >
                  <div className="flex items-center justify-between text-xs font-medium text-blue-400 mb-0.5">
                    <span className="truncate">{r.title}</span>
                    <span className="text-[10px] font-mono text-slate-500">L{r.line}</span>
                  </div>
                  <div className="text-[11px] text-slate-400 line-clamp-2 font-mono bg-slate-950/40 p-1 rounded">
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
            <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-2">
              Hierarchical Taxonomy
            </div>
            {tagTree.length > 0 ? (
              renderTagTree(tagTree)
            ) : (
              <div className="text-slate-500 italic py-2 text-xs">No tags in workspace</div>
            )}
          </div>
        )}

        {/* GRAPH TAB */}
        {activeSidebarTab === 'graph' && (
          <div className="px-3 py-2 text-xs text-slate-400">
            <p className="mb-3">Interactive force-directed knowledge graph is active in the main workspace canvas.</p>
            <button
              onClick={() => setViewMode('graph')}
              className="w-full py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded text-xs font-medium transition-colors"
            >
              Open Full Graph View
            </button>
          </div>
        )}
      </div>
    </aside>
  );
};
