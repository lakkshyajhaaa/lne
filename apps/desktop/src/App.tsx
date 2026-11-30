import React, { useState, useEffect } from 'react';
import { Plus, LayoutTemplate, Network, Command, PenTool } from 'lucide-react';
import { useWorkspace } from './context/WorkspaceContext.js';
import { Header } from './components/Header.js';
import { Sidebar } from './components/Sidebar.js';
import { TabBar } from './components/TabBar.js';
import { EditorPane } from './components/EditorPane.js';
import { PreviewPane } from './components/PreviewPane.js';
import { SplitView } from './components/SplitView.js';
import { CanvasWorkspace } from './components/canvas/CanvasWorkspace.js';
import { InspectorPane } from './components/InspectorPane.js';
import { BottomPanel } from './components/BottomPanel.js';
import { GraphView } from './components/GraphView.js';
import { RefactorModal } from './components/RefactorModal.js';
import { TemplatesModal } from './components/TemplatesModal.js';
import { ConflictModal } from './components/ConflictModal.js';
import { BackupModal } from './components/BackupModal.js';
import { PluginsModal } from './components/PluginsModal.js';
import { GitHubModal } from './components/GitHubModal.js';
import { ExitPushModal } from './components/ExitPushModal.js';
import { VersionHistoryModal } from './components/VersionHistoryModal.js';
import { CommandPalette } from './components/CommandPalette.js';
import { ShareModal } from './components/ShareModal.js';
import { WorkspaceNotifications } from './components/WorkspaceNotifications.js';
import { WebsiteView } from './components/website/WebsiteView.js';
import { Wordmark } from './components/brand/Wordmark.js';

