import React, { useState, useEffect } from 'react';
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

export const AppContent: React.FC = () => {
  const {
    theme,
    setTheme,
    viewMode,
    activeFilePath,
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
              className="fixed inset-0 bg-black/60 backdrop-blur-xs"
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
              <div className="flex-1 flex flex-col items-center justify-center text-lne-text-muted text-sm select-none p-6 text-center">
                <div className="font-serif italic text-4xl font-normal text-lne-accent mb-3">
                  ln(e)
                </div>
                <p className="max-w-sm text-xs leading-relaxed">
                  No document selected. Choose a note from the explorer or click + to start formulating ideas.
                </p>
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
