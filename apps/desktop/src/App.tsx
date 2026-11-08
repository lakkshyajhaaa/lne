import React from 'react';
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

export const AppContent: React.FC = () => {
  const {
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

  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden bg-[#090d16] text-[#f8fafc] font-sans">
      <Header />

      <div className="flex-1 flex overflow-hidden">
        {/* Left Sidebar */}
        <Sidebar />

        {/* Center Main Canvas */}
        <main className="flex-1 flex flex-col overflow-hidden min-w-0">
          <TabBar />

          <div className="flex-1 flex overflow-hidden relative">
            {viewMode === 'graph' ? (
              <GraphView />
            ) : !activeFilePath ? (
              <div className="flex-1 flex flex-col items-center justify-center text-slate-500 text-sm select-none">
                <div className="font-serif italic text-3xl font-bold text-blue-500 mb-2">ln(e)</div>
                <p>No document selected. Choose a note from the sidebar or press + to create one.</p>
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
        {viewMode !== 'graph' && <InspectorPane />}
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
