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
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6 transition-colors duration-200">
      <div className="w-full max-w-xl bg-lne-surface border border-lne-border rounded-xl shadow-2xl flex flex-col overflow-hidden text-xs">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-lne-border bg-lne-paper/80">
          <div className="flex items-center gap-2 text-lne-text font-semibold text-sm">
            <Archive className="w-4 h-4 text-lne-accent" />
            <span className="font-serif text-base">Workspace Snapshots & Backups</span>
          </div>
          <button onClick={onClose} className="p-1 hover:bg-lne-elevated text-lne-text-muted hover:text-lne-text rounded">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 flex flex-col gap-4 bg-lne-surface">
          <div className="flex items-center justify-between gap-4">
            <span className="text-lne-text-secondary text-[11px] leading-relaxed">
              Snapshots are archived locally in <code className="text-lne-accent font-mono">.lne/backups</code>.
            </span>
            <button
              onClick={handleCreateBackup}
              disabled={isProcessing}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-lne-accent hover:bg-lne-accent-hover text-white font-medium transition-colors shrink-0 shadow-sm"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create Snapshot</span>
            </button>
          </div>

          {feedback && (
            <div className="p-2.5 rounded bg-lne-elevated border border-lne-accent/40 text-lne-accent font-mono text-[11px]">
              {feedback}
            </div>
          )}

          {/* Backup List */}
          <div className="flex flex-col gap-2 max-h-64 overflow-y-auto pr-1">
            <div className="text-[10px] font-semibold text-lne-text-muted uppercase tracking-wider font-mono">
              Available Snapshots ({backups.length})
            </div>

            {backups.length > 0 ? (
              backups.map((b) => (
                <div
                  key={b.id}
                  className="p-3 rounded-lg bg-lne-paper border border-lne-border flex items-center justify-between"
                >
                  <div>
                    <div className="font-semibold text-lne-text font-mono text-xs">{b.id}</div>
                    <div className="flex items-center gap-3 text-lne-text-muted text-[10px] font-mono mt-1">
                      <span>{new Date(b.timestamp).toLocaleString()}</span>
                      <span>•</span>
                      <span>{b.noteCount} notes</span>
                    </div>
                  </div>

                  <button
                    onClick={() => handleRestore(b.filePath)}
                    disabled={isProcessing}
                    className="flex items-center gap-1 px-2.5 py-1 rounded bg-lne-surface hover:bg-lne-elevated border border-lne-border text-lne-text transition-colors"
                  >
                    <RotateCcw className="w-3 h-3 text-lne-accent" />
                    <span>Restore</span>
                  </button>
                </div>
              ))
            ) : (
              <div className="text-lne-text-muted italic py-4 text-center">
                No backup snapshots found yet. Click "Create Snapshot" to create your first archive.
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end px-5 py-3 border-t border-lne-border bg-lne-paper/80">
          <button
            onClick={onClose}
            className="flex items-center gap-1 px-4 py-1.5 rounded bg-lne-surface hover:bg-lne-elevated border border-lne-border text-lne-text font-medium transition-colors font-mono"
          >
            <Check className="w-3.5 h-3.5" />
            <span>Close</span>
          </button>
        </div>
      </div>
    </div>
  );
};
