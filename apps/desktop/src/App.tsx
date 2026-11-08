import React, { useState, useEffect } from 'react';
import { Plus, Sparkles, Network, Command } from 'lucide-react';
import { useWorkspace } from './context/WorkspaceContext.js';
import { Header } from './components/Header.js';
import { Sidebar } from './components/Sidebar.js';
import { TabBar } from './components/TabBar.js';
import { EditorPane } from './components/EditorPane.js';
import { PreviewPane } from './components/PreviewPane.js';
import { InspectorPane } from './components/InspectorPane.js';
import { BottomPanel } from './components/BottomPanel.js';
import { GraphView } from './components/GraphView.js';
import { RefactorModal } from './components/RefactorModal.js';
import { TemplatesModal } from './components/TemplatesModal.js';
import { ConflictModal } from './components/ConflictModal.js';
import { BackupModal } from './components/BackupModal.js';
import { PluginsModal } from './components/PluginsModal.js';
import { WebsiteView } from './components/website/WebsiteView.js';
import { Wordmark } from './components/brand/Wordmark.js';

export const AppContent: React.FC = () => {
  const {
    theme,
    setTheme,
    viewMode,
    setViewMode,
    activeFilePath,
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
    activeConflict,
    resolveActiveConflict,
    pluginHost,
  } = useWorkspace();

  // Primary navigation view: 'website' (flagship digital experience) or 'workspace' (application)
  const [currentView, setCurrentView] = useState<'website' | 'workspace'>(() => {
    if (typeof window !== 'undefined' && window.location.hash === '#/workspace') {
      return 'workspace';
    }
    return 'website';
  });

  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  // Sync theme with document class
  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);

  // Sync hash routing
  useEffect(() => {
    const onHashChange = () => {
      if (window.location.hash === '#/workspace') {
        setCurrentView('workspace');
      } else {
        setCurrentView('website');
      }
    };

    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigateToWorkspace = () => {
    window.location.hash = '#/workspace';
    setCurrentView('workspace');
  };

  const navigateToWebsite = () => {
    window.location.hash = '#/';
    setCurrentView('website');
  };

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
    <div className="flex flex-col h-screen w-screen overflow-hidden bg-lne-paper text-lne-text font-sans transition-colors duration-200">
      {/* Workspace Header */}
      <Header
        onSwitchToWebsite={navigateToWebsite}
        onToggleMobileSidebar={() => setMobileSidebarOpen(!mobileSidebarOpen)}
      />

      <div className="flex-1 flex overflow-hidden relative">
        {/* Left Sidebar (Desktop) */}
        <div className="hidden md:flex shrink-0">
          <Sidebar />
        </div>

        {/* Left Sidebar (Mobile Drawer) */}
        {mobileSidebarOpen && (
          <div className="md:hidden fixed inset-0 z-40 flex">
            <div
              className="fixed inset-0 bg-brand-ink/50 backdrop-blur-sm"
              onClick={() => setMobileSidebarOpen(false)}
            />
            <div className="relative z-50 h-full">
              <Sidebar
                isOpen={true}
                onClose={() => setMobileSidebarOpen(false)}
              />
            </div>
          </div>
        )}

        {/* Center Main Canvas */}
        <main className="flex-1 flex flex-col overflow-hidden min-w-0 bg-lne-surface">
          <TabBar />

          <div className="flex-1 flex overflow-hidden relative">
            {viewMode === 'graph' ? (
              <GraphView />
            ) : !activeFilePath ? (
              <div className="flex-1 flex flex-col items-center justify-center p-8 text-center select-none bg-brand-butter-soft/30 dark:bg-lne-surface overflow-y-auto">
                <div className="max-w-md flex flex-col items-center">
                  <div className="p-3 rounded-2xl bg-brand-butter dark:bg-lne-elevated mb-5 shadow-tactile-sm">
                    <Wordmark size="xl" showAnnotation />
                  </div>

                  <h2 className="font-serif text-3xl font-normal text-lne-text mb-2">
                    A space for ideas to take shape.
                  </h2>
                  <p className="text-xs sm:text-sm text-lne-text-secondary leading-relaxed mb-8 font-light">
                    Select a note from the left explorer, or create a new formulation below to begin drafting.
                  </p>

                  {/* Tactile Quick Action Cards */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full mb-8">
                    <button
                      onClick={() => createFile('/', 'Untitled Note.md')}
                      className="p-4 rounded-xl bg-lne-surface border border-lne-border hover:border-lne-accent text-left transition-all shadow-tactile-sm group"
                    >
                      <div className="flex items-center gap-2 font-medium text-xs text-lne-text group-hover:text-brand-coral mb-1">
                        <Plus className="w-4 h-4 text-brand-coral" />
                        <span>Blank Formulation</span>
                      </div>
                      <p className="text-[11px] text-lne-text-secondary">
                        Start writing immediately in plain CommonMark.
                      </p>
                    </button>

                    <button
                      onClick={() => setIsTemplatesModalOpen(true)}
                      className="p-4 rounded-xl bg-lne-surface border border-lne-border hover:border-lne-accent text-left transition-all shadow-tactile-sm group"
                    >
                      <div className="flex items-center gap-2 font-medium text-xs text-lne-text group-hover:text-brand-coral mb-1">
                        <Sparkles className="w-4 h-4 text-brand-lemon" />
                        <span>Use a Template</span>
                      </div>
                      <p className="text-[11px] text-lne-text-secondary">
                        Choose Tech Spec, CS Lecture, or Dev Log.
                      </p>
                    </button>
                  </div>

                  {/* Knowledge Graph Hint */}
                  <div className="flex items-center gap-3 text-xs text-lne-text-muted font-mono">
                    <button
                      onClick={() => setViewMode('graph')}
                      className="flex items-center gap-1.5 hover:text-brand-coral transition-colors"
                    >
                      <Network className="w-3.5 h-3.5" />
                      <span>Explore Knowledge Graph</span>
                    </button>
                    <span>•</span>
                    <span className="flex items-center gap-1">
                      <Command className="w-3 h-3" />
                      <span>Ctrl+S to save</span>
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <>
                {(viewMode === 'edit' || viewMode === 'split') && <EditorPane />}
                {(viewMode === 'preview' || viewMode === 'split') && <PreviewPane />}
              </>
            )}
          </div>

          {/* Bottom Panel (Terminal / Git / Diagnostics) */}
          <BottomPanel />
        </main>

        {/* Right Inspector Sidebar (Outline, Backlinks, Frontmatter properties) */}
        {viewMode !== 'graph' && (
          <div className="hidden lg:flex shrink-0">
            <InspectorPane />
          </div>
        )}
      </div>

      {/* Wikilink Rename Refactoring Confirmation Modal */}
      <RefactorModal
        isOpen={Boolean(pendingRefactor)}
        preview={pendingRefactor?.preview || null}
        onConfirmRefactor={confirmPendingRefactor}
        onSkipRefactor={skipPendingRefactor}
        onCancel={cancelPendingRefactor}
      />

      {/* Note Creation from Templates Modal */}
      <TemplatesModal
        isOpen={isTemplatesModalOpen}
        onClose={() => setIsTemplatesModalOpen(false)}
      />

      {/* External Disk Modification Conflict Modal */}
      <ConflictModal
        conflict={activeConflict}
        onResolve={resolveActiveConflict}
      />

      {/* Workspace Snapshots & Backups Modal */}
      <BackupModal
        isOpen={isBackupModalOpen}
        onClose={() => setIsBackupModalOpen(false)}
      />

      {/* Plugins & Sandboxed Extensions Modal */}
      <PluginsModal
        isOpen={isPluginsModalOpen}
        onClose={() => setIsPluginsModalOpen(false)}
        pluginHost={pluginHost}
      />
    </div>
  );
};