export const AppContent: React.FC = () => {
  const {
    theme,
    setTheme,
    viewMode,
    setViewMode,
    activeFilePath,
    isSidebarOpen,
    setIsSidebarOpen,
    isInspectorOpen,
    setIsInspectorOpen,
    isTerminalOpen,
    setIsTerminalOpen,
    setActiveBottomTab,
    saveCurrentFile,
    notify,
    createFile,
    pendingRefactor,
    confirmPendingRefactor,
    skipPendingRefactor,
    cancelPendingRefactor,
    isTemplatesModalOpen,
    setIsTemplatesModalOpen,
    isBackupModalOpen,
    setIsBackupModalOpen,
    isPluginsModalOpen,
    setIsPluginsModalOpen,
    isGitHubModalOpen,
    setIsGitHubModalOpen,
    isExitPushModalOpen,
    setIsExitPushModalOpen,
    isVersionHistoryModalOpen,
    setIsVersionHistoryModalOpen,
    isShareModalOpen,
    setIsShareModalOpen,
    isCommandPaletteOpen,
    setIsCommandPaletteOpen,
    importVaultFiles,
    requestWorkspaceExit,
    activeConflict,
    resolveActiveConflict,
    pluginHost,
  } = useWorkspace();

  const [currentView, setCurrentView] = useState<'website' | 'workspace'>(() => {
    if (typeof window !== 'undefined' && window.location.hash.startsWith('#/workspace')) {
      return 'workspace';
    }
    return 'website';
  });

  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);

  useEffect(() => {
    const onHashChange = () => {
      if (window.location.hash.startsWith('#/workspace')) {
        setCurrentView('workspace');
      } else {
        setCurrentView('website');
      }
    };

    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // Global workspace keyboard shortcuts
  useEffect(() => {
    if (currentView !== 'workspace') return;

    const onKeyDown = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey;
      const key = e.key.toLowerCase();

      if (e.key === 'Escape') {
        if (isCommandPaletteOpen) setIsCommandPaletteOpen(false);
        else if (isShareModalOpen) setIsShareModalOpen(false);
        else if (isTemplatesModalOpen) setIsTemplatesModalOpen(false);
        else if (isBackupModalOpen) setIsBackupModalOpen(false);
        else if (isPluginsModalOpen) setIsPluginsModalOpen(false);
        else if (isGitHubModalOpen) setIsGitHubModalOpen(false);
        else if (isVersionHistoryModalOpen) setIsVersionHistoryModalOpen(false);
        else if (isExitPushModalOpen) setIsExitPushModalOpen(false);
        else if (pendingRefactor) cancelPendingRefactor();
        else if (mobileSidebarOpen) setMobileSidebarOpen(false);
        else if (typeof window !== 'undefined' && window.innerWidth < 1024 && isInspectorOpen) {
          setIsInspectorOpen(false);
        }
        return;
      }

      if (mod && key === 'k') {
        e.preventDefault();
        setIsCommandPaletteOpen((prev) => !prev);
        return;
      }

      if (mod && key === 's') {
        e.preventDefault();
        if (activeFilePath) {
          saveCurrentFile().then(() => notify('Saved', 'success'));
        }
        return;
      }

      if (mod && key === 'e') {
        if (activeFilePath) {
          e.preventDefault();
          setViewMode(viewMode === 'edit' ? 'preview' : 'edit');
        }
        return;
      }

      if (e.ctrlKey && e.key === '`') {
        e.preventDefault();
        if (!isTerminalOpen) {
          setActiveBottomTab('terminal');
          setIsTerminalOpen(true);
        } else {
          setIsTerminalOpen(false);
        }
        return;
      }

      if (e.altKey && !mod) {
        if (key === 'b') {
          e.preventDefault();
          if (typeof window !== 'undefined' && window.innerWidth < 768) {
            setMobileSidebarOpen((prev) => !prev);
          } else {
            setIsSidebarOpen((prev) => !prev);
          }
        } else if (key === 'o') {
          e.preventDefault();
          setIsInspectorOpen((prev) => !prev);
        } else if (e.key === '1') {
          e.preventDefault();
          setViewMode('preview');
        } else if (e.key === '2') {
          e.preventDefault();
          setViewMode('edit');
        } else if (e.key === '3') {
          e.preventDefault();
          setViewMode('split');
        } else if (e.key === '4') {
          e.preventDefault();
          setViewMode('graph');
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    currentView,
    activeFilePath,
    viewMode,
    isTerminalOpen,
    isInspectorOpen,
    mobileSidebarOpen,
    isTemplatesModalOpen,
    isBackupModalOpen,
    isPluginsModalOpen,
    isGitHubModalOpen,
    isVersionHistoryModalOpen,
    isExitPushModalOpen,
    pendingRefactor,
    saveCurrentFile,
    notify,
    setViewMode,
    setIsSidebarOpen,
    setIsInspectorOpen,
    setIsTerminalOpen,
    setActiveBottomTab,
    setIsTemplatesModalOpen,
    setIsBackupModalOpen,
    setIsPluginsModalOpen,
    setIsGitHubModalOpen,
    setIsVersionHistoryModalOpen,
    setIsExitPushModalOpen,
    cancelPendingRefactor,
  ]);

  const navigateToWorkspace = () => {
    window.location.hash = '#/workspace';
    setCurrentView('workspace');
  };

  const navigateToWebsite = () => {
    requestWorkspaceExit(() => {
      window.location.hash = '#/';
      setCurrentView('website');
    });
  };

  const isCanvasFile = Boolean(activeFilePath?.endsWith('.lnecanvas'));
  const showInspector = isInspectorOpen && viewMode !== 'graph' && !isCanvasFile;

  if (currentView === 'website') {
    return (
      <WebsiteView
        onLaunchWorkspace={navigateToWorkspace}
        theme={theme}
        onToggleTheme={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
      />
    );
  }

  return (
    <div
      className="lne-workspace flex flex-col h-screen w-screen overflow-hidden bg-[var(--ws-bg)] text-[var(--ws-text-primary)] font-sans transition-colors duration-150"
      onDragOver={(e) => {
        if (e.dataTransfer?.types?.includes('Files')) {
          e.preventDefault();
        }
      }}
      onDrop={(e) => {
        const files = e.dataTransfer?.files;
        if (files && files.length > 0 && Array.from(files).some((f) => !f.type.startsWith('image/') || !activeFilePath?.endsWith('.md'))) {
          e.preventDefault();
          importVaultFiles(files);
        }
      }}
    >
      <Header
        onSwitchToWebsite={navigateToWebsite}
        onToggleMobileSidebar={() => {
          setMobileSidebarOpen((prev) => {
            const next = !prev;
            if (next && typeof window !== 'undefined' && window.innerWidth < 1024) {
              setIsInspectorOpen(false);
            }
            return next;
          });
        }}
        mobileSidebarOpen={mobileSidebarOpen}
      />

      <div className="flex-1 flex overflow-hidden relative">
        {/* Left Sidebar (Desktop md+) */}
        <div className="hidden md:flex shrink-0">
          <Sidebar isOpen={isSidebarOpen} />
        </div>

        {/* Left Sidebar (Mobile Drawer < md) */}
        {mobileSidebarOpen && (
          <div className="md:hidden fixed inset-0 z-40 flex">
            <div
              className="fixed inset-0 bg-black/50"
              onClick={() => setMobileSidebarOpen(false)}
            />
            <div className="relative z-50 h-full flex max-w-[85vw]">
              <Sidebar
                isOpen={true}
                onClose={() => setMobileSidebarOpen(false)}
              />
            </div>
          </div>
        )}

        {/* Center Main Canvas */}
        <main className="flex-1 flex flex-col overflow-hidden min-w-0 bg-[var(--ws-surface)]">
          <TabBar />

          <div className="flex-1 flex overflow-hidden relative">
            {viewMode === 'graph' ? (
              <GraphView />
            ) : !activeFilePath ? (
              <div className="flex-1 flex flex-col items-center justify-center p-6 sm:p-8 text-center select-none bg-[var(--ws-surface)] overflow-y-auto">
                <div className="max-w-lg w-full flex flex-col items-center">
                  <div className="mb-4 text-[var(--ws-text-primary)]">
                    <Wordmark size="xl" />
                  </div>

                  <h2 className="text-2xl font-medium tracking-tight text-[var(--ws-text-primary)] mb-2">
                    No note open
                  </h2>
                  <p className="text-sm text-[var(--ws-text-secondary)] leading-relaxed mb-8">
                    Select a document from the explorer or create one below
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 w-full mb-8">
                    <button
                      onClick={() => createFile('/', 'Untitled Note.md')}
                      className="p-4 rounded-xl bg-[var(--ws-bg)] border border-[var(--ws-border)] hover:border-[var(--ws-border-strong)] hover:bg-[var(--ws-raised)] text-left ws-transition group"
                    >
                      <div className="flex items-center gap-2 font-medium text-[13px] text-[var(--ws-text-primary)] mb-1">
                        <Plus className="w-4 h-4 text-[var(--ws-text-secondary)] group-hover:text-[var(--ws-accent)] ws-transition" strokeWidth={1.5} />
                        <span>New note</span>
                      </div>
                      <p className="text-xs text-[var(--ws-text-muted)]">
                        Plain CommonMark with math
                      </p>
                    </button>

                    <button
                      onClick={() => createFile('/', 'Untitled Canvas.lnecanvas')}
                      className="p-4 rounded-xl bg-[var(--ws-bg)] border border-[var(--ws-border)] hover:border-[var(--ws-border-strong)] hover:bg-[var(--ws-raised)] text-left ws-transition group"
                    >
                      <div className="flex items-center gap-2 font-medium text-[13px] text-[var(--ws-text-primary)] mb-1">
                        <PenTool className="w-4 h-4 text-[var(--ws-text-secondary)] group-hover:text-[var(--ws-accent)] ws-transition" strokeWidth={1.5} />
                        <span>New canvas</span>
                      </div>
                      <p className="text-xs text-[var(--ws-text-muted)]">
                        Vector sketches and diagrams
                      </p>
                    </button>

                    <button
                      onClick={() => setIsTemplatesModalOpen(true)}
                      className="p-4 rounded-xl bg-[var(--ws-bg)] border border-[var(--ws-border)] hover:border-[var(--ws-border-strong)] hover:bg-[var(--ws-raised)] text-left ws-transition group"
                    >
                      <div className="flex items-center gap-2 font-medium text-[13px] text-[var(--ws-text-primary)] mb-1">
                        <LayoutTemplate className="w-4 h-4 text-[var(--ws-text-secondary)] group-hover:text-[var(--ws-accent)] ws-transition" strokeWidth={1.5} />
                        <span>From template</span>
                      </div>
                      <p className="text-xs text-[var(--ws-text-muted)]">
                        Tech spec or lecture note
                      </p>
                    </button>
                  </div>

                  <div className="flex items-center gap-4 text-xs text-[var(--ws-text-muted)] font-mono">
                    <button
                      onClick={() => setViewMode('graph')}
                      className="flex items-center gap-2 hover:text-[var(--ws-text-primary)] ws-transition"
                    >
                      <Network className="w-4 h-4" strokeWidth={1.5} />
                      <span>Knowledge graph</span>
                    </button>
                    <span className="text-[var(--ws-border-strong)]">/</span>
                    <span className="flex items-center gap-1.5">
                      <kbd className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-[var(--ws-raised)] border border-[var(--ws-border)] text-[11px] text-[var(--ws-text-secondary)]">
                        <Command className="w-3 h-3" strokeWidth={1.5} />S
                      </kbd>
                      <span>Save</span>
                    </span>
                  </div>
                </div>
              </div>
            ) : viewMode === 'split' ? (
              <SplitView />
            ) : viewMode === 'edit' ? (
              <EditorPane />
            ) : isCanvasFile ? (
              <CanvasWorkspace />
            ) : (
              <PreviewPane />
            )}
          </div>

          {/* Bottom Panel (Terminal / Git / Diagnostics) */}
          <BottomPanel />
        </main>

        {/* Right Inspector Sidebar (Desktop lg+) */}
        {showInspector && (
          <div className="hidden lg:flex shrink-0">
            <InspectorPane />
          </div>
        )}

        {/* Right Inspector Drawer (Mobile & Tablet < lg) */}
        {showInspector && (
          <div className="lg:hidden fixed inset-0 z-40 flex justify-end">
            <div
              className="fixed inset-0 bg-black/50"
              onClick={() => setIsInspectorOpen(false)}
            />
            <div className="relative z-50 h-full flex max-w-[85vw]">
              <InspectorPane onClose={() => setIsInspectorOpen(false)} />
            </div>
          </div>
        )}
      </div>

      <RefactorModal
        isOpen={Boolean(pendingRefactor)}
        preview={pendingRefactor?.preview || null}
        onConfirmRefactor={confirmPendingRefactor}
        onSkipRefactor={skipPendingRefactor}
        onCancel={cancelPendingRefactor}
      />

      <TemplatesModal
        isOpen={isTemplatesModalOpen}
        onClose={() => setIsTemplatesModalOpen(false)}
      />

      <ConflictModal
        conflict={activeConflict}
        onResolve={resolveActiveConflict}
      />

      <BackupModal
        isOpen={isBackupModalOpen}
        onClose={() => setIsBackupModalOpen(false)}
      />

      <PluginsModal
        isOpen={isPluginsModalOpen}
        onClose={() => setIsPluginsModalOpen(false)}
        pluginHost={pluginHost}
      />

      <GitHubModal
        isOpen={isGitHubModalOpen}
        onClose={() => setIsGitHubModalOpen(false)}
      />

      <VersionHistoryModal
        isOpen={isVersionHistoryModalOpen}
        onClose={() => setIsVersionHistoryModalOpen(false)}
      />

      <ExitPushModal />
      <CommandPalette />
      <ShareModal />
      <WorkspaceNotifications />
    </div>
  );
};
