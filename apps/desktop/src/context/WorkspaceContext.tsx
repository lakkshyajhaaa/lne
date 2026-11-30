import React, { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { FileNode, ParsedDocument, EditorViewMode, ThemeMode, SearchMatch, GraphNode, GraphEdge, BacklinkItem } from '@lne/core';
import {
  VaultFilesystemAdapter,
  VaultStorageKind,
  NativeFsDirectoryHandle,
  supportsDirectoryPicker,
} from '@lne/fs-adapter';
import { parseDocument, buildTagTree, SerializableTagNode } from '@lne/parser';
import { SearchEngine } from '@lne/search';
import { KnowledgeGraphEngine, BrokenLinkItem, RefactorPreview, applyRefactor } from '@lne/graph';
import {
  IGitAdapter,
  MockGitAdapter,
  GitHubClient,
  GitHubGitAdapter,
  GitHubUser,
  GitHubRepo,
  GitHubRepoTarget,
  GitRepoStatus,
  GitCommit,
  GitCommitDetail,
  GitRollbackMode,
  GitPullRequest,
  GitTag,
  ParsedDiff,
} from '@lne/git-adapter';
import {
  getGitHubOAuthConfig,
  loadStoredGitHubSession,
  saveStoredGitHubAuth,
  saveStoredGitHubRepo,
  clearStoredGitHubSession,
  createOAuthStateToken,
  verifyAndConsumeOAuthState,
} from '../sync/github-session.js';
import { exportToHtml, exportNoteToImageDataUrl } from '@lne/renderer';
import {
  createEmptyCanvasDocument,
  serializeCanvasDocument,
  deserializeCanvasDocument,
  exportToSvg,
  exportToPngDataUrl,
  exportToJpgDataUrl,
  exportToWebpDataUrl,
  createPdfFromJpeg,
  downloadPdf,
  CanvasDocument,
  CanvasApp,
} from '@lne/canvas';
import { SAMPLE_WORKSPACE_FILES } from '../sample-notes.js';
import { TerminalSessionManager } from '../terminal/terminal-session.js';
import { ConflictResolver, ConflictInfo, ConflictResolutionChoice } from '../sync/conflict-resolver.js';
import { PluginHost } from '../plugins/plugin-host.js';
import {
  CollabActivityItem,
  CollabPeerState,
  CollabSessionManager,
  decodeSnapshotLinkPayload,
  encodeSnapshotLinkPayload,
} from '../sync/collab-manager.js';

function getWorkspaceUrlParams(): URLSearchParams {
  if (typeof window === 'undefined') return new URLSearchParams();
  const hash = window.location.hash || '';
  const qIndex = hash.indexOf('?');
  if (qIndex >= 0) {
    return new URLSearchParams(hash.slice(qIndex + 1));
  }
  return new URLSearchParams(window.location.search);
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(reader.error || new Error('Failed to read image'));
    reader.readAsDataURL(file);
  });
}

interface PendingRefactorState {
  oldPath: string;
  newPath: string;
  preview: RefactorPreview;
}

export type BottomPanelTab = 'terminal' | 'git' | 'history' | 'prs' | 'diagnostics';

export interface WorkspaceToast {
  id: string;
  type: 'info' | 'success' | 'error';
  message: string;
}

export interface ConfirmDialogOptions {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
}

interface WorkspaceContextType {
  workspaceName: string;
  fsAdapter: VaultFilesystemAdapter;
  vaultKind: VaultStorageKind;
  vaultLabel: string;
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
  activeCommitDetail: GitCommitDetail | null;
  pullRequests: GitPullRequest[];
  tags: GitTag[];
  activeDiff: ParsedDiff | null;
  activeConflict: ConflictInfo | null;
  isGitOpen: boolean;
  isTerminalOpen: boolean;
  activeBottomTab: BottomPanelTab;
  isInspectorOpen: boolean;
  isSidebarOpen: boolean;
  toasts: WorkspaceToast[];
  confirmDialog: ConfirmDialogOptions | null;
  editorWidth: 'comfortable' | 'full';
  splitRatio: number;
  activeSidebarTab: 'files' | 'search' | 'tags' | 'graph';
  pendingRefactor: PendingRefactorState | null;
  isTemplatesModalOpen: boolean;
  isPluginsModalOpen: boolean;
  isBackupModalOpen: boolean;
  isGitHubModalOpen: boolean;
  isExitPushModalOpen: boolean;
  isVersionHistoryModalOpen: boolean;
  isShareModalOpen: boolean;
  isCommandPaletteOpen: boolean;
  collabRoomId: string | null;
  collabPeerName: string;
  collabPeerColor: string;
  collabPeers: CollabPeerState[];
  collabActivity: CollabActivityItem[];
  collabWsStatus: 'disconnected' | 'connecting' | 'connected';
  githubUser: GitHubUser | null;
  githubRepos: GitHubRepo[];
  connectedGitHubRepo: GitHubRepoTarget | null;
  isGitHubBusy: boolean;
  githubError: string | null;
  oauthEnabled: boolean;
  hasUnpushedChanges: boolean;
  pluginHost: PluginHost;
  terminalManager: TerminalSessionManager;

  // Actions
  openFile: (path: string, preferredMode?: EditorViewMode) => Promise<void>;
  closeTab: (path: string) => void;
  updateContent: (content: string) => void;
  saveCurrentFile: () => Promise<void>;
  createFile: (parentDir: string, name: string, content?: string) => Promise<void>;
  createFolder: (parentDir: string, name: string) => Promise<void>;
  renameFile: (oldPath: string, newPath: string) => Promise<void>;
  deleteFile: (path: string) => Promise<void>;
  setViewMode: (mode: EditorViewMode) => void;
  setSplitRatio: (ratio: number) => void;
  setTheme: (theme: ThemeMode) => void;
  setSearchQuery: (query: string) => void;
  setActiveSidebarTab: (tab: 'files' | 'search' | 'tags' | 'graph') => void;
  setIsGitOpen: (open: boolean | ((prev: boolean) => boolean)) => void;
  setIsTerminalOpen: (open: boolean | ((prev: boolean) => boolean)) => void;
  setActiveBottomTab: (tab: BottomPanelTab) => void;
  openBottomTab: (tab: BottomPanelTab) => void;
  notify: (message: string, type?: 'info' | 'success' | 'error') => void;
  dismissToast: (id: string) => void;
  confirmAction: (options: ConfirmDialogOptions) => Promise<boolean>;
  resolveConfirmDialog: (confirmed: boolean) => void;
  setIsInspectorOpen: (open: boolean | ((prev: boolean) => boolean)) => void;
  setIsSidebarOpen: (open: boolean | ((prev: boolean) => boolean)) => void;
  setEditorWidth: (width: 'comfortable' | 'full') => void;
  setIsTemplatesModalOpen: (open: boolean) => void;
  setIsPluginsModalOpen: (open: boolean) => void;
  setIsBackupModalOpen: (open: boolean) => void;
  setIsGitHubModalOpen: (open: boolean) => void;
  setIsExitPushModalOpen: (open: boolean) => void;
  setIsVersionHistoryModalOpen: (open: boolean) => void;
  setIsShareModalOpen: (open: boolean) => void;
  setIsCommandPaletteOpen: React.Dispatch<React.SetStateAction<boolean>>;
  startCollabRoom: (roomId?: string) => string;
  leaveCollabRoom: () => void;
  setCollabPeerName: (name: string) => void;
  updateLocalCursor: (cursorOffset: number | null, selectionEnd: number | null, line?: number, column?: number) => void;
  generateSnapshotShareUrl: () => Promise<string>;
  generateLiveRoomUrl: (roomId?: string) => string;
  openLocalFolder: () => Promise<void>;
  switchToBrowserVault: () => Promise<void>;
  importVaultFiles: (files: FileList | File[]) => Promise<number>;
  resetSampleVault: () => Promise<void>;
  pasteImageAsset: (file: File) => Promise<string>;
  connectGitHubWithToken: (token: string, rememberSession?: boolean) => Promise<GitHubUser>;
  startGitHubOAuthLogin: () => void;
  refreshGitHubRepos: () => Promise<GitHubRepo[]>;
  createAndConnectGitHubRepo: (options: {
    name: string;
    description?: string;
    isPrivate?: boolean;
    initialSync?: 'push' | 'none';
  }) => Promise<GitHubRepo>;
  selectGitHubRepo: (repo: GitHubRepo, syncAction?: 'pull' | 'push' | 'none') => Promise<void>;
  disconnectGitHub: () => void;
  pushAllChangesToGitHub: (commitMessage?: string) => Promise<{ pushed: boolean; output: string }>;
  requestWorkspaceExit: (onConfirmExit: () => void) => void;
  confirmExitWithoutPush: () => void;
  completeExitAfterPush: () => void;
  registerActiveCanvasApp: (app: CanvasApp | null) => void;
  exportDocument: (format: 'html' | 'md' | 'png' | 'svg' | 'jpg' | 'webp' | 'image' | 'pdf') => void;
  stageFile: (filePath: string) => Promise<void>;
  unstageFile: (filePath: string) => Promise<void>;
  stageAllFiles: () => Promise<void>;
  unstageAllFiles: () => Promise<void>;
  discardFile: (filePath: string) => Promise<void>;
  discardAllChanges: () => Promise<void>;
  commitChanges: (message: string) => Promise<void>;
  loadDiff: (filePath: string) => Promise<void>;
  createBranch: (name: string) => Promise<void>;
  checkoutBranch: (name: string) => Promise<void>;
  deleteBranch: (name: string) => Promise<void>;
  fetchRemote: () => Promise<{ ahead: number; behind: number; output: string }>;
  pushRemote: (force?: boolean) => Promise<void>;
  pullRemote: () => Promise<void>;
  loadCommitDetails: (sha: string) => Promise<GitCommitDetail | null>;
  rollbackToCommit: (commitSha: string, mode?: GitRollbackMode) => Promise<string>;
  refreshPullRequests: (state?: 'open' | 'closed' | 'all') => Promise<void>;
  createPullRequest: (options: { title: string; head: string; base: string; body?: string }) => Promise<GitPullRequest>;
  mergePullRequest: (prNumber: number, method?: 'merge' | 'squash' | 'rebase') => Promise<string>;
  refreshTags: () => Promise<void>;
  createTagOrRelease: (options: { tagName: string; name?: string; body?: string; createRelease?: boolean }) => Promise<GitTag>;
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
  const [fs] = useState(() => new VaultFilesystemAdapter());
  const [vaultKind, setVaultKind] = useState<VaultStorageKind>('browser');
  const [vaultLabel, setVaultLabel] = useState<string>('Browser Vault (IndexedDB)');
  const [git, setGit] = useState<IGitAdapter>(() => new MockGitAdapter());
  const gitRef = useRef<IGitAdapter>(git);
  gitRef.current = git;
  const githubClientRef = useRef<GitHubClient | null>(null);
  const pendingExitActionRef = useRef<(() => void) | null>(null);
  const oauthConfig = useMemo(() => getGitHubOAuthConfig(), []);

