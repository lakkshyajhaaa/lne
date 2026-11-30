import React, { useState, useRef, useEffect } from 'react';
import {
  Columns,
  Eye,
  Edit3,
  Network,
  Save,
  Download,
  GitBranch,
  Terminal,
  Sun,
  Moon,
  Check,
  Archive,
  Blocks,
  Globe,
  MoreHorizontal,
  FileText,
  List,
  PanelLeft,
  Image as ImageIcon,
  Github,
  LogOut,
  CloudUpload,
  CloudDownload,
  RefreshCw,
  History,
  Undo2,
  ChevronDown,
  Share2,
  Search,
  FolderOpen,
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext.js';
import { Wordmark } from './brand/Wordmark.js';

interface HeaderProps {
  onSwitchToWebsite?: () => void;
  onToggleMobileSidebar?: () => void;
  mobileSidebarOpen?: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  onSwitchToWebsite,
  onToggleMobileSidebar,
  mobileSidebarOpen = false,
}) => {
  const {
    activeDoc,
    activeFilePath,
    isDirty,
    viewMode,
    theme,
    gitStatus,
    isGitOpen,
    isTerminalOpen,
    activeBottomTab,
    isInspectorOpen,
    isSidebarOpen,
    setViewMode,
    setTheme,
    saveCurrentFile,
    exportDocument,
    setIsGitOpen,
    setIsTerminalOpen,
    openBottomTab,
    setIsInspectorOpen,
    setIsSidebarOpen,
    setIsBackupModalOpen,
    setIsPluginsModalOpen,
    setIsGitHubModalOpen,
    setIsVersionHistoryModalOpen,
    setIsShareModalOpen,
    setIsCommandPaletteOpen,
    openLocalFolder,
    collabRoomId,
    collabPeers,
    connectedGitHubRepo,
    githubUser,
    hasUnpushedChanges,
    isGitHubBusy,
    pushAllChangesToGitHub,
    pullRemote,
    fetchRemote,
    discardAllChanges,
    notify,
    confirmAction,
  } = useWorkspace();

  const [savedBadge, setSavedBadge] = useState(false);
  const [syncedBadge, setSyncedBadge] = useState(false);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const [syncMenuOpen, setSyncMenuOpen] = useState(false);
  const isCanvasFile = Boolean(activeFilePath?.endsWith('.lnecanvas'));
  const moreMenuRef = useRef<HTMLDivElement>(null);
  const syncMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (moreMenuRef.current && !moreMenuRef.current.contains(e.target as Node)) {
        setMoreMenuOpen(false);
      }
      if (syncMenuRef.current && !syncMenuRef.current.contains(e.target as Node)) {
        setSyncMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleOneClickSync = async () => {
    if (!connectedGitHubRepo) {
      setIsGitHubModalOpen(true);
      return;
    }
    try {
      const res = await pushAllChangesToGitHub();
      setSyncedBadge(true);
      notify(res.output || 'Synced to GitHub', 'success');
      setTimeout(() => setSyncedBadge(false), 1800);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Sync failed', 'error');
    }
  };

  const handleSave = async () => {
    await saveCurrentFile();
    setSavedBadge(true);
    setTimeout(() => setSavedBadge(false), 1500);
  };

  const handleToggleGitTab = () => {
    const isGitTabActive = (isGitOpen || isTerminalOpen) && (activeBottomTab === 'git' || activeBottomTab === 'history' || activeBottomTab === 'prs');
    if (isGitTabActive) {
      setIsGitOpen(false);
      setIsTerminalOpen(false);
    } else {
      openBottomTab('git');
    }
  };

  const handleToggleTerminalTab = () => {
    const isTerminalTabActive = (isGitOpen || isTerminalOpen) && (activeBottomTab === 'terminal' || activeBottomTab === 'diagnostics');
    if (isTerminalTabActive) {
      setIsGitOpen(false);
      setIsTerminalOpen(false);
    } else {
      openBottomTab('terminal');
    }
  };

  const currentDocTitle =
    activeDoc?.title ||
    (activeFilePath ? activeFilePath.split('/').pop()?.replace(/\.(md|markdown|lnecanvas)$/i, '') : 'No document selected');

  const segmentBtnClass = (active: boolean) =>
    `h-7 px-2 sm:px-2.5 rounded-[6px] text-[13px] font-medium flex items-center gap-1.5 whitespace-nowrap ws-transition ${
      active
        ? 'bg-[var(--ws-active-bg)] text-[var(--ws-active-text)]'
        : 'text-[var(--ws-text-secondary)] hover:text-[var(--ws-text-primary)] hover:bg-[var(--ws-raised)]/60'
    }`;

  const panelToggleClass = (active: boolean) =>
    `h-7 px-2 sm:px-2.5 rounded-[6px] text-[13px] font-medium flex items-center gap-1.5 whitespace-nowrap ws-transition ${
      active
        ? 'bg-[var(--ws-surface)] dark:bg-[var(--ws-raised)] text-[var(--ws-text-primary)] border border-[var(--ws-border-strong)] dark:border-white/15'
        : 'text-[var(--ws-text-secondary)] hover:text-[var(--ws-text-primary)] border border-transparent'
    }`;

  const isBottomOpen = isGitOpen || isTerminalOpen;
  const isGitActive = isBottomOpen && (activeBottomTab === 'git' || activeBottomTab === 'history' || activeBottomTab === 'prs');
  const isTerminalActive = isBottomOpen && (activeBottomTab === 'terminal' || activeBottomTab === 'diagnostics');

  return (
    <header className="h-14 border-b border-[var(--ws-border)] bg-[var(--ws-bg-deep)] flex items-center justify-between gap-2 sm:gap-4 px-3 sm:px-4 select-none z-30 ws-transition">
      {/* 1. Left: Explorer Toggle, Wordmark & Truncating Breadcrumb */}
      <div className="flex items-center gap-2 sm:gap-3 min-w-0 lg:flex-1">
        <button
          onClick={() => {
            if (typeof window !== 'undefined' && window.innerWidth < 768 && onToggleMobileSidebar) {
              onToggleMobileSidebar();
            } else {
              setIsSidebarOpen((prev) => !prev);
            }
          }}
          className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ws-transition ${
            (typeof window !== 'undefined' && window.innerWidth < 768 ? mobileSidebarOpen : isSidebarOpen)
              ? 'text-[var(--ws-text-primary)] bg-[var(--ws-raised)] border border-[var(--ws-border)]'
              : 'text-[var(--ws-text-muted)] hover:text-[var(--ws-text-primary)] hover:bg-[var(--ws-raised)]'
          }`}
          title={isSidebarOpen ? 'Collapse explorer (⌥B)' : 'Expand explorer (⌥B)'}
        >
          <PanelLeft className="w-4 h-4" strokeWidth={1.5} />
        </button>

        <Wordmark
          size="md"
          onClick={onSwitchToWebsite}
          className="shrink-0 cursor-pointer font-semibold text-[var(--ws-text-primary)]"
        />

        {activeFilePath && (
          <div className="hidden lg:flex items-center gap-2 min-w-0 text-[13px]">
            <span className="h-4 w-px bg-[var(--ws-border)] shrink-0" />
            <span className="text-[var(--ws-text-muted)] font-mono text-xs shrink-0">workspace</span>
            <span className="text-[var(--ws-text-muted)] shrink-0">/</span>
            <span className="text-[var(--ws-text-primary)] font-medium truncate">
              {currentDocTitle}
            </span>
            {isDirty && (
              <span
                className="w-1.5 h-1.5 rounded-full bg-[var(--ws-accent)] shrink-0"
                title="Unsaved changes"
              />
            )}
          </div>
        )}
      </div>

      {/* 2. Center: Mode Switcher */}
      <div className="flex items-center p-1 rounded-[10px] bg-[var(--ws-surface)] dark:bg-[#20201D] border border-[var(--ws-border)] gap-0.5 sm:gap-1 shrink-0">
        <button
          onClick={() => setViewMode('preview')}
          className={segmentBtnClass(viewMode === 'preview')}
          title={isCanvasFile ? 'Canvas view (⌘E / ⌥1)' : 'Preview mode (⌘E / ⌥1)'}
        >
          <Eye className="w-4 h-4" strokeWidth={1.5} />
          <span className="hidden sm:inline">{isCanvasFile ? 'Canvas' : 'Preview'}</span>
        </button>

        <button
          onClick={() => setViewMode('edit')}
          className={segmentBtnClass(viewMode === 'edit')}
          title={isCanvasFile ? 'Raw .lnecanvas JSON source (⌥2)' : 'Editor mode (⌥2)'}
        >
          <Edit3 className="w-4 h-4" strokeWidth={1.5} />
          <span className="hidden sm:inline">{isCanvasFile ? 'Source' : 'Editor'}</span>
        </button>

        <button
          onClick={() => setViewMode('split')}
          className={`hidden md:flex ${segmentBtnClass(viewMode === 'split')}`}
          title="Split view (⌥3)"
        >
          <Columns className="w-4 h-4" strokeWidth={1.5} />
          <span>Split</span>
        </button>

        <button
          onClick={() => setViewMode('graph')}
          className={segmentBtnClass(viewMode === 'graph')}
          title="Knowledge graph (⌥4)"
        >
          <Network className="w-4 h-4" strokeWidth={1.5} />
          <span className="hidden xl:inline">Graph</span>
        </button>
      </div>

      {/* 3. Right: Save, Panels, Sync & Utilities */}
      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        {/* Save */}
        <button
          onClick={handleSave}
          disabled={!isDirty && !savedBadge}
          className={`h-8 px-2.5 sm:px-3 rounded-lg text-[13px] font-medium flex items-center gap-1.5 border ws-transition active:scale-[0.98] ${
            savedBadge
              ? 'bg-[var(--ws-surface)] border-[var(--ws-border-strong)] text-[var(--ws-positive)]'
              : isDirty
              ? 'bg-[#FF5B18] border-transparent text-white hover:bg-[#E04B0E]'
              : 'bg-[var(--ws-surface)] dark:bg-[var(--ws-surface)] border-[var(--ws-border)] text-[var(--ws-text-muted)] opacity-60 cursor-not-allowed'
          }`}
          title="Save document (Ctrl+S)"
        >
          {savedBadge ? <Check className="w-4 h-4" strokeWidth={1.5} /> : <Save className="w-4 h-4" strokeWidth={1.5} />}
          <span className="hidden md:inline">{savedBadge ? 'Saved' : 'Save'}</span>
        </button>

        {/* Share & Live Collaboration */}
        <button
          onClick={() => setIsShareModalOpen(true)}
          className={`h-8 px-2 sm:px-2.5 rounded-lg border text-[13px] font-medium flex items-center gap-1.5 ws-transition ${
            collabRoomId
              ? 'bg-emerald-500/10 border-emerald-500/30 text-[var(--ws-positive)]'
              : 'bg-[var(--ws-surface)] dark:bg-[var(--ws-raised)] border-[var(--ws-border)] text-[var(--ws-text-primary)] hover:border-[var(--ws-border-strong)]'
          }`}
          title="Share & collaborate live"
        >
          <Share2 className="w-4 h-4" strokeWidth={1.5} />
          {collabRoomId ? (
            <span className="text-xs font-mono tabular-nums">{collabPeers.length + 1} live</span>
          ) : (
            <span className="hidden xl:inline">Share</span>
          )}
        </button>

        {/* Workspace Panels: Outline, Git, Terminal (hidden below md, available in overflow menu) */}
        <div className="hidden md:flex items-center p-1 rounded-[10px] bg-[var(--ws-surface)] dark:bg-[#20201D] border border-[var(--ws-border)] gap-1">
          {viewMode !== 'graph' && !isCanvasFile && (
            <button
              onClick={() => setIsInspectorOpen((prev) => !prev)}
              className={panelToggleClass(isInspectorOpen)}
              title="Toggle outline and backlinks (⌥O)"
            >
              <List className="w-4 h-4" strokeWidth={1.5} />
              <span className="hidden xl:inline">Outline</span>
            </button>
          )}

          <button
            onClick={handleToggleGitTab}
            className={panelToggleClass(isGitActive)}
            title="Toggle Git panel"
          >
            <GitBranch className="w-4 h-4" strokeWidth={1.5} />
            <span className="hidden lg:inline text-xs font-mono">{gitStatus?.currentBranch || 'main'}</span>
            {gitStatus?.files && gitStatus.files.length > 0 && (
              <span className="w-1.5 h-1.5 rounded-full bg-[#FF5B18]" />
            )}
          </button>

          <button
            onClick={handleToggleTerminalTab}
            className={panelToggleClass(isTerminalActive)}
            title="Toggle terminal (Ctrl+`)"
          >
            <Terminal className="w-4 h-4" strokeWidth={1.5} />
            <span className="hidden xl:inline">Terminal</span>
          </button>
        </div>

        {/* Unified GitHub Sync + History Dropdown (lg+) */}
        <div className="hidden lg:flex relative items-center h-8 rounded-lg border border-[var(--ws-border)] bg-[var(--ws-surface)] dark:bg-[var(--ws-raised)]" ref={syncMenuRef}>
          <button
            onClick={handleOneClickSync}
            disabled={isGitHubBusy}
            className={`h-full px-2.5 rounded-l-[7px] text-[13px] font-medium flex items-center gap-1.5 ws-transition ${
              syncedBadge
                ? 'text-[var(--ws-positive)]'
                : connectedGitHubRepo && hasUnpushedChanges
                ? 'bg-[var(--ws-accent)] text-white dark:text-[#0f0f10] hover:bg-[var(--ws-accent-hover)]'
                : 'text-[var(--ws-text-primary)] hover:bg-[var(--ws-bg)] dark:hover:bg-white/5'
            }`}
            title={
              connectedGitHubRepo
                ? 'Save and push changes to GitHub'
                : 'Connect GitHub repository'
            }
          >
            {syncedBadge ? (
              <Check className="w-4 h-4" strokeWidth={1.5} />
            ) : connectedGitHubRepo ? (
              <CloudUpload className="w-4 h-4" strokeWidth={1.5} />
            ) : (
              <Github className="w-4 h-4" strokeWidth={1.5} />
            )}
            <span className="hidden xl:inline">
              {syncedBadge ? 'Synced' : isGitHubBusy ? 'Syncing' : connectedGitHubRepo ? 'Sync' : 'GitHub'}
            </span>
          </button>

          <span className="h-4 w-px bg-[var(--ws-border)]" />

          <button
            onClick={() => setSyncMenuOpen((prev) => !prev)}
            className="h-full px-2 rounded-r-[7px] text-[var(--ws-text-secondary)] hover:text-[var(--ws-text-primary)] hover:bg-[var(--ws-bg)] dark:hover:bg-white/5 flex items-center gap-1 ws-transition"
            title="Sync options and version history"
          >
            <ChevronDown className="w-3.5 h-3.5" strokeWidth={1.5} />
          </button>

          {syncMenuOpen && (
            <div className="absolute right-0 top-full mt-2 w-64 rounded-xl bg-[var(--ws-surface)] border border-[var(--ws-border-strong)] shadow-[0_8px_24px_rgba(0,0,0,0.12)] dark:shadow-[0_12px_32px_rgba(0,0,0,0.45)] p-1.5 z-50 text-[13px]">
              <div className="px-2.5 py-1.5 text-xs text-[var(--ws-text-muted)] font-mono truncate">
                {connectedGitHubRepo
                  ? `${connectedGitHubRepo.owner}/${connectedGitHubRepo.repo}`
                  : githubUser
                  ? `@${githubUser.login}`
                  : 'Sync & history'}
              </div>

              <button
                onClick={() => {
                  setSyncMenuOpen(false);
                  handleOneClickSync();
                }}
                className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-[var(--ws-text-primary)] hover:bg-[var(--ws-raised)] ws-transition"
              >
                <div className="flex items-center gap-2">
                  <CloudUpload className="w-4 h-4 text-[var(--ws-text-secondary)]" strokeWidth={1.5} />
                  <span>Save & sync</span>
                </div>
                <span className="text-[11px] font-mono text-[var(--ws-text-muted)]">Push</span>
              </button>

              <button
                onClick={async () => {
                  setSyncMenuOpen(false);
                  try {
                    await pullRemote();
                    notify('Pulled latest changes', 'success');
                  } catch (err) {
                    notify(err instanceof Error ? err.message : 'Could not pull changes', 'error');
                  }
                }}
                className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-[var(--ws-text-primary)] hover:bg-[var(--ws-raised)] ws-transition"
              >
                <div className="flex items-center gap-2">
                  <CloudDownload className="w-4 h-4 text-[var(--ws-text-secondary)]" strokeWidth={1.5} />
                  <span>Pull latest</span>
                </div>
                <span className="text-[11px] font-mono text-[var(--ws-text-muted)]">
                  {gitStatus?.behind ? `${gitStatus.behind} behind` : 'Pull'}
                </span>
              </button>

              <button
                onClick={async () => {
                  setSyncMenuOpen(false);
                  try {
                    const res = await fetchRemote();
                    notify(
                      res.behind > 0
                        ? `${res.behind} update(s) available on GitHub`
                        : 'Workspace is up to date',
                      'info'
                    );
                  } catch (err) {
                    notify(err instanceof Error ? err.message : 'Could not check updates', 'error');
                  }
                }}
                className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-[var(--ws-text-primary)] hover:bg-[var(--ws-raised)] ws-transition"
              >
                <RefreshCw className="w-4 h-4 text-[var(--ws-text-secondary)]" strokeWidth={1.5} />
                <span>Check for updates</span>
              </button>

              <div className="my-1 h-px bg-[var(--ws-border)]" />

              <button
                onClick={() => {
                  setSyncMenuOpen(false);
                  setIsVersionHistoryModalOpen(true);
                }}
                className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-[var(--ws-text-primary)] hover:bg-[var(--ws-raised)] font-medium ws-transition"
              >
                <History className="w-4 h-4 text-[var(--ws-text-secondary)]" strokeWidth={1.5} />
                <span>Version history</span>
              </button>

              {hasUnpushedChanges && (
                <button
                  onClick={async () => {
                    setSyncMenuOpen(false);
                    const ok = await confirmAction({
                      title: 'Discard local changes',
                      message: 'Revert all unsaved local edits back to the last synced version?',
                      confirmLabel: 'Discard changes',
                      destructive: true,
                    });
                    if (ok) {
                      await discardAllChanges();
                      notify('Reverted unsaved local changes', 'info');
                    }
                  }}
                  className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-[var(--ws-negative)] hover:bg-[var(--ws-raised)] ws-transition"
                >
                  <Undo2 className="w-4 h-4" strokeWidth={1.5} />
                  <span>Discard local changes</span>
                </button>
              )}

              <div className="my-1 h-px bg-[var(--ws-border)]" />

              <button
                onClick={() => {
                  setSyncMenuOpen(false);
                  setIsGitHubModalOpen(true);
                }}
                className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-[var(--ws-text-primary)] hover:bg-[var(--ws-raised)] ws-transition"
              >
                <Github className="w-4 h-4 text-[var(--ws-text-secondary)]" strokeWidth={1.5} />
                <span>{connectedGitHubRepo ? 'Repository settings' : 'Connect GitHub'}</span>
              </button>

              <button
                onClick={() => {
                  setSyncMenuOpen(false);
                  openBottomTab('git');
                }}
                className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-[var(--ws-text-secondary)] hover:text-[var(--ws-text-primary)] hover:bg-[var(--ws-raised)] ws-transition"
              >
                <GitBranch className="w-4 h-4" strokeWidth={1.5} />
                <span>Open Git panel</span>
              </button>
            </div>
          )}
        </div>

        {/* Exit Workspace (lg+) */}
        {onSwitchToWebsite && (
          <button
            onClick={onSwitchToWebsite}
            className="hidden lg:flex h-8 px-2.5 rounded-lg border border-[var(--ws-border)] bg-[var(--ws-surface)] dark:bg-[var(--ws-raised)] text-[var(--ws-text-secondary)] hover:text-[var(--ws-text-primary)] text-[13px] font-medium items-center gap-1.5 ws-transition"
            title={hasUnpushedChanges ? 'Exit workspace (prompts to push to GitHub)' : 'Return to site'}
          >
            <LogOut className="w-4 h-4" strokeWidth={1.5} />
            <span className="hidden 2xl:inline">Exit</span>
          </button>
        )}

        {/* Overflow Menu */}
        <div className="relative" ref={moreMenuRef}>
          <button
            onClick={() => setMoreMenuOpen(!moreMenuOpen)}
            className="w-8 h-8 rounded-lg border border-[var(--ws-border)] bg-[var(--ws-surface)] dark:bg-[var(--ws-raised)] text-[var(--ws-text-secondary)] hover:text-[var(--ws-text-primary)] flex items-center justify-center ws-transition"
            title="More workspace tools"
          >
            <MoreHorizontal className="w-4 h-4" strokeWidth={1.5} />
          </button>

          {moreMenuOpen && (
            <div className="absolute right-0 top-full mt-2 w-60 rounded-xl bg-[var(--ws-surface)] border border-[var(--ws-border-strong)] shadow-[0_8px_24px_rgba(0,0,0,0.12)] dark:shadow-[0_12px_32px_rgba(0,0,0,0.45)] p-1.5 z-50 text-[13px] max-h-[80vh] overflow-y-auto">
              {/* Mobile/Small-Tablet Panel Toggles (< md) */}
              <div className="md:hidden">
                <div className="px-2.5 py-1.5 text-xs text-[var(--ws-text-muted)] font-medium">
                  Panels
                </div>
                {viewMode !== 'graph' && !isCanvasFile && (
                  <button
                    onClick={() => {
                      setIsInspectorOpen((prev) => !prev);
                      setMoreMenuOpen(false);
                    }}
                    className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-[var(--ws-text-primary)] hover:bg-[var(--ws-raised)] ws-transition"
                  >
                    <div className="flex items-center gap-2">
                      <List className="w-4 h-4 text-[var(--ws-text-secondary)]" strokeWidth={1.5} />
                      <span>Outline & links</span>
                    </div>
                    {isInspectorOpen && <Check className="w-3.5 h-3.5 text-[var(--ws-accent)]" strokeWidth={1.5} />}
                  </button>
                )}
                <button
                  onClick={() => {
                    handleToggleGitTab();
                    setMoreMenuOpen(false);
                  }}
                  className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-[var(--ws-text-primary)] hover:bg-[var(--ws-raised)] ws-transition"
                >
                  <div className="flex items-center gap-2">
                    <GitBranch className="w-4 h-4 text-[var(--ws-text-secondary)]" strokeWidth={1.5} />
                    <span>Git ({gitStatus?.currentBranch || 'main'})</span>
                  </div>
                  {isGitActive && <Check className="w-3.5 h-3.5 text-[var(--ws-accent)]" strokeWidth={1.5} />}
                </button>
                <button
                  onClick={() => {
                    handleToggleTerminalTab();
                    setMoreMenuOpen(false);
                  }}
                  className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-[var(--ws-text-primary)] hover:bg-[var(--ws-raised)] ws-transition"
                >
                  <div className="flex items-center gap-2">
                    <Terminal className="w-4 h-4 text-[var(--ws-text-secondary)]" strokeWidth={1.5} />
                    <span>Terminal</span>
                  </div>
                  {isTerminalActive && <Check className="w-3.5 h-3.5 text-[var(--ws-accent)]" strokeWidth={1.5} />}
                </button>
                <div className="my-1 h-px bg-[var(--ws-border)]" />
              </div>

              <div className="px-2.5 py-1.5 text-xs text-[var(--ws-text-muted)] font-medium">
                {isCanvasFile ? 'Export canvas' : 'Export'}
              </div>

              <button
                onClick={() => {
                  exportDocument('png');
                  setMoreMenuOpen(false);
                }}
                className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-[var(--ws-text-primary)] hover:bg-[var(--ws-raised)] ws-transition"
              >
                <div className="flex items-center gap-2">
                  <ImageIcon className="w-4 h-4 text-[var(--ws-text-secondary)]" strokeWidth={1.5} />
                  <span>Save as image</span>
                </div>
                <span className="text-[11px] text-[var(--ws-text-muted)] font-mono">{isCanvasFile ? 'PNG 2x' : 'PNG'}</span>
              </button>

              <button
                onClick={() => {
                  exportDocument('pdf');
                  setMoreMenuOpen(false);
                }}
                className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-[var(--ws-text-primary)] hover:bg-[var(--ws-raised)] ws-transition"
              >
                <div className="flex items-center gap-2">
                  <FileText className="w-4 h-4 text-[var(--ws-text-secondary)]" strokeWidth={1.5} />
                  <span>Save as PDF</span>
                </div>
                <span className="text-[11px] text-[var(--ws-text-muted)] font-mono">PDF</span>
              </button>

              {isCanvasFile ? (
                <>
                  <button
                    onClick={() => {
                      exportDocument('svg');
                      setMoreMenuOpen(false);
                    }}
                    className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-[var(--ws-text-primary)] hover:bg-[var(--ws-raised)] ws-transition"
                  >
                    <div className="flex items-center gap-2">
                      <Download className="w-4 h-4 text-[var(--ws-text-secondary)]" strokeWidth={1.5} />
                      <span>Save as SVG</span>
                    </div>
                    <span className="text-[11px] text-[var(--ws-text-muted)] font-mono">SVG</span>
                  </button>
                  <button
                    onClick={() => {
                      exportDocument('jpg');
                      setMoreMenuOpen(false);
                    }}
                    className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-[var(--ws-text-primary)] hover:bg-[var(--ws-raised)] ws-transition"
                  >
                    <div className="flex items-center gap-2">
                      <Download className="w-4 h-4 text-[var(--ws-text-secondary)]" strokeWidth={1.5} />
                      <span>Save as JPG</span>
                    </div>
                    <span className="text-[11px] text-[var(--ws-text-muted)] font-mono">JPG</span>
                  </button>
                  <button
                    onClick={() => {
                      exportDocument('webp');
                      setMoreMenuOpen(false);
                    }}
                    className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-[var(--ws-text-primary)] hover:bg-[var(--ws-raised)] ws-transition"
                  >
                    <div className="flex items-center gap-2">
                      <Download className="w-4 h-4 text-[var(--ws-text-secondary)]" strokeWidth={1.5} />
                      <span>Save as WebP</span>
                    </div>
                    <span className="text-[11px] text-[var(--ws-text-muted)] font-mono">WebP</span>
                  </button>
                </>
              ) : (
                <>
                  <button
                    onClick={() => {
                      exportDocument('html');
                      setMoreMenuOpen(false);
                    }}
                    className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-[var(--ws-text-primary)] hover:bg-[var(--ws-raised)] ws-transition"
                  >
                    <div className="flex items-center gap-2">
                      <Download className="w-4 h-4 text-[var(--ws-text-secondary)]" strokeWidth={1.5} />
                      <span>Export HTML</span>
                    </div>
                    <span className="text-[11px] text-[var(--ws-text-muted)] font-mono">HTML</span>
                  </button>
                  <button
                    onClick={() => {
                      exportDocument('md');
                      setMoreMenuOpen(false);
                    }}
                    className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-[var(--ws-text-primary)] hover:bg-[var(--ws-raised)] ws-transition"
                  >
                    <div className="flex items-center gap-2">
                      <FileText className="w-4 h-4 text-[var(--ws-text-secondary)]" strokeWidth={1.5} />
                      <span>Export Markdown</span>
                    </div>
                    <span className="text-[11px] text-[var(--ws-text-muted)] font-mono">.md</span>
                  </button>
                </>
              )}

              <div className="my-1 h-px bg-[var(--ws-border)]" />

              <div className="px-2.5 py-1.5 text-xs text-[var(--ws-text-muted)] font-medium">
                Workspace
              </div>
              <button
                onClick={() => {
                  setMoreMenuOpen(false);
                  setIsCommandPaletteOpen(true);
                }}
                className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-[var(--ws-text-primary)] hover:bg-[var(--ws-raised)] ws-transition"
              >
                <div className="flex items-center gap-2">
                  <Search className="w-4 h-4 text-[var(--ws-text-secondary)]" strokeWidth={1.5} />
                  <span>Command palette</span>
                </div>
                <span className="text-[11px] font-mono text-[var(--ws-text-muted)]">⌘K</span>
              </button>
              <button
                onClick={() => {
                  setMoreMenuOpen(false);
                  openLocalFolder();
                }}
                className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-[var(--ws-text-primary)] hover:bg-[var(--ws-raised)] ws-transition"
              >
                <FolderOpen className="w-4 h-4 text-[var(--ws-text-secondary)]" strokeWidth={1.5} />
                <span>Open local folder</span>
              </button>
              <button
                onClick={() => {
                  setMoreMenuOpen(false);
                  setIsShareModalOpen(true);
                }}
                className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-[var(--ws-text-primary)] hover:bg-[var(--ws-raised)] ws-transition"
              >
                <Share2 className="w-4 h-4 text-[var(--ws-text-secondary)]" strokeWidth={1.5} />
                <span>Share & collaborate</span>
              </button>
              <button
                onClick={() => {
                  setIsVersionHistoryModalOpen(true);
                  setMoreMenuOpen(false);
                }}
                className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-[var(--ws-text-primary)] hover:bg-[var(--ws-raised)] ws-transition"
              >
                <History className="w-4 h-4 text-[var(--ws-text-secondary)]" strokeWidth={1.5} />
                <span>Version history</span>
              </button>
              <button
                onClick={() => {
                  setIsGitHubModalOpen(true);
                  setMoreMenuOpen(false);
                }}
                className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-[var(--ws-text-primary)] hover:bg-[var(--ws-raised)] ws-transition"
              >
                <Github className="w-4 h-4 text-[var(--ws-text-secondary)]" strokeWidth={1.5} />
                <span>GitHub sync</span>
              </button>
              <button
                onClick={() => {
                  setIsBackupModalOpen(true);
                  setMoreMenuOpen(false);
                }}
                className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-[var(--ws-text-primary)] hover:bg-[var(--ws-raised)] ws-transition"
              >
                <Archive className="w-4 h-4 text-[var(--ws-text-secondary)]" strokeWidth={1.5} />
                <span>Backups & snapshots</span>
              </button>
              <button
                onClick={() => {
                  setIsPluginsModalOpen(true);
                  setMoreMenuOpen(false);
                }}
                className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-[var(--ws-text-primary)] hover:bg-[var(--ws-raised)] ws-transition"
              >
                <Blocks className="w-4 h-4 text-[var(--ws-text-secondary)]" strokeWidth={1.5} />
                <span>Plugins</span>
              </button>

              {onSwitchToWebsite && (
                <>
                  <div className="my-1 h-px bg-[var(--ws-border)]" />
                  <button
                    onClick={() => {
                      onSwitchToWebsite();
                      setMoreMenuOpen(false);
                    }}
                    className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-[var(--ws-accent)] font-medium hover:bg-[var(--ws-raised)] ws-transition"
                  >
                    <Globe className="w-4 h-4" strokeWidth={1.5} />
                    <span>Return to site</span>
                  </button>
                </>
              )}
            </div>
          )}
        </div>

        {/* Theme Toggle */}
        <button
          onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
          className="w-8 h-8 rounded-lg border border-[var(--ws-border)] bg-[var(--ws-raised)] text-[var(--ws-text-primary)] flex items-center justify-center ws-transition active:scale-[0.98]"
          title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
        >
          {theme === 'dark' ? <Sun className="w-4 h-4 text-[#FFCA08]" strokeWidth={1.5} /> : <Moon className="w-4 h-4 text-[#171717]" strokeWidth={1.5} />}
        </button>
      </div>
    </header>
  );
};
