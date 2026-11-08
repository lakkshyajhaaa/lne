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
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-6">
      <div className="w-full max-w-xl bg-slate-900 border border-slate-800 rounded-xl shadow-2xl flex flex-col overflow-hidden text-xs">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-800 bg-slate-950/80">
          <div className="flex items-center gap-2 text-slate-100 font-semibold text-sm">
            <Archive className="w-4 h-4 text-blue-400" />
            <span>Workspace Backup & Snapshot Recovery</span>
          </div>
          <button onClick={onClose} className="p-1 hover:bg-slate-800 text-slate-400 hover:text-white rounded">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <span className="text-slate-400 text-[11px] leading-relaxed">
              Backups are stored locally in <code className="text-blue-400 font-mono">.lne/backups</code>.
            </span>
            <button
              onClick={handleCreateBackup}
              disabled={isProcessing}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-blue-600 hover:bg-blue-500 text-white font-medium transition-colors shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create Backup Now</span>
            </button>
          </div>

          {feedback && (
            <div className="p-2.5 rounded bg-blue-950/40 border border-blue-500/30 text-blue-300 font-mono text-[11px]">
              {feedback}
            </div>
          )}

          {/* Backup List */}
          <div className="flex flex-col gap-2 max-h-64 overflow-y-auto pr-1">
            <div className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider font-mono">
              Available Snapshots ({backups.length})
            </div>

            {backups.length > 0 ? (
              backups.map((b) => (
                <div
                  key={b.id}
                  className="p-3 rounded-lg bg-slate-950 border border-slate-800 flex items-center justify-between"
                >
                  <div>
                    <div className="font-semibold text-slate-200">{b.id}</div>
                    <div className="flex items-center gap-3 text-slate-500 text-[10px] font-mono mt-1">
                      <span>{new Date(b.timestamp).toLocaleString()}</span>
                      <span>•</span>
                      <span>{b.noteCount} notes</span>
                    </div>
                  </div>

                  <button
                    onClick={() => handleRestore(b.filePath)}
                    disabled={isProcessing}
                    className="flex items-center gap-1 px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors"
                  >
                    <RotateCcw className="w-3 h-3 text-amber-400" />
                    <span>Restore</span>
                  </button>
                </div>
              ))
            ) : (
              <div className="text-slate-500 italic py-4 text-center">
                No backup snapshots found yet. Click "Create Backup Now" to create your first snapshot.
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end px-5 py-3 border-t border-slate-800 bg-slate-950/60">
          <button
            onClick={onClose}
            className="flex items-center gap-1 px-4 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-white font-medium transition-colors"
          >
            <Check className="w-3.5 h-3.5" />
            <span>Close</span>
          </button>
        </div>
      </div>
    </div>
  );
};