  const [searchEngine] = useState(() => new SearchEngine());
  const [graphEngine] = useState(() => new KnowledgeGraphEngine());
  const [pluginHost] = useState(() => new PluginHost());

  const [workspaceName] = useState('ln(e) workspace');
  const [fileTree, setFileTree] = useState<FileNode[]>([]);
  const [activeFilePath, setActiveFilePath] = useState<string | null>('/Getting Started.md');
  const [activeContent, setActiveContent] = useState<string>('');
  const [openTabs, setOpenTabs] = useState<string[]>(['/Getting Started.md']);
  const [isDirty, setIsDirty] = useState<boolean>(false);
  // View mode defaults to 'preview' (split is no longer the default). Persists user's explicit preference.
  const [viewMode, setViewModeState] = useState<EditorViewMode>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('lne_document_mode_preference');
      if (saved === 'preview' || saved === 'edit' || saved === 'split' || saved === 'graph') {
        return saved as EditorViewMode;
      }
    }
    return 'preview';
  });

  // Contextual outline / inspector panel (remembered in localStorage, open by default on lg+ desktop)
  const [isInspectorOpen, setIsInspectorOpenState] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('lne_outline_open');
      if (saved !== null) return saved === 'true';
      return window.innerWidth >= 1024;
    }
    return false;
  });

  const setIsInspectorOpen = useCallback((val: boolean | ((prev: boolean) => boolean)) => {
    setIsInspectorOpenState((prev) => {
      const next = typeof val === 'function' ? val(prev) : val;
      if (typeof window !== 'undefined') {
        localStorage.setItem('lne_outline_open', next.toString());
      }
      return next;
    });
  }, []);

  // Collapsible sidebar (remembered in localStorage, defaults to open on desktop)
  const [isSidebarOpen, setIsSidebarOpenState] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('lne_sidebar_open');
      return saved !== null ? saved === 'true' : true;
    }
    return true;
  });

  const setIsSidebarOpen = useCallback((val: boolean | ((prev: boolean) => boolean)) => {
    setIsSidebarOpenState((prev) => {
      const next = typeof val === 'function' ? val(prev) : val;
      if (typeof window !== 'undefined') {
        localStorage.setItem('lne_sidebar_open', next.toString());
      }
      return next;
    });
  }, []);

  // Writing canvas column width ('comfortable' 850-950px vs 'full')
  const [editorWidth, setEditorWidthState] = useState<'comfortable' | 'full'>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('lne_editor_width');
      if (saved === 'comfortable' || saved === 'full') return saved;
    }
    return 'comfortable';
  });

  const setEditorWidth = useCallback((width: 'comfortable' | 'full') => {
    setEditorWidthState(width);
    if (typeof window !== 'undefined') {
      localStorage.setItem('lne_editor_width', width);
    }
  }, []);

  // Split view ratio (defaults to 50/50, clamped 25% - 75%)
  const [splitRatio, setSplitRatioState] = useState<number>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('lne_split_ratio');
      if (saved) {
        const parsed = parseFloat(saved);
        if (!isNaN(parsed) && parsed >= 0.25 && parsed <= 0.75) {
          return parsed;
        }
      }
    }
    return 0.5;
  });

  const setSplitRatio = useCallback((ratio: number) => {
    const clamped = Math.max(0.25, Math.min(0.75, ratio));
    setSplitRatioState(clamped);
    if (typeof window !== 'undefined') {
      localStorage.setItem('lne_split_ratio', clamped.toString());
    }
  }, []);

  const setViewMode = useCallback((mode: EditorViewMode) => {
    setViewModeState(mode);
    if (typeof window !== 'undefined' && mode !== 'graph') {
      localStorage.setItem('lne_document_mode_preference', mode);
    }
  }, []);

  const [theme, setTheme] = useState<ThemeMode>('dark');
  const [activeSidebarTab, setActiveSidebarTab] = useState<'files' | 'search' | 'tags' | 'graph'>('files');
  const [isGitOpen, setIsGitOpen] = useState(false);
  const [isTerminalOpen, setIsTerminalOpen] = useState(false);
  const [activeBottomTab, setActiveBottomTab] = useState<BottomPanelTab>('terminal');
  const [toasts, setToasts] = useState<WorkspaceToast[]>([]);
  const [confirmDialog, setConfirmDialog] = useState<ConfirmDialogOptions | null>(null);
  const confirmResolverRef = useRef<((confirmed: boolean) => void) | null>(null);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback((message: string, type: 'info' | 'success' | 'error' = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  const confirmAction = useCallback((options: ConfirmDialogOptions): Promise<boolean> => {
    if (confirmResolverRef.current) {
      confirmResolverRef.current(false);
      confirmResolverRef.current = null;
    }
    setConfirmDialog(options);
    return new Promise<boolean>((resolve) => {
      confirmResolverRef.current = resolve;
    });
  }, []);

  const resolveConfirmDialog = useCallback((confirmed: boolean) => {
    setConfirmDialog(null);
    const resolver = confirmResolverRef.current;
    confirmResolverRef.current = null;
    resolver?.(confirmed);
  }, []);

  const openBottomTab = useCallback((tab: BottomPanelTab) => {
    setActiveBottomTab(tab);
    if (tab === 'terminal' || tab === 'diagnostics') {
      setIsTerminalOpen(true);
    } else {
      setIsGitOpen(true);
    }
  }, []);
  const [isTemplatesModalOpen, setIsTemplatesModalOpen] = useState(false);
  const [isPluginsModalOpen, setIsPluginsModalOpen] = useState(false);
  const [isBackupModalOpen, setIsBackupModalOpen] = useState(false);
  const [isGitHubModalOpen, setIsGitHubModalOpen] = useState(false);
  const [isExitPushModalOpen, setIsExitPushModalOpen] = useState(false);
  const [isVersionHistoryModalOpen, setIsVersionHistoryModalOpen] = useState(false);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const [collabVersion, setCollabVersion] = useState(0);
  const activeFilePathRef = useRef<string | null>(activeFilePath);
  const activeContentRef = useRef<string>(activeContent);
  activeFilePathRef.current = activeFilePath;
  activeContentRef.current = activeContent;
  const suppressCollabBroadcastRef = useRef(false);
  const collabRef = useRef<CollabSessionManager | null>(null);
  const [githubUser, setGithubUser] = useState<GitHubUser | null>(null);
  const [githubRepos, setGithubRepos] = useState<GitHubRepo[]>([]);
  const [connectedGitHubRepo, setConnectedGitHubRepo] = useState<GitHubRepoTarget | null>(null);
  const [isGitHubBusy, setIsGitHubBusy] = useState(false);
  const [githubError, setGithubError] = useState<string | null>(null);
  const [hasLocalWorkspaceEdits, setHasLocalWorkspaceEdits] = useState(false);
  const activeCanvasAppRef = useRef<CanvasApp | null>(null);

  const registerActiveCanvasApp = useCallback((app: CanvasApp | null) => {
    activeCanvasAppRef.current = app;
  }, []);
  const [activeConflict, setActiveConflict] = useState<ConflictInfo | null>(null);
  const [pendingRefactor, setPendingRefactor] = useState<PendingRefactorState | null>(null);
  const [gitStatus, setGitStatus] = useState<GitRepoStatus | null>(null);
  const [commitLog, setCommitLog] = useState<GitCommit[]>([]);
  const [activeCommitDetail, setActiveCommitDetail] = useState<GitCommitDetail | null>(null);
  const [pullRequests, setPullRequests] = useState<GitPullRequest[]>([]);
  const [tags, setTags] = useState<GitTag[]>([]);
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
      } else if (!node.isDirectory && (node.path.endsWith('.md') || node.path.endsWith('.markdown') || node.path.endsWith('.lnecanvas'))) {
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

  const refreshGitStatus = useCallback(async (adapterOverride?: IGitAdapter) => {
    const activeGit = adapterOverride || gitRef.current;
    const status = await activeGit.getStatus('/');
    setGitStatus(status);
    const logs = await activeGit.getLog('/');
    setCommitLog(logs);
    if (activeGit.listPullRequests) {
      try {
        const prs = await activeGit.listPullRequests('/', 'open');
        setPullRequests(prs);
      } catch {
        // ignore PR list failures on restricted tokens
      }
    }
    if (activeGit.listTags) {
      try {
        const tagList = await activeGit.listTags('/');
        setTags(tagList);
      } catch {
        // ignore tag list failures
      }
    }
  }, []);

  // Terminal Manager instance (kept stable across git adapter switches)
  const terminalManager = useMemo(() => {
    return new TerminalSessionManager(
      fs,
      gitRef.current,
      searchEngine,
      openFileCallback,
      refreshAllIndexes
    );
  }, [fs, searchEngine, openFileCallback, refreshAllIndexes]);

  useEffect(() => {
    terminalManager.setGitAdapter(git);
  }, [terminalManager, git]);

  const activateGitHubAdapter = useCallback(
    async (
      client: GitHubClient,
      user: GitHubUser | null,
      target: GitHubRepoTarget,
      syncAction: 'pull' | 'push' | 'none' = 'none'
    ) => {
      const adapter = new GitHubGitAdapter({
        fs,
        client,
        owner: target.owner,
        repo: target.repo,
        branch: target.branch,
        user,
      });

      terminalManager.setGitAdapter(adapter);
      gitRef.current = adapter;
      setGit(adapter);
      setConnectedGitHubRepo(target);
      saveStoredGitHubRepo(target);

      await adapter.syncRemoteMetadata();

      if (syncAction === 'pull') {
        await adapter.pull('/');
        await refreshAllIndexes();
        if (activeFilePath && (await fs.exists(activeFilePath))) {
          const updated = await fs.readFile(activeFilePath);
          setActiveContent(updated);
          setIsDirty(false);
        }
        setHasLocalWorkspaceEdits(false);
      } else if (syncAction === 'push') {
        await adapter.stageAll('/');
        const status = await adapter.getStatus('/');
        if (status.files.some((f) => f.staged)) {
          await adapter.commit('/', 'feat: initial ln(e) workspace sync');
          await adapter.push('/');
        }
        setHasLocalWorkspaceEdits(false);
      }

      setActiveDiff(null);
      await refreshGitStatus(adapter);
    },
    [fs, terminalManager, refreshAllIndexes, activeFilePath, refreshGitStatus]
  );

  // Initialize live collaboration session manager once
  if (!collabRef.current) {
    collabRef.current = new CollabSessionManager({
      onRemoteDocUpdate: async (msg) => {
        const existed = await fs.exists(msg.filePath);
        await fs.writeFile(msg.filePath, msg.content);
        if (!existed) {
          const tree = await fs.buildFileTree('/');
          setFileTree(tree);
        }
        if (activeFilePathRef.current === msg.filePath) {
          suppressCollabBroadcastRef.current = true;
          activeContentRef.current = msg.content;
          setActiveContent(msg.content);
          setIsDirty(false);
          Promise.resolve().then(() => {
            suppressCollabBroadcastRef.current = false;
          });
        }
        await refreshAllIndexes();
      },
      onSnapshotRequest: async (requestedPath) => {
        const targetPath = requestedPath || activeFilePathRef.current;
        if (!targetPath || !collabRef.current) return;
        if (targetPath === activeFilePathRef.current) {
          collabRef.current.broadcastFullSnapshot(targetPath, activeContentRef.current);
        } else if (await fs.exists(targetPath)) {
          const raw = await fs.readFile(targetPath);
          collabRef.current.broadcastFullSnapshot(targetPath, raw);
        }
      },
      onStateChange: () => {
        setCollabVersion((v) => v + 1);
      },
    });
  }

  useEffect(() => {
    return () => {
      collabRef.current?.leaveRoom(false);
    };
  }, []);

  // Auto-save active edits to IndexedDB / Disk vault after brief idle
  useEffect(() => {
    if (!isDirty || !activeFilePath) return;
    const timer = window.setTimeout(async () => {
      try {
        await fs.writeFile(activeFilePath, activeContent);
        setIsDirty(false);
        await refreshAllIndexes();
      } catch {
        // leave dirty if disk write rejected
      }
    }, 900);
    return () => window.clearTimeout(timer);
  }, [isDirty, activeFilePath, activeContent, fs, refreshAllIndexes]);

  // Warn before closing tab if unsaved changes exist
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (isDirty) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDirty]);

  // Initialize workspace files and restore/complete GitHub session if present
  useEffect(() => {
    async function init() {
      const restoredCount = await fs.hydrateBrowserVault();
      if (restoredCount === 0) {
        for (const [path, content] of Object.entries(SAMPLE_WORKSPACE_FILES)) {
          await fs.writeFile(path, content);
        }
      }

      const urlParams = getWorkspaceUrlParams();
      const snapParam = urlParams.get('snap');
      const roomParam = urlParams.get('room');
      const fileParam = urlParams.get('file');

      let initialPath = '/Getting Started.md';
      if (snapParam) {
        const snap = await decodeSnapshotLinkPayload(snapParam);
        if (snap) {
          const cleanPath = snap.path.startsWith('/') ? snap.path : `/${snap.path}`;
          await fs.writeFile(cleanPath, snap.content);
          if (snap.embeds) {
            for (const [embedPath, embedContent] of Object.entries(snap.embeds)) {
              const cleanEmbed = embedPath.startsWith('/') ? embedPath : `/${embedPath}`;
              await fs.writeFile(cleanEmbed, embedContent);
            }
          }
          initialPath = cleanPath;
          notify(`Loaded shared note "${cleanPath.split('/').pop()}"`, 'success');
        }
      } else if (fileParam) {
        const cleanFile = fileParam.startsWith('/') ? fileParam : `/${fileParam}`;
        if (await fs.exists(cleanFile)) {
          initialPath = cleanFile;
        } else if (roomParam) {
          // Placeholder note until remote peer pushes snapshot
          await fs.writeFile(cleanFile, `# Joining collaborative session...\n\nWaiting for live content for \`${cleanFile}\`.`);
          initialPath = cleanFile;
        }
      }

      const tree = await fs.buildFileTree('/');
      setFileTree(tree);

      if (!(await fs.exists(initialPath))) {
        const fallback = Object.keys(SAMPLE_WORKSPACE_FILES)[0];
        initialPath = fallback;
      }

      const initialContent = await fs.readFile(initialPath);
      setActiveFilePath(initialPath);
      setActiveContent(initialContent);
      setOpenTabs([initialPath]);

      await refreshAllIndexes();
      await refreshGitStatus();

      if (roomParam) {
        collabRef.current?.joinRoom(roomParam, initialPath);
        setViewModeState('split');
        notify(`Joined live room "${roomParam}"`, 'info');
      }

      if (await fs.exists('/Computer Science/Operating Systems.md')) {
        const defaultDiff = await gitRef.current.getParsedDiff('/', 'Computer Science/Operating Systems.md');
        setActiveDiff(defaultDiff);
      }

      // Handle GitHub OAuth callback (?code=...&state=...) or restore session
      try {
        const params = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
        const oauthCode = params?.get('code');
        const oauthState = params?.get('state');

        if (oauthCode && oauthConfig.enabled && verifyAndConsumeOAuthState(oauthState ?? null)) {
          setIsGitHubBusy(true);
          const redirectUri = `${window.location.origin}${window.location.pathname}`;
          const { accessToken } = await GitHubClient.exchangeOAuthCode(
            oauthConfig.exchangeUrl,
            oauthCode,
            redirectUri
          );
          const cleanUrl = `${window.location.pathname}${window.location.hash}`;
          window.history.replaceState({}, document.title, cleanUrl);

          const client = new GitHubClient({ token: accessToken });
          const user = await client.getAuthenticatedUser();
          const repos = await client.listUserRepos();
          githubClientRef.current = client;
          saveStoredGitHubAuth(accessToken, user, false);
          setGithubUser(user);
          setGithubRepos(repos);
          setIsGitHubModalOpen(true);
          return;
        }

        const stored = loadStoredGitHubSession();
        if (stored?.token) {
          const client = new GitHubClient({ token: stored.token });
          const user = await client.getAuthenticatedUser();
          const repos = await client.listUserRepos();
          githubClientRef.current = client;
          setGithubUser(user);
          setGithubRepos(repos);
          if (stored.repo) {
            await activateGitHubAdapter(client, user, stored.repo, 'none');
          }
        }
      } catch (err) {
        console.error('Failed to restore or complete GitHub session:', err);
        setGithubError(err instanceof Error ? err.message : 'GitHub authentication failed');
      } finally {
        setIsGitHubBusy(false);
      }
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

  const openFile = useCallback(async (rawPath: string, preferredMode?: EditorViewMode) => {
    // Strip optional heading anchor (e.g. "Note#Heading")
    const [withoutAnchor] = rawPath.split('#');
    const candidate = withoutAnchor.trim();
    if (!candidate) return;

    // Resolve wikilinks / partial paths against existing workspace files
    let targetPath = candidate.startsWith('/') ? candidate : `/${candidate}`;
    if (!(await fs.exists(targetPath))) {
      const normalized = candidate.replace(/^\/+/, '').replace(/\.(md|markdown)$/i, '').toLowerCase();
      let resolved: string | null = null;

      for (const [docPath, doc] of allParsedDocs.entries()) {
        const docBase = docPath.split('/').pop()?.replace(/\.(md|markdown|lnecanvas)$/i, '').toLowerCase();
        const docRel = docPath.replace(/^\/+/, '').replace(/\.(md|markdown)$/i, '').toLowerCase();
        const titleLower = doc.title?.toLowerCase();
        const aliases = (doc.frontmatter.aliases || []).map((a) => a.toLowerCase());

        if (
          docRel === normalized ||
          docBase === normalized ||
          titleLower === normalized ||
          aliases.includes(normalized)
        ) {
          resolved = docPath;
          break;
        }
      }

      if (resolved) {
        targetPath = resolved;
      } else {
        notify(`Note not found: ${candidate.replace(/^\/+/, '')}`, 'error');
        return;
      }
    }

    if (isDirty && activeFilePath && activeFilePath !== targetPath) {
      await fs.writeFile(activeFilePath, activeContent);
      setIsDirty(false);
    }

    try {
      const content = await fs.readFile(targetPath);
      setActiveFilePath(targetPath);
      setActiveContent(content);
      setIsDirty(false);

      setOpenTabs((prev) => (prev.includes(targetPath) ? prev : [...prev, targetPath]));

      if (preferredMode) {
        setViewMode(preferredMode);
      } else if (viewMode === 'graph') {
        const saved = (typeof window !== 'undefined' ? localStorage.getItem('lne_document_mode_preference') : null) as EditorViewMode | null;
        setViewMode(saved === 'edit' || saved === 'split' || saved === 'preview' ? saved : 'preview');
      }
    } catch (err) {
      console.error('Failed to open file:', err);
      notify(`Could not open ${targetPath}`, 'error');
    }
  }, [fs, allParsedDocs, isDirty, activeFilePath, activeContent, viewMode, setViewMode, notify]);

  const closeTab = useCallback((path: string) => {
    const remaining = openTabs.filter((t) => t !== path);
    setOpenTabs(remaining);
    if (activeFilePath === path) {
      if (remaining.length > 0) {
        openFile(remaining[remaining.length - 1]);
      } else {
        setActiveFilePath(null);
        setActiveContent('');
        setIsDirty(false);
      }
    }
  }, [openTabs, activeFilePath, openFile]);

  const updateContent = useCallback((newContent: string) => {
    const prev = activeContentRef.current;
    activeContentRef.current = newContent;
    setActiveContent(newContent);
    setIsDirty(true);
    setHasLocalWorkspaceEdits(true);
    if (!suppressCollabBroadcastRef.current && collabRef.current?.roomId && activeFilePathRef.current) {
      collabRef.current.broadcastDocChange(activeFilePathRef.current, prev, newContent);
    }
  }, []);

  const startCollabRoom = useCallback((customRoomId?: string): string => {
    const id = (customRoomId?.trim() || `lne-${Math.random().toString(36).slice(2, 8)}`).slice(0, 64);
    collabRef.current?.joinRoom(id, activeFilePathRef.current);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      const baseHash = '#/workspace';
      const params = new URLSearchParams();
      params.set('room', id);
      if (activeFilePathRef.current) {
        params.set('file', activeFilePathRef.current);
      }
      window.history.replaceState({}, document.title, `${url.pathname}${baseHash}?${params.toString()}`);
    }
    return id;
  }, []);

  const leaveCollabRoom = useCallback(() => {
    collabRef.current?.leaveRoom(true);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      window.history.replaceState({}, document.title, `${url.pathname}#/workspace`);
    }
  }, []);

  const setCollabPeerName = useCallback((name: string) => {
    collabRef.current?.setLocalName(name);
  }, []);

  const updateLocalCursor = useCallback(
    (cursorOffset: number | null, selectionEnd: number | null, line: number = 1, column: number = 1) => {
      collabRef.current?.updateLocalCursor(activeFilePathRef.current, cursorOffset, selectionEnd, line, column);
    },
    []
  );

  const generateLiveRoomUrl = useCallback((roomId?: string): string => {
    const id = roomId || collabRef.current?.roomId || `lne-${Math.random().toString(36).slice(2, 8)}`;
    if (typeof window === 'undefined') return `#/workspace?room=${id}`;
    const base = `${window.location.origin}${window.location.pathname}#/workspace`;
    const params = new URLSearchParams();
    params.set('room', id);
    if (activeFilePathRef.current) {
      params.set('file', activeFilePathRef.current);
    }
    return `${base}?${params.toString()}`;
  }, []);

  const generateSnapshotShareUrl = useCallback(async (): Promise<string> => {
    const path = activeFilePathRef.current || '/Shared Note.md';
    const content = activeContentRef.current;
    const embeds: Record<string, string> = {};

    // Bundle any embedded .lnecanvas referenced in the note so snapshot links render completely offline
    const canvasRefs = Array.from(content.matchAll(/!\[\[([^\]]+\.lnecanvas)\]\]/gi)).map((m) => m[1].trim());
    for (const ref of canvasRefs) {
      const candidate = ref.startsWith('/') ? ref : `/${ref}`;
      try {
        if (await fs.exists(candidate)) {
          embeds[candidate] = await fs.readFile(candidate);
        }
      } catch {
        // skip unreadable embed
      }
    }

    const token = await encodeSnapshotLinkPayload({
      v: 1,
      path,
      content,
      embeds: Object.keys(embeds).length > 0 ? embeds : undefined,
    });

    if (typeof window === 'undefined') return `#/workspace?snap=${token}`;
    return `${window.location.origin}${window.location.pathname}#/workspace?snap=${token}`;
  }, [fs]);

  const openLocalFolder = useCallback(async () => {
    if (!supportsDirectoryPicker()) {
      notify('Direct folder access requires a Chromium browser. Use "Import files" instead.', 'info');
      return;
    }
    try {
      const picker = (window as unknown as {
        showDirectoryPicker: (opts?: { mode?: 'read' | 'readwrite' }) => Promise<NativeFsDirectoryHandle>;
      }).showDirectoryPicker;
      const handle = await picker({ mode: 'readwrite' });
      const count = await fs.mountDirectoryHandle(handle);
      setVaultKind('disk');
      setVaultLabel(fs.getVaultLabel());
      const tree = await fs.buildFileTree('/');
      setFileTree(tree);
      await refreshAllIndexes();

      // Open first markdown or canvas file found
      const findFirstFile = (nodes: FileNode[]): string | null => {
        for (const n of nodes) {
          if (!n.isDirectory && (n.path.endsWith('.md') || n.path.endsWith('.lnecanvas'))) {
            return n.path;
          }
          if (n.isDirectory && n.children) {
            const inner = findFirstFile(n.children);
            if (inner) return inner;
          }
        }
        return null;
      };

      const first = findFirstFile(tree);
      if (first) {
        const content = await fs.readFile(first);
        setActiveFilePath(first);
        setActiveContent(content);
        setOpenTabs([first]);
      } else {
        setActiveFilePath(null);
        setActiveContent('');
        setOpenTabs([]);
      }
      setIsDirty(false);
      notify(`Opened local folder "${handle.name}" (${count} files)`, 'success');
    } catch (err) {
      if ((err as Error)?.name === 'AbortError') return;
      notify(err instanceof Error ? err.message : 'Failed to open local folder', 'error');
    }
  }, [fs, notify, refreshAllIndexes]);

  const switchToBrowserVault = useCallback(async () => {
    fs.useBrowserVault();
    await fs.hydrateBrowserVault();
    setVaultKind('browser');
    setVaultLabel(fs.getVaultLabel());
    const tree = await fs.buildFileTree('/');
    setFileTree(tree);
    await refreshAllIndexes();
    notify('Switched back to Browser Vault (IndexedDB)', 'info');
  }, [fs, notify, refreshAllIndexes]);

  const importVaultFiles = useCallback(
    async (fileList: FileList | File[]): Promise<number> => {
      const files = Array.from(fileList);
      let imported = 0;
      let lastImportedPath: string | null = null;
      const textExts = new Set(['md', 'markdown', 'lnecanvas', 'txt', 'json']);
      const imgExts = new Set(['png', 'jpg', 'jpeg', 'webp', 'gif', 'svg']);

      for (const file of files) {
        const rel = (file as File & { webkitRelativePath?: string }).webkitRelativePath || file.name;
        const cleanRel = rel.replace(/\\/g, '/').replace(/^\/+/, '');
        if (!cleanRel || cleanRel.includes('/.git/') || cleanRel.includes('node_modules/')) continue;
        const ext = cleanRel.split('.').pop()?.toLowerCase() || '';

        if (textExts.has(ext) || file.type.startsWith('text/')) {
          const text = await file.text();
          const targetPath = `/${cleanRel}`;
          await fs.writeFile(targetPath, text);
          imported++;
          if (ext === 'md' || ext === 'markdown' || ext === 'lnecanvas') {
            lastImportedPath = targetPath;
          }
        } else if (imgExts.has(ext) || file.type.startsWith('image/')) {
          const dataUrl = await readFileAsDataUrl(file);
          await fs.writeFile(`/${cleanRel}`, dataUrl);
          imported++;
        }
      }

      if (imported > 0) {
        const tree = await fs.buildFileTree('/');
        setFileTree(tree);
        await refreshAllIndexes();
        if (lastImportedPath) {
          await openFileCallback(lastImportedPath);
        }
        notify(`Imported ${imported} file${imported === 1 ? '' : 's'} into vault`, 'success');
      } else {
        notify('No supported Markdown, Canvas, or image files found', 'info');
      }
      return imported;
    },
    [fs, notify, refreshAllIndexes, openFileCallback]
  );

  const resetSampleVault = useCallback(async () => {
    const ok = await confirmAction({
      title: 'Reset to sample vault',
      message: 'This clears the browser IndexedDB vault and restores the built-in sample notes. Proceed?',
      confirmLabel: 'Reset vault',
      destructive: true,
    });
    if (!ok) return;
    fs.useBrowserVault();
    await fs.resetBrowserVault();
    for (const [path, content] of Object.entries(SAMPLE_WORKSPACE_FILES)) {
      await fs.writeFile(path, content);
    }
    setVaultKind('browser');
    setVaultLabel(fs.getVaultLabel());
    await refreshAllIndexes();
    await openFileCallback('/Getting Started.md');
    setOpenTabs(['/Getting Started.md']);
    notify('Sample workspace restored', 'info');
  }, [confirmAction, fs, notify, openFileCallback, refreshAllIndexes]);

  const pasteImageAsset = useCallback(
    async (file: File): Promise<string> => {
      const ext = file.name.split('.').pop()?.toLowerCase() || file.type.split('/')[1] || 'png';
      const safeExt = ext === 'jpeg' ? 'jpg' : ext.replace(/[^a-z0-9]/g, '') || 'png';
      const assetPath = `/assets/pasted-${Date.now()}.${safeExt}`;
      const dataUrl = await readFileAsDataUrl(file);
      await fs.writeFile(assetPath, dataUrl);
      const tree = await fs.buildFileTree('/');
      setFileTree(tree);
      notify(`Saved image to ${assetPath}`, 'success');
      return assetPath;
    },
    [fs, notify]
  );

  const saveCurrentFile = useCallback(async () => {
    if (!activeFilePath) return;
    await fs.writeFile(activeFilePath, activeContent);
    setIsDirty(false);
    setHasLocalWorkspaceEdits(true);
    await refreshAllIndexes();
    await refreshGitStatus();
  }, [activeFilePath, activeContent, fs, refreshAllIndexes, refreshGitStatus]);

  const createFile = useCallback(async (parentDir: string, name: string, content?: string) => {
    const sanitized = name.trim().replace(/[<>:"|?*]/g, '');
    if (!sanitized || sanitized === '.' || sanitized === '..' || sanitized.includes('/')) {
      notify('Enter a valid file name without slashes', 'error');
      return;
    }

    let fullPath = parentDir === '/' ? `/${sanitized}` : `${parentDir}/${sanitized}`;
    if (!content && (await fs.exists(fullPath))) {
      // Avoid overwriting an existing note: generate a unique numbered name
      const dotIdx = sanitized.lastIndexOf('.');
      const stem = dotIdx > 0 ? sanitized.slice(0, dotIdx) : sanitized;
      const ext = dotIdx > 0 ? sanitized.slice(dotIdx) : '';
      let counter = 2;
      while (await fs.exists(parentDir === '/' ? `/${stem} ${counter}${ext}` : `${parentDir}/${stem} ${counter}${ext}`)) {
        counter += 1;
      }
      const uniqueName = `${stem} ${counter}${ext}`;
      fullPath = parentDir === '/' ? `/${uniqueName}` : `${parentDir}/${uniqueName}`;
    }

    const finalName = fullPath.split('/').pop() || sanitized;
    const isCanvas = finalName.endsWith('.lnecanvas');
    let initialContent = content;
    if (!initialContent) {
      if (isCanvas) {
        const title = finalName.replace(/\.lnecanvas$/i, '');
        const emptyDoc = createEmptyCanvasDocument(title);
        initialContent = serializeCanvasDocument(emptyDoc);
      } else {
        initialContent = `---
title: ${finalName.replace(/\.(md|markdown)$/i, '')}
tags: []
created: ${new Date().toISOString()}
---

# ${finalName.replace(/\.(md|markdown)$/i, '')}

`;
      }
    }
    await fs.writeFile(fullPath, initialContent);
    setHasLocalWorkspaceEdits(true);
    await refreshAllIndexes();
    await refreshGitStatus();
    await openFile(fullPath);
    if (!isCanvas) {
      setViewMode('edit');
    }
  }, [fs, refreshAllIndexes, refreshGitStatus, openFile, setViewMode, notify]);

  const createFolder = useCallback(async (parentDir: string, name: string) => {
    const sanitized = name.trim().replace(/[<>:"|?*]/g, '');
    if (!sanitized || sanitized === '.' || sanitized === '..' || sanitized.includes('/')) {
      notify('Enter a valid folder name without slashes', 'error');
      return;
    }
    const fullPath = parentDir === '/' ? `/${sanitized}` : `${parentDir}/${sanitized}`;
    if (await fs.exists(fullPath)) {
      notify(`Folder "${sanitized}" already exists`, 'info');
      return;
    }
    await fs.mkdir(fullPath);
    setHasLocalWorkspaceEdits(true);
    await refreshAllIndexes();
    await refreshGitStatus();
  }, [fs, refreshAllIndexes, refreshGitStatus, notify]);

  const remapRenamedPaths = useCallback((oldPath: string, newPath: string) => {
    const remap = (p: string) => {
      if (p === oldPath) return newPath;
      if (p.startsWith(`${oldPath}/`)) return `${newPath}${p.slice(oldPath.length)}`;
      return p;
    };
    if (activeFilePath) {
      const nextActive = remap(activeFilePath);
      if (nextActive !== activeFilePath) {
        setActiveFilePath(nextActive);
      }
    }
    setOpenTabs((prev) => prev.map(remap));
  }, [activeFilePath]);

  const renameFile = useCallback(async (oldPath: string, newPath: string) => {
    if (oldPath === newPath) return;
    if (await fs.exists(newPath)) {
      notify(`"${newPath.split('/').pop()}" already exists`, 'error');
      return;
    }

    const oldFilename = oldPath.split('/').filter(Boolean).pop() || '';
    const newFilename = newPath.split('/').filter(Boolean).pop() || '';
    const isCanvas = oldPath.endsWith('.lnecanvas');

    const oldTitle = isCanvas ? oldFilename : oldFilename.replace(/\.(md|markdown)$/i, '');
    const newTitle = isCanvas ? newFilename : newFilename.replace(/\.(md|markdown)$/i, '');

    let preview = graphEngine.previewRenameRefactor(oldTitle, newTitle);
    if (isCanvas && preview.totalOccurrences === 0) {
      const bareOld = oldFilename.replace(/\.lnecanvas$/i, '');
      const bareNew = newFilename.replace(/\.lnecanvas$/i, '');
      const barePreview = graphEngine.previewRenameRefactor(bareOld, bareNew);
      if (barePreview.totalOccurrences > 0) {
        preview = barePreview;
      }
    }

    if (preview.totalOccurrences > 0) {
      setPendingRefactor({
        oldPath,
        newPath,
        preview,
      });
      return;
    }

    await fs.rename(oldPath, newPath);
    remapRenamedPaths(oldPath, newPath);
    setHasLocalWorkspaceEdits(true);
    await refreshAllIndexes();
    await refreshGitStatus();
  }, [fs, graphEngine, refreshAllIndexes, refreshGitStatus, remapRenamedPaths, notify]);

  const confirmPendingRefactor = useCallback(async () => {
    if (!pendingRefactor) return;
    const { oldPath, newPath, preview } = pendingRefactor;

    await applyRefactor(preview, fs);
    await fs.rename(oldPath, newPath);
    remapRenamedPaths(oldPath, newPath);
    setPendingRefactor(null);
    setHasLocalWorkspaceEdits(true);
    await refreshAllIndexes();
    await refreshGitStatus();
  }, [pendingRefactor, fs, remapRenamedPaths, refreshAllIndexes, refreshGitStatus]);

  const skipPendingRefactor = useCallback(async () => {
    if (!pendingRefactor) return;
    const { oldPath, newPath } = pendingRefactor;
    await fs.rename(oldPath, newPath);
    remapRenamedPaths(oldPath, newPath);
    setPendingRefactor(null);
    setHasLocalWorkspaceEdits(true);
    await refreshAllIndexes();
    await refreshGitStatus();
  }, [pendingRefactor, fs, remapRenamedPaths, refreshAllIndexes, refreshGitStatus]);

  const cancelPendingRefactor = useCallback(() => {
    setPendingRefactor(null);
  }, []);

  const resolveActiveConflict = useCallback(async (choice: ConflictResolutionChoice) => {
    if (!activeConflict) return;
    const result = await ConflictResolver.resolveConflict(activeConflict, choice, fs);
    setActiveContent(result.resolvedContent);
    setIsDirty(false);
    setHasLocalWorkspaceEdits(true);
    setActiveConflict(null);
    await refreshAllIndexes();
    await refreshGitStatus();
  }, [activeConflict, fs, refreshAllIndexes, refreshGitStatus]);

  const deleteFile = useCallback(async (path: string) => {
    await fs.delete(path);
    const remaining = openTabs.filter((t) => t !== path && !t.startsWith(`${path}/`));
    setOpenTabs(remaining);
    if (activeFilePath && (activeFilePath === path || activeFilePath.startsWith(`${path}/`))) {
      if (remaining.length > 0) {
        const nextPath = remaining[remaining.length - 1];
        try {
          const nextContent = await fs.readFile(nextPath);
          setActiveFilePath(nextPath);
          setActiveContent(nextContent);
          setIsDirty(false);
        } catch {
          setActiveFilePath(null);
          setActiveContent('');
          setIsDirty(false);
        }
      } else {
        setActiveFilePath(null);
        setActiveContent('');
        setIsDirty(false);
      }
    }
    setHasLocalWorkspaceEdits(true);
    await refreshAllIndexes();
    await refreshGitStatus();
  }, [fs, openTabs, activeFilePath, refreshAllIndexes, refreshGitStatus]);

  const exportDocument = useCallback((format: 'html' | 'md' | 'png' | 'svg' | 'jpg' | 'webp' | 'image' | 'pdf') => {
    if (!activeDoc && !activeFilePath) {
      notify('Open a document before exporting', 'info');
      return;
    }

    const triggerDownload = (href: string, filename: string, revoke = false) => {
      const a = document.createElement('a');
      a.href = href;
      a.download = filename;
      a.click();
      if (revoke) {
        setTimeout(() => URL.revokeObjectURL(href), 500);
      }
    };

    const isCanvas = Boolean(activeFilePath?.endsWith('.lnecanvas'));
    const docTitle = activeDoc?.title || activeFilePath?.split('/').pop()?.replace(/\.(md|markdown|lnecanvas)$/i, '') || 'document';

    if (isCanvas) {
      let canvasDoc: CanvasDocument;
      try {
        canvasDoc = deserializeCanvasDocument(activeContent);
      } catch {
        canvasDoc = {
          version: 1,
          metadata: { title: docTitle, created: Date.now(), modified: Date.now(), generator: 'ln(e) Canvas' },
          elements: [],
        };
      }

      const liveApp = activeCanvasAppRef.current;
      const wysiwygTheme = theme === 'dark' ? 'dark' : 'light';
      const wysiwygBg = wysiwygTheme === 'dark' ? '#1c1c1a' : '#f7f5f0';

      if (format === 'svg') {
        try {
          const svgStr = liveApp
            ? liveApp.exportSvg({ theme: wysiwygTheme, background: wysiwygBg })
            : exportToSvg(canvasDoc, { theme: wysiwygTheme, background: wysiwygBg, gridMode: 'dots' });
          const blob = new Blob([svgStr], { type: 'image/svg+xml' });
          triggerDownload(URL.createObjectURL(blob), `${docTitle}.svg`, true);
        } catch (err) {
          notify(err instanceof Error ? err.message : 'SVG export failed', 'error');
        }
        return;
      }

      if (format === 'jpg') {
        const bg = wysiwygTheme === 'dark' ? '#141415' : '#ffffff';
        const promise: Promise<string> = liveApp
          ? liveApp.exportJpg({ theme: wysiwygTheme, background: bg, scale: 2, quality: 0.95 })
          : exportToJpgDataUrl(canvasDoc, { theme: wysiwygTheme, background: bg, scale: 2, quality: 0.95, gridMode: 'dots' });
        promise
          .then((dataUrl: string) => {
            if (!dataUrl) throw new Error('Empty image output');
            triggerDownload(dataUrl, `${docTitle}.jpg`);
          })
          .catch((err) => notify(err instanceof Error ? err.message : 'JPG export failed', 'error'));
        return;
      }

      if (format === 'webp') {
        const promise: Promise<string> = liveApp
          ? liveApp.exportWebp({ theme: wysiwygTheme, background: wysiwygBg, scale: 2, quality: 0.95 })
          : exportToWebpDataUrl(canvasDoc, { theme: wysiwygTheme, background: wysiwygBg, scale: 2, quality: 0.95, gridMode: 'dots' });
        promise
          .then((dataUrl: string) => {
            if (!dataUrl) throw new Error('Empty image output');
            triggerDownload(dataUrl, `${docTitle}.webp`);
          })
          .catch((err) => notify(err instanceof Error ? err.message : 'WebP export failed', 'error'));
        return;
      }

      if (format === 'pdf') {
        const bg = wysiwygTheme === 'dark' ? '#141415' : '#ffffff';
        const promise: Promise<string> = liveApp
          ? liveApp.exportJpg({ theme: wysiwygTheme, background: bg, scale: 2, quality: 0.95 })
          : exportToJpgDataUrl(canvasDoc, { theme: wysiwygTheme, background: bg, scale: 2, quality: 0.95, gridMode: 'dots' });
        promise
          .then((dataUrl: string) => {
            if (!dataUrl) throw new Error('Empty image output');
            const pdfBytes = createPdfFromJpeg(dataUrl, docTitle);
            downloadPdf(pdfBytes, `${docTitle}.pdf`);
          })
          .catch((err) => notify(err instanceof Error ? err.message : 'PDF export failed', 'error'));
        return;
      }

      const promise: Promise<string> = liveApp
        ? liveApp.exportPng({ theme: wysiwygTheme, background: wysiwygBg, scale: 2 })
        : exportToPngDataUrl(canvasDoc, { theme: wysiwygTheme, background: wysiwygBg, scale: 2, gridMode: 'dots' });
      promise
        .then((dataUrl: string) => {
          if (!dataUrl) throw new Error('Empty image output');
          triggerDownload(dataUrl, `${docTitle}.png`);
        })
        .catch((err) => notify(err instanceof Error ? err.message : 'PNG export failed', 'error'));
      return;
    }

    if (format === 'html') {
      const html = exportToHtml(docTitle, activeDoc?.rawContent || activeContent);
      const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
      triggerDownload(URL.createObjectURL(blob), `${docTitle}.html`, true);
    } else if (format === 'pdf') {
      exportNoteToImageDataUrl(docTitle, activeDoc?.rawContent || activeContent, {
        theme,
        format: 'jpeg',
        scale: 2,
      })
        .then((dataUrl) => {
          if (!dataUrl) throw new Error('Empty image output');
          const pdfBytes = createPdfFromJpeg(dataUrl, docTitle);
          downloadPdf(pdfBytes, `${docTitle}.pdf`);
        })
        .catch((err) => notify(err instanceof Error ? err.message : 'PDF export failed', 'error'));
    } else if (format === 'png' || format === 'image' || format === 'jpg' || format === 'webp') {
      const imgFormat = format === 'jpg' ? 'jpeg' : format === 'webp' ? 'webp' : 'png';
      const ext = format === 'jpg' ? 'jpg' : format === 'webp' ? 'webp' : 'png';
      exportNoteToImageDataUrl(docTitle, activeDoc?.rawContent || activeContent, {
        theme,
        format: imgFormat,
        scale: 2,
      })
        .then((dataUrl) => {
          if (!dataUrl) throw new Error('Empty image output');
          triggerDownload(dataUrl, `${docTitle}.${ext}`);
        })
        .catch((err) => notify(err instanceof Error ? err.message : 'Image export failed', 'error'));
    } else {
      const blob = new Blob([activeContent], { type: 'text/markdown;charset=utf-8' });
      triggerDownload(URL.createObjectURL(blob), `${docTitle}.md`, true);
    }
  }, [activeDoc, activeFilePath, activeContent, theme, notify]);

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

  const discardFile = useCallback(async (filePath: string) => {
    if (!git.discardFile) return;
    await git.discardFile('/', filePath);
    await refreshAllIndexes();
    const norm = filePath.startsWith('/') ? filePath : `/${filePath}`;
    if (activeFilePath === norm) {
      if (await fs.exists(norm)) {
        const updated = await fs.readFile(norm);
        setActiveContent(updated);
        setIsDirty(false);
      } else {
        closeTab(norm);
      }
    }
    setActiveDiff(null);
    await refreshGitStatus();
  }, [git, refreshAllIndexes, activeFilePath, fs, closeTab, refreshGitStatus]);

  const discardAllChanges = useCallback(async () => {
    if (!git.discardFile) return;
    const status = await git.getStatus('/');
    for (const f of status.files) {
      await git.discardFile('/', f.path);
    }
    await refreshAllIndexes();
    if (activeFilePath) {
      if (await fs.exists(activeFilePath)) {
        const updated = await fs.readFile(activeFilePath);
        setActiveContent(updated);
        setIsDirty(false);
      } else {
        closeTab(activeFilePath);
      }
    }
    setActiveDiff(null);
    setHasLocalWorkspaceEdits(false);
    await refreshGitStatus();
  }, [git, refreshAllIndexes, activeFilePath, fs, closeTab, refreshGitStatus]);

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
    await refreshAllIndexes();
    await refreshGitStatus();
  }, [git, refreshAllIndexes, refreshGitStatus]);

  const checkoutBranch = useCallback(async (name: string) => {
    await git.checkoutBranch('/', name);
    await refreshAllIndexes();
    if (activeFilePath && (await fs.exists(activeFilePath))) {
      const updated = await fs.readFile(activeFilePath);
      setActiveContent(updated);
      setIsDirty(false);
    }
    await refreshGitStatus();
  }, [git, refreshAllIndexes, activeFilePath, fs, refreshGitStatus]);

  const deleteBranch = useCallback(async (name: string) => {
    if (!git.deleteBranch) return;
    await git.deleteBranch('/', name);
    await refreshGitStatus();
  }, [git, refreshGitStatus]);

  const fetchRemote = useCallback(async () => {
    if (!git.fetch) {
      return { ahead: gitStatus?.ahead ?? 0, behind: gitStatus?.behind ?? 0, output: 'Fetch complete.' };
    }
    const res = await git.fetch('/');
    await refreshGitStatus();
    return res;
  }, [git, gitStatus, refreshGitStatus]);

  const pushRemote = useCallback(async (force = false) => {
    await git.push('/', 'origin', undefined, force);
    setHasLocalWorkspaceEdits(false);
    await refreshGitStatus();
  }, [git, refreshGitStatus]);

  const pullRemote = useCallback(async () => {
    const res = await git.pull('/');
    await refreshAllIndexes();
    if (activeFilePath && (await fs.exists(activeFilePath))) {
      const updated = await fs.readFile(activeFilePath);
      setActiveContent(updated);
      setIsDirty(false);
    }
    if (!res.conflicts || res.conflicts.length === 0) {
      setHasLocalWorkspaceEdits(false);
    }
    await refreshGitStatus();
  }, [git, refreshAllIndexes, activeFilePath, fs, refreshGitStatus]);

  const loadCommitDetails = useCallback(async (sha: string): Promise<GitCommitDetail | null> => {
    if (!git.getCommitDetails) return null;
    const detail = await git.getCommitDetails('/', sha);
    setActiveCommitDetail(detail);
    return detail;
  }, [git]);

  const rollbackToCommit = useCallback(async (commitSha: string, mode: GitRollbackMode = 'revert'): Promise<string> => {
    if (!git.rollbackToCommit) {
      throw new Error('Rollback is not supported by the active Git adapter.');
    }
    const res = await git.rollbackToCommit('/', commitSha, mode);
    await refreshAllIndexes();
    if (activeFilePath) {
      if (await fs.exists(activeFilePath)) {
        const updated = await fs.readFile(activeFilePath);
        setActiveContent(updated);
        setIsDirty(false);
      } else {
        closeTab(activeFilePath);
      }
    }
    setActiveDiff(null);
    setActiveCommitDetail(null);
    setHasLocalWorkspaceEdits(false);
    await refreshGitStatus();
    return res.output;
  }, [git, refreshAllIndexes, activeFilePath, fs, closeTab, refreshGitStatus]);

  const refreshPullRequests = useCallback(async (state: 'open' | 'closed' | 'all' = 'open') => {
    if (!git.listPullRequests) return;
    const list = await git.listPullRequests('/', state);
    setPullRequests(list);
  }, [git]);

  const createPullRequest = useCallback(async (options: { title: string; head: string; base: string; body?: string }) => {
    if (!git.createPullRequest) {
      throw new Error('Pull requests are not supported by the active Git adapter.');
    }
    const pr = await git.createPullRequest('/', options);
    await refreshPullRequests('open');
    return pr;
  }, [git, refreshPullRequests]);

  const mergePullRequest = useCallback(async (prNumber: number, method: 'merge' | 'squash' | 'rebase' = 'merge') => {
    if (!git.mergePullRequest) {
      throw new Error('Pull request merge is not supported by the active Git adapter.');
    }
    const res = await git.mergePullRequest('/', prNumber, method);
    await refreshPullRequests('open');
    await refreshGitStatus();
    return res.message;
  }, [git, refreshPullRequests, refreshGitStatus]);

  const refreshTags = useCallback(async () => {
    if (!git.listTags) return;
    const list = await git.listTags('/');
    setTags(list);
  }, [git]);

  const createTagOrRelease = useCallback(async (options: { tagName: string; name?: string; body?: string; createRelease?: boolean }) => {
    if (!git.createTagOrRelease) {
      throw new Error('Tags & releases are not supported by the active Git adapter.');
    }
    const tag = await git.createTagOrRelease('/', options);
    await refreshTags();
    return tag;
  }, [git, refreshTags]);

  const connectGitHubWithToken = useCallback(async (token: string, rememberSession = false): Promise<GitHubUser> => {
    setIsGitHubBusy(true);
    setGithubError(null);
    try {
      const client = new GitHubClient({ token });
      const user = await client.getAuthenticatedUser();
      const repos = await client.listUserRepos();
      githubClientRef.current = client;
      saveStoredGitHubAuth(token, user, rememberSession);
      setGithubUser(user);
      setGithubRepos(repos);
      return user;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to authenticate with GitHub';
      setGithubError(msg);
      throw err;
    } finally {
      setIsGitHubBusy(false);
    }
  }, []);

  const startGitHubOAuthLogin = useCallback(() => {
    if (!oauthConfig.enabled || !oauthConfig.clientId) {
      setGithubError('OAuth is not configured on this host. Please sign in with a Personal Access Token.');
      return;
    }
    const state = createOAuthStateToken();
    const redirectUri = `${window.location.origin}${window.location.pathname}`;
    const url = GitHubClient.buildOAuthAuthorizeUrl({
      clientId: oauthConfig.clientId,
      redirectUri,
      state,
      scope: 'repo read:user user:email',
    });
    window.location.assign(url);
  }, [oauthConfig]);

  const refreshGitHubRepos = useCallback(async (): Promise<GitHubRepo[]> => {
    const client = githubClientRef.current;
    if (!client) return [];
    setIsGitHubBusy(true);
    setGithubError(null);
    try {
      const repos = await client.listUserRepos();
      setGithubRepos(repos);
      return repos;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to fetch repositories';
      setGithubError(msg);
      throw err;
    } finally {
      setIsGitHubBusy(false);
    }
  }, []);

  const createAndConnectGitHubRepo = useCallback(
    async (options: {
      name: string;
      description?: string;
      isPrivate?: boolean;
      initialSync?: 'push' | 'none';
    }): Promise<GitHubRepo> => {
      const client = githubClientRef.current;
      if (!client) {
        throw new Error('Please connect your GitHub account first.');
      }
      setIsGitHubBusy(true);
      setGithubError(null);
      try {
        const created = await client.createRepo({
          name: options.name,
          description: options.description,
          isPrivate: options.isPrivate ?? true,
          autoInit: true,
        });
        setGithubRepos((prev) => [created, ...prev.filter((r) => r.id !== created.id)]);
        await activateGitHubAdapter(
          client,
          githubUser,
          {
            owner: created.ownerLogin,
            repo: created.name,
            branch: created.defaultBranch || 'main',
          },
          options.initialSync ?? 'push'
        );
        return created;
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Failed to create repository';
        setGithubError(msg);
        throw err;
      } finally {
        setIsGitHubBusy(false);
      }
    },
    [githubUser, activateGitHubAdapter]
  );

  const selectGitHubRepo = useCallback(
    async (repo: GitHubRepo, syncAction: 'pull' | 'push' | 'none' = 'none') => {
      const client = githubClientRef.current;
      if (!client) {
        throw new Error('Please connect your GitHub account first.');
      }
      setIsGitHubBusy(true);
      setGithubError(null);
      try {
        await activateGitHubAdapter(
          client,
          githubUser,
          {
            owner: repo.ownerLogin,
            repo: repo.name,
            branch: repo.defaultBranch || 'main',
          },
          syncAction
        );
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Failed to connect repository';
        setGithubError(msg);
        throw err;
      } finally {
        setIsGitHubBusy(false);
      }
    },
    [githubUser, activateGitHubAdapter]
  );

  const disconnectGitHub = useCallback(() => {
    clearStoredGitHubSession();
    githubClientRef.current = null;
    const mock = new MockGitAdapter();
    terminalManager.setGitAdapter(mock);
    gitRef.current = mock;
    setGit(mock);
    setGithubUser(null);
    setGithubRepos([]);
    setConnectedGitHubRepo(null);
    setGithubError(null);
    refreshGitStatus(mock);
  }, [terminalManager, refreshGitStatus]);

  const pushAllChangesToGitHub = useCallback(
    async (commitMessage?: string): Promise<{ pushed: boolean; output: string }> => {
      if (!connectedGitHubRepo) {
        throw new Error('No GitHub repository is connected yet.');
      }
      setIsGitHubBusy(true);
      setGithubError(null);
      try {
        if (isDirty && activeFilePath) {
          await fs.writeFile(activeFilePath, activeContent);
          setIsDirty(false);
          await refreshAllIndexes();
        }

        const activeGit = gitRef.current;
        await activeGit.stageAll('/');
        const status = await activeGit.getStatus('/');
        const hasStaged = status.files.some((f) => f.staged);

        if (hasStaged) {
          const defaultMsg = `sync: workspace session ${new Date().toISOString().slice(0, 16).replace('T', ' ')}`;
          await activeGit.commit('/', commitMessage?.trim() || defaultMsg);
        }

        const postCommitStatus = await activeGit.getStatus('/');
        if (postCommitStatus.ahead === 0 && !hasStaged) {
          setHasLocalWorkspaceEdits(false);
          await refreshGitStatus(activeGit);
          return { pushed: false, output: 'Everything is already up-to-date on GitHub.' };
        }

        const res = await activeGit.push('/');
        setHasLocalWorkspaceEdits(false);
        await refreshGitStatus(activeGit);
        return { pushed: res.success, output: res.output };
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Failed to push to GitHub';
        setGithubError(msg);
        throw err;
      } finally {
        setIsGitHubBusy(false);
      }
    },
    [connectedGitHubRepo, isDirty, activeFilePath, activeContent, fs, refreshAllIndexes, refreshGitStatus]
  );

  const hasUnpushedChanges = useMemo(() => {
    if (isDirty) return true;
    if (connectedGitHubRepo) {
      return (gitStatus?.files.length ?? 0) > 0 || (gitStatus?.ahead ?? 0) > 0;
    }
    return hasLocalWorkspaceEdits;
  }, [isDirty, connectedGitHubRepo, gitStatus, hasLocalWorkspaceEdits]);

  const requestWorkspaceExit = useCallback(
    (onConfirmExit: () => void) => {
      if (hasUnpushedChanges) {
        pendingExitActionRef.current = onConfirmExit;
        setIsExitPushModalOpen(true);
        return;
      }
      onConfirmExit();
    },
    [hasUnpushedChanges]
  );

  const confirmExitWithoutPush = useCallback(() => {
    setIsExitPushModalOpen(false);
    const cb = pendingExitActionRef.current;
    pendingExitActionRef.current = null;
    cb?.();
  }, []);

  const completeExitAfterPush = useCallback(() => {
    setIsExitPushModalOpen(false);
    const cb = pendingExitActionRef.current;
    pendingExitActionRef.current = null;
    cb?.();
  }, []);

  // Warn user on browser tab/window close when there are unsaved or unpushed changes
  useEffect(() => {
    if (typeof window === 'undefined' || !hasUnpushedChanges) return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [hasUnpushedChanges]);

  const collabSnapshot = useMemo(() => {
    const mgr = collabRef.current;
    return {
      roomId: mgr?.roomId ?? null,
      peerName: mgr?.localPeer.name ?? 'Collaborator',
      peerColor: mgr?.localPeer.color ?? '#FF5B18',
      peers: mgr ? Array.from(mgr.peers.values()) : [],
      activity: mgr?.activity ?? [],
      wsStatus: mgr?.wsStatus ?? 'disconnected',
    };
  }, [collabVersion]);

  return (
    <WorkspaceContext.Provider
      value={{
        workspaceName,
        fsAdapter: fs,
        vaultKind,
        vaultLabel,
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
        activeCommitDetail,
        pullRequests,
        tags,
        activeDiff,
        activeConflict,
        isGitOpen,
        isTerminalOpen,
        activeBottomTab,
        isInspectorOpen,
        isSidebarOpen,
        toasts,
        confirmDialog,
        editorWidth,
        splitRatio,
        activeSidebarTab,
        pendingRefactor,
        isTemplatesModalOpen,
        isPluginsModalOpen,
        isBackupModalOpen,
        isGitHubModalOpen,
        isExitPushModalOpen,
        isVersionHistoryModalOpen,
        isShareModalOpen,
        isCommandPaletteOpen,
        collabRoomId: collabSnapshot.roomId,
        collabPeerName: collabSnapshot.peerName,
        collabPeerColor: collabSnapshot.peerColor,
        collabPeers: collabSnapshot.peers,
        collabActivity: collabSnapshot.activity,
        collabWsStatus: collabSnapshot.wsStatus,
        githubUser,
        githubRepos,
        connectedGitHubRepo,
        isGitHubBusy,
        githubError,
        oauthEnabled: oauthConfig.enabled,
        hasUnpushedChanges,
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
        setSplitRatio,
        setTheme,
        setSearchQuery,
        setActiveSidebarTab,
        setIsGitOpen,
        setIsTerminalOpen,
        setActiveBottomTab,
        openBottomTab,
        notify,
        dismissToast,
        confirmAction,
        resolveConfirmDialog,
        setIsInspectorOpen,
        setIsSidebarOpen,
        setEditorWidth,
        setIsTemplatesModalOpen,
        setIsPluginsModalOpen,
        setIsBackupModalOpen,
        setIsGitHubModalOpen,
        setIsExitPushModalOpen,
        setIsVersionHistoryModalOpen,
        setIsShareModalOpen,
        setIsCommandPaletteOpen,
        startCollabRoom,
        leaveCollabRoom,
        setCollabPeerName,
        updateLocalCursor,
        generateSnapshotShareUrl,
        generateLiveRoomUrl,
        openLocalFolder,
        switchToBrowserVault,
        importVaultFiles,
        resetSampleVault,
        pasteImageAsset,
        connectGitHubWithToken,
        startGitHubOAuthLogin,
        refreshGitHubRepos,
        createAndConnectGitHubRepo,
        selectGitHubRepo,
        disconnectGitHub,
        pushAllChangesToGitHub,
        requestWorkspaceExit,
        confirmExitWithoutPush,
        completeExitAfterPush,
        registerActiveCanvasApp,
        exportDocument,
        stageFile,
        unstageFile,
        stageAllFiles,
        unstageAllFiles,
        discardFile,
        discardAllChanges,
        commitChanges,
        loadDiff,
        createBranch,
        checkoutBranch,
        deleteBranch,
        fetchRemote,
        pushRemote,
        pullRemote,
        loadCommitDetails,
        rollbackToCommit,
        refreshPullRequests,
        createPullRequest,
        mergePullRequest,
        refreshTags,
        createTagOrRelease,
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
