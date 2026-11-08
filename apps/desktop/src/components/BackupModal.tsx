import React, { useEffect, useState } from 'react';
import { Archive, X, RotateCcw, Plus, Check } from 'lucide-react';
import { BackupManager, BackupMetadata } from '../sync/backup-manager.js';
import { useWorkspace } from '../context/WorkspaceContext.js';

interface BackupModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const BackupModal: React.FC<BackupModalProps> = ({ isOpen, onClose }) => {
  const { fsAdapter, refreshAllIndexes } = useWorkspace();
  const [backups, setBackups] = useState<BackupMetadata[]>([]);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  useEffect(() => {
    if (isOpen && fsAdapter) {
      loadBackups();
    }
  }, [isOpen, fsAdapter]);

  const loadBackups = async () => {
    try {
      const list = await BackupManager.listBackups(fsAdapter);
      setBackups(list);
    } catch (e: any) {
      console.error(e);
    }
  };

  if (!isOpen) return null;

  const handleCreateBackup = async () => {
    setIsProcessing(true);
    setFeedback(null);
    try {
      const snap = await BackupManager.createBackup(fsAdapter);
      await loadBackups();
      setFeedback(`Backup snapshot created with ${snap.noteCount} notes.`);
    } catch (err: any) {
      setFeedback(`Backup error: ${err.message}`);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleRestore = async (backupFilePath: string) => {
    if (!confirm('Restoring this backup will replace current workspace files. Proceed?')) {
      return;
    }
    setIsProcessing(true);
    setFeedback(null);
    try {
      const { restoredCount } = await BackupManager.restoreBackup(fsAdapter, backupFilePath);
      await refreshAllIndexes();
      setFeedback(`Successfully restored ${restoredCount} files from backup.`);
    } catch (err: any) {
      setFeedback(`Restore error: ${err.message}`);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-brand-ink/60 dark:bg-black/75 backdrop-blur-md flex items-center justify-center p-4 sm:p-6 transition-colors duration-200">
      <div className="w-full max-w-xl bg-lne-surface border border-lne-border rounded-2xl shadow-tactile-lg flex flex-col overflow-hidden text-xs animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-lne-border bg-lne-paper/80">
          <div className="flex items-center gap-2.5 text-lne-text font-semibold text-sm">
            <Archive className="w-4 h-4 text-brand-coral" />
            <span className="font-serif text-lg font-normal">Workspace Snapshots & Backups</span>
          </div>
          <button onClick={onClose} className="p-1.5 hover:bg-lne-elevated text-lne-text-muted hover:text-lne-text rounded-lg transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 flex flex-col gap-4 bg-lne-surface">
          <div className="flex items-center justify-between gap-4 p-3.5 bg-lne-paper rounded-xl border border-lne-border">
            <span className="text-lne-text-secondary text-xs leading-relaxed font-sans">
              Snapshots are stored as JSON archive snapshots in <code className="text-brand-coral font-mono text-[11px]">.lne/backups</code>.
            </span>
            <button
              onClick={handleCreateBackup}
              disabled={isProcessing}
              className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-lne-accent hover:bg-lne-accent-hover text-white font-medium transition-all shrink-0 shadow-tactile-sm"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create Snapshot</span>
            </button>
          </div>

          {feedback && (
            <div className="p-3 rounded-xl bg-brand-powder/40 dark:bg-lne-elevated border border-lne-border text-brand-coral font-mono text-xs shadow-tactile-sm">
              {feedback}
            </div>
          )}

          {/* Backup List */}
          <div className="flex flex-col gap-2.5 max-h-60 overflow-y-auto pr-1">
            <div className="text-[11px] font-semibold text-lne-text-muted uppercase tracking-wider mb-0.5 font-mono">
              Available Snapshots ({backups.length})
            </div>
            {backups.length > 0 ? (
              backups.map((b) => (
                <div
                  key={b.id}
                  className="p-3.5 rounded-xl bg-lne-paper border border-lne-border flex items-center justify-between gap-3 shadow-tactile-sm"
                >
                  <div>
                    <div className="font-semibold text-lne-text text-xs font-sans">
                      Snapshot {new Date(b.timestamp).toLocaleString()}
                    </div>
                    <div className="text-[11px] font-mono text-lne-text-muted mt-0.5">
                      {b.noteCount} notes • {b.filePath}
                    </div>
                  </div>

                  <button
                    onClick={() => handleRestore(b.filePath)}
                    disabled={isProcessing}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-lne-surface hover:bg-lne-elevated border border-lne-border text-lne-text font-medium transition-all shadow-tactile-sm text-xs"
                    title="Restore workspace from this backup"
                  >
                    <RotateCcw className="w-3.5 h-3.5 text-brand-coral" />
                    <span>Restore</span>
                  </button>
                </div>
              ))
            ) : (
              <div className="text-lne-text-muted italic py-4 text-center text-xs">No snapshot backups found</div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end px-6 py-3.5 border-t border-lne-border bg-lne-paper/80 font-sans">
          <button
            onClick={onClose}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-lne-accent hover:bg-lne-accent-hover text-white font-medium shadow-tactile-sm transition-all text-xs"
          >
            <Check className="w-3.5 h-3.5" />
            <span>Done</span>
          </button>
        </div>
      </div>
    </div>
  );
};
