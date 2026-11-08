import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { FileNode, ParsedDocument, EditorViewMode, ThemeMode, SearchMatch, GraphNode, GraphEdge, BacklinkItem } from '@lne/core';
import { MemoryFilesystemAdapter } from '@lne/fs-adapter';
import { parseDocument, buildTagTree, SerializableTagNode } from '@lne/parser';
import { SearchEngine } from '@lne/search';
import { KnowledgeGraphEngine, BrokenLinkItem, RefactorPreview, applyRefactor } from '@lne/graph';
import { MockGitAdapter, GitRepoStatus, GitCommit, ParsedDiff } from '@lne/git-adapter';
import { exportToHtml } from '@lne/renderer';
import { SAMPLE_WORKSPACE_FILES } from '../sample-notes.js';
import { TerminalSessionManager } from '../terminal/terminal-session.js';
import { ConflictResolver, ConflictInfo, ConflictResolutionChoice } from '../sync/conflict-resolver.js';
import { PluginHost } from '../plugins/plugin-host.js';

interface PendingRefactorState {
  oldPath: string;
  newPath: string;
  preview: RefactorPreview;
}

interface WorkspaceContextType {
  workspaceName: string;
  fsAdapter: MemoryFilesystemAdapter;
  fileTree: FileNode[];
  activeFilePath: string | null;
  activeDoc: ParsedDocument | null;
  activeContent: string;
  openTabs: string[];
  isDirty: boolean;
  viewMode: EditorViewMode;
  theme: ThemeMode;
  searchQuery: string;
  searchResults: SearchMatch[];
  graphData: { nodes: GraphNode[]; edges: GraphEdge[] };
  backlinks: BacklinkItem[];
  brokenLinks: BrokenLinkItem[];
  allTags: { tag: string; count: number }[];
  tagTree: SerializableTagNode[];
  gitStatus: GitRepoStatus | null;
  commitLog: GitCommit[];
  activeDiff: ParsedDiff | null;
  activeConflict: ConflictInfo | null;
  isGitOpen: boolean;
  isTerminalOpen: boolean;
  activeSidebarTab: 'files' | 'search' | 'tags' | 'graph';
  pendingRefactor: PendingRefactorState | null;
  isTemplatesModalOpen: boolean;
  isPluginsModalOpen: boolean;
  isBackupModalOpen: boolean;
  pluginHost: PluginHost;
  terminalManager: TerminalSessionManager;

  // Actions
  openFile: (path: string) => Promise<void>;
  closeTab: (path: string) => void;
  updateContent: (content: string) => void;
  saveCurrentFile: () => Promise<void>;
  createFile: (parentDir: string, name: string, content?: string) => Promise<void>;
  createFolder: (parentDir: string, name: string) => Promise<void>;
  renameFile: (oldPath: string, newPath: string) => Promise<void>;
  deleteFile: (path: string) => Promise<void>;
  setViewMode: (mode: EditorViewMode) => void;
  setTheme: (theme: ThemeMode) => void;
  setSearchQuery: (query: string) => void;
  setActiveSidebarTab: (tab: 'files' | 'search' | 'tags' | 'graph') => void;
  setIsGitOpen: (open: boolean | ((prev: boolean) => boolean)) => void;
  setIsTerminalOpen: (open: boolean | ((prev: boolean) => boolean)) => void;
  setIsTemplatesModalOpen: (open: boolean) => void;
  setIsPluginsModalOpen: (open: boolean) => void;
  setIsBackupModalOpen: (open: boolean) => void;
  exportDocument: (format: 'html' | 'md') => void;
  stageFile: (filePath: string) => Promise<void>;
  unstageFile: (filePath: string) => Promise<void>;
  stageAllFiles: () => Promise<void>;
  unstageAllFiles: () => Promise<void>;
  commitChanges: (message: string) => Promise<void>;
  loadDiff: (filePath: string) => Promise<void>;
  createBranch: (name: string) => Promise<void>;
  checkoutBranch: (name: string) => Promise<void>;
  pushRemote: () => Promise<void>;
  pullRemote: () => Promise<void>;
  refreshGitStatus: () => Promise<void>;
  refreshAllIndexes: () => Promise<void>;
  rebuildFtsIndex: () => Promise<void>;
  resolveActiveConflict: (choice: ConflictResolutionChoice) => Promise<void>;
  confirmPendingRefactor: () => Promise<void>;
  skipPendingRefactor: () => Promise<void>;
  cancelPendingRefactor: () => void;
}

const WorkspaceContext = createContext<WorkspaceContextType | null>(null);

export const WorkspaceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [fs] = useState(() => new MemoryFilesystemAdapter());
  const [git] = useState(() => new MockGitAdapter());
  const [searchEngine] = useState(() => new SearchEngine());
  const [graphEngine] = useState(() => new KnowledgeGraphEngine());
  const [pluginHost] = useState(() => new PluginHost());

  const [workspaceName] = useState('ln(e) workspace');
  const [fileTree, setFileTree] = useState<FileNode[]>([]);
  const [activeFilePath, setActiveFilePath] = useState<string | null>('/Getting Started.md');
  const [activeContent, setActiveContent] = useState<string>('');
  const [openTabs, setOpenTabs] = useState<string[]>(['/Getting Started.md']);
  const [isDirty, setIsDirty] = useState<boolean>(false);
  const [viewMode, setViewMode] = useState<EditorViewMode>('split');
  const [theme, setTheme] = useState<ThemeMode>('dark');
  const [activeSidebarTab, setActiveSidebarTab] = useState<'files' | 'search' | 'tags' | 'graph'>('files');
  const [isGitOpen, setIsGitOpen] = useState(false);
  const [isTerminalOpen, setIsTerminalOpen] = useState(false);
  const [isTemplatesModalOpen, setIsTemplatesModalOpen] = useState(false);
  const [isPluginsModalOpen, setIsPluginsModalOpen] = useState(false);
  const [isBackupModalOpen, setIsBackupModalOpen] = useState(false);
  const [activeConflict, setActiveConflict] = useState<ConflictInfo | null>(null);
  const [pendingRefactor, setPendingRefactor] = useState<PendingRefactorState | null>(null);
  const [gitStatus, setGitStatus] = useState<GitRepoStatus | null>(null);
  const [commitLog, setCommitLog] = useState<GitCommit[]>([]);
  const [activeDiff, setActiveDiff] = useState<ParsedDiff | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [allParsedDocs, setAllParsedDocs] = useState<Map<string, ParsedDocument>>(new Map());

  const openFileCallback = useCallback(async (path: string) => {
    try {
      const content = await fs.readFile(path);
      setActiveFilePath(path);
      setActiveContent(content);
      setIsDirty(false);
      setOpenTabs((prev) => (prev.includes(path) ? prev : [...prev, path]));
    } catch (e) {
      console.error(e);
    }
  }, [fs]);

  const refreshAllIndexes = useCallback(async () => {
    const docs = new Map<string, ParsedDocument>();
    searchEngine.clear();

    async function scan(node: FileNode) {
      if (node.isDirectory && node.children) {
        for (const child of node.children) {
          await scan(child);
        }
      } else if (!node.isDirectory && (node.path.endsWith('.md') || node.path.endsWith('.markdown'))) {
        try {
          const raw = await fs.readFile(node.path);
          const parsed = parseDocument(node.path, raw);
          docs.set(node.path, parsed);
          searchEngine.indexDocument(parsed);
        } catch (e) {
          console.error(e);
        }
      }
    }

    const currentTree = await fs.buildFileTree('/');
    setFileTree(currentTree);
    for (const item of currentTree) {
      await scan(item);
    }

    setAllParsedDocs(docs);
    graphEngine.updateDocuments(Array.from(docs.values()));

    // Persist disposable cache to .lne/index.json
    try {
      const cacheData = searchEngine.exportCache();
      await fs.writeFile('/.lne/index.json', cacheData);
    } catch {
      // ignore
    }
  }, [fs, searchEngine, graphEngine]);

  const rebuildFtsIndex = useCallback(async () => {
    await refreshAllIndexes();
  }, [refreshAllIndexes]);

  const refreshGitStatus = useCallback(async () => {
    const status = await git.getStatus('/');
    setGitStatus(status);
    const logs = await git.getLog('/');
    setCommitLog(logs);
  }, [git]);

  // Terminal Manager instance
  const terminalManager = useMemo(() => {
    return new TerminalSessionManager(
      fs,
      git,
      searchEngine,
      openFileCallback,
      refreshAllIndexes
    );
  }, [fs, git, searchEngine, openFileCallback, refreshAllIndexes]);

  // Initialize workspace files
  useEffect(() => {
    async function init() {
      for (const [path, content] of Object.entries(SAMPLE_WORKSPACE_FILES)) {
        await fs.writeFile(path, content);
      }
      const tree = await fs.buildFileTree('/');
      setFileTree(tree);

      const initialContent = await fs.readFile('/Getting Started.md');
      setActiveContent(initialContent);

      await refreshAllIndexes();
      await refreshGitStatus();

      const defaultDiff = await git.getParsedDiff('/', 'Computer Science/Operating Systems.md');
      setActiveDiff(defaultDiff);
    }
    init();
  }, [fs]);

  // Active parsed document
  const activeDoc = useMemo(() => {
    if (!activeFilePath) return null;
    return parseDocument(activeFilePath, activeContent);
  }, [activeFilePath, activeContent]);

  // Backlinks for active document
  const backlinks = useMemo(() => {
    if (!activeFilePath) return [];
    return graphEngine.getBacklinks(activeFilePath);
  }, [activeFilePath, graphEngine, allParsedDocs]);

  // Broken links across workspace
  const brokenLinks = useMemo(() => {
    return graphEngine.getBrokenLinks();
  }, [graphEngine, allParsedDocs]);

  // Knowledge Graph data
  const graphData = useMemo(() => {
    return graphEngine.buildGraph();
  }, [graphEngine, allParsedDocs]);

  // Search results
  const searchResults = useMemo(() => {
    return searchEngine.search(searchQuery);
  }, [searchEngine, searchQuery, allParsedDocs]);

  // All tags with counts
  const allTags = useMemo(() => {
    const tagCounts = new Map<string, number>();
    for (const doc of allParsedDocs.values()) {
      for (const tag of doc.tags) {
        tagCounts.set(tag, (tagCounts.get(tag) || 0) + 1);
      }
    }
    return Array.from(tagCounts.entries())
      .map(([tag, count]) => ({ tag, count }))
      .sort((a, b) => b.count - a.count);
  }, [allParsedDocs]);

  // Hierarchical Tag Tree
  const tagTree = useMemo(() => {
    const tagCounts = new Map<string, number>();
    for (const doc of allParsedDocs.values()) {
      for (const tag of doc.tags) {
        tagCounts.set(tag, (tagCounts.get(tag) || 0) + 1);
      }
    }
    return buildTagTree(tagCounts);
  }, [allParsedDocs]);

  const openFile = useCallback(async (path: string) => {
    if (isDirty && activeFilePath) {
      await fs.writeFile(activeFilePath, activeContent);
      setIsDirty(false);
    }

    try {
      const content = await fs.readFile(path);
      setActiveFilePath(path);
      setActiveContent(content);
      setIsDirty(false);

      if (!openTabs.includes(path)) {
        setOpenTabs((prev) => [...prev, path]);
      }
    } catch (err) {
      console.error('Failed to open file:', err);
    }
  }, [fs, isDirty, activeFilePath, activeContent, openTabs]);

  const closeTab = useCallback((path: string) => {
    const remaining = openTabs.filter((t) => t !== path);
    setOpenTabs(remaining);
    if (activeFilePath === path) {
      if (remaining.length > 0) {
        openFile(remaining[remaining.length - 1]);
      } else {
        setActiveFilePath(null);
        setActiveContent('');
      }
    }
  }, [openTabs, activeFilePath, openFile]);

  const updateContent = useCallback((newContent: string) => {
    setActiveContent(newContent);
    setIsDirty(true);
  }, []);

  const saveCurrentFile = useCallback(async () => {
    if (!activeFilePath) return;
    await fs.writeFile(activeFilePath, activeContent);
    setIsDirty(false);
    await refreshAllIndexes();
    await refreshGitStatus();
  }, [activeFilePath, activeContent, fs, refreshAllIndexes, refreshGitStatus]);

  const createFile = useCallback(async (parentDir: string, name: string, content?: string) => {
    const fullPath = parentDir === '/' ? `/${name}` : `${parentDir}/${name}`;
    const initialNote = content ?? `---
title: ${name.replace(/\.(md|markdown)$/i, '')}
tags: []
created: ${new Date().toISOString()}
---

# ${name.replace(/\.(md|markdown)$/i, '')}

Start typing your technical notes here...
`;
    await fs.writeFile(fullPath, initialNote);
    await refreshAllIndexes();
    await openFile(fullPath);
  }, [fs, refreshAllIndexes, openFile]);

  const createFolder = useCallback(async (parentDir: string, name: string) => {
    const fullPath = parentDir === '/' ? `/${name}` : `${parentDir}/${name}`;
    await fs.mkdir(fullPath);
    await refreshAllIndexes();
  }, [fs, refreshAllIndexes]);

  const renameFile = useCallback(async (oldPath: string, newPath: string) => {
    const oldTitle = oldPath.split('/').filter(Boolean).pop()?.replace(/\.(md|markdown)$/i, '') || '';
    const newTitle = newPath.split('/').filter(Boolean).pop()?.replace(/\.(md|markdown)$/i, '') || '';

    const preview = graphEngine.previewRenameRefactor(oldTitle, newTitle);
    if (preview.totalOccurrences > 0) {
      setPendingRefactor({
        oldPath,
        newPath,
        preview,
      });
      return;
    }

    await fs.rename(oldPath, newPath);
    if (activeFilePath === oldPath) {
      setActiveFilePath(newPath);
    }
    setOpenTabs((prev) => prev.map((t) => (t === oldPath ? newPath : t)));
    await refreshAllIndexes();
  }, [fs, activeFilePath, graphEngine, refreshAllIndexes]);

  const confirmPendingRefactor = useCallback(async () => {
    if (!pendingRefactor) return;
    const { oldPath, newPath, preview } = pendingRefactor;

    await applyRefactor(preview, fs);
    await fs.rename(oldPath, newPath);
    if (activeFilePath === oldPath) {
      setActiveFilePath(newPath);
    }
    setOpenTabs((prev) => prev.map((t) => (t === oldPath ? newPath : t)));
    setPendingRefactor(null);
    await refreshAllIndexes();
  }, [pendingRefactor, fs, activeFilePath, refreshAllIndexes]);

  const skipPendingRefactor = useCallback(async () => {
    if (!pendingRefactor) return;
    const { oldPath, newPath } = pendingRefactor;
    await fs.rename(oldPath, newPath);
    if (activeFilePath === oldPath) {
      setActiveFilePath(newPath);
    }
    setOpenTabs((prev) => prev.map((t) => (t === oldPath ? newPath : t)));
    setPendingRefactor(null);
    await refreshAllIndexes();
  }, [pendingRefactor, fs, activeFilePath, refreshAllIndexes]);

  const cancelPendingRefactor = useCallback(() => {
    setPendingRefactor(null);
  }, []);

  const resolveActiveConflict = useCallback(async (choice: ConflictResolutionChoice) => {
    if (!activeConflict) return;
    const result = await ConflictResolver.resolveConflict(activeConflict, choice, fs);
    setActiveContent(result.resolvedContent);
    setIsDirty(false);
    setActiveConflict(null);
    await refreshAllIndexes();
  }, [activeConflict, fs, refreshAllIndexes]);

  const deleteFile = useCallback(async (path: string) => {
    await fs.delete(path);
    closeTab(path);
    await refreshAllIndexes();
  }, [fs, closeTab, refreshAllIndexes]);

  const exportDocument = useCallback((format: 'html' | 'md') => {
    if (!activeDoc) return;

    if (format === 'html') {
      const html = exportToHtml(activeDoc.title, activeDoc.rawContent);
      const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${activeDoc.title}.html`;
      a.click();
      URL.revokeObjectURL(url);
    } else {
      const blob = new Blob([activeContent], { type: 'text/markdown;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${activeDoc.title}.md`;
      a.click();
      URL.revokeObjectURL(url);
    }
  }, [activeDoc, activeContent]);

  const stageFile = useCallback(async (filePath: string) => {
    await git.stageFile('/', filePath);
    await refreshGitStatus();
  }, [git, refreshGitStatus]);

  const unstageFile = useCallback(async (filePath: string) => {
    await git.unstageFile('/', filePath);
    await refreshGitStatus();
  }, [git, refreshGitStatus]);

  const stageAllFiles = useCallback(async () => {
    await git.stageAll('/');
    await refreshGitStatus();
  }, [git, refreshGitStatus]);

  const unstageAllFiles = useCallback(async () => {
    await git.unstageAll('/');
    await refreshGitStatus();
  }, [git, refreshGitStatus]);

  const commitChanges = useCallback(async (message: string) => {
    await git.commit('/', message);
    await refreshGitStatus();
  }, [git, refreshGitStatus]);

  const loadDiff = useCallback(async (filePath: string) => {
    const parsed = await git.getParsedDiff('/', filePath);
    setActiveDiff(parsed);
  }, [git]);

  const createBranch = useCallback(async (name: string) => {
    await git.createBranch('/', name);
    await git.checkoutBranch('/', name);
    await refreshGitStatus();
  }, [git, refreshGitStatus]);

  const checkoutBranch = useCallback(async (name: string) => {
    await git.checkoutBranch('/', name);
    await refreshGitStatus();
  }, [git, refreshGitStatus]);

  const pushRemote = useCallback(async () => {
    await git.push('/');
    await refreshGitStatus();
  }, [git, refreshGitStatus]);

  const pullRemote = useCallback(async () => {
    await git.pull('/');
    await refreshGitStatus();
  }, [git, refreshGitStatus]);

  return (
    <WorkspaceContext.Provider
      value={{
        workspaceName,
        fsAdapter: fs,
        fileTree,
        activeFilePath,
        activeDoc,
        activeContent,
        openTabs,
        isDirty,
        viewMode,
        theme,
        searchQuery,
        searchResults,
        graphData,
        backlinks,
        brokenLinks,
        allTags,
        tagTree,
        gitStatus,
        commitLog,
        activeDiff,
        activeConflict,
        isGitOpen,
        isTerminalOpen,
        activeSidebarTab,
        pendingRefactor,
        isTemplatesModalOpen,
        isPluginsModalOpen,
        isBackupModalOpen,
        pluginHost,
        terminalManager,
        openFile,
        closeTab,
        updateContent,
        saveCurrentFile,
        createFile,
        createFolder,
        renameFile,
        deleteFile,
        setViewMode,
        setTheme,
        setSearchQuery,
        setActiveSidebarTab,
        setIsGitOpen,
        setIsTerminalOpen,
        setIsTemplatesModalOpen,
        setIsPluginsModalOpen,
        setIsBackupModalOpen,
        exportDocument,
        stageFile,
        unstageFile,
        stageAllFiles,
        unstageAllFiles,
        commitChanges,
        loadDiff,
        createBranch,
        checkoutBranch,
        pushRemote,
        pullRemote,
        refreshGitStatus,
        refreshAllIndexes,
        rebuildFtsIndex,
        resolveActiveConflict,
        confirmPendingRefactor,
        skipPendingRefactor,
        cancelPendingRefactor,
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
};

export const useWorkspace = () => {
  const context = useContext(WorkspaceContext);
  if (!context) {
    throw new Error('useWorkspace must be used within a WorkspaceProvider');
  }
  return context;
};
