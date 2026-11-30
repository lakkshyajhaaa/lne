import React, { useEffect, useRef, useState } from 'react';
import { Archive, X, RotateCcw, Plus, Check, FolderOpen, Upload, RefreshCw } from 'lucide-react';
import { BackupManager, BackupMetadata } from '../sync/backup-manager.js';
import { useWorkspace } from '../context/WorkspaceContext.js';

interface BackupModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const BackupModal: React.FC<BackupModalProps> = ({ isOpen, onClose }) => {
  const {
    fsAdapter,
    refreshAllIndexes,
    confirmAction,
    vaultKind,
    vaultLabel,
    openLocalFolder,
    switchToBrowserVault,
    importVaultFiles,
    resetSampleVault,
  } = useWorkspace();
  const fileInputRef = useRef<HTMLInputElement>(null);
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
      setFeedback(`Backup snapshot created with ${snap.noteCount} notes`);
    } catch (err: any) {
      setFeedback(`Backup error: ${err.message}`);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleRestore = async (backupFilePath: string) => {
    const ok = await confirmAction({
      title: 'Restore backup snapshot',
      message: 'Restoring this backup will replace current workspace files. Proceed?',
      confirmLabel: 'Restore',
      destructive: true,
    });
    if (!ok) return;
    setIsProcessing(true);
    setFeedback(null);
    try {
      const { restoredCount } = await BackupManager.restoreBackup(fsAdapter, backupFilePath);
      await refreshAllIndexes();
      setFeedback(`Restored ${restoredCount} files from backup`);
    } catch (err: any) {
      setFeedback(`Restore error: ${err.message}`);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
      <div className="w-full max-w-xl bg-[var(--ws-surface)] border border-[var(--ws-border-strong)] rounded-2xl shadow-[0_16px_48px_rgba(0,0,0,0.18)] dark:shadow-[0_16px_48px_rgba(0,0,0,0.5)] flex flex-col overflow-hidden text-xs">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--ws-border)] bg-[var(--ws-bg-deep)]">
          <div className="flex items-center gap-2 text-[var(--ws-text-primary)] font-medium text-sm">
            <Archive className="w-4 h-4 text-[var(--ws-text-secondary)]" strokeWidth={1.5} />
            <span>Workspace snapshots & backups</span>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center hover:bg-[var(--ws-raised)] text-[var(--ws-text-muted)] hover:text-[var(--ws-text-primary)] rounded-lg ws-transition"
          >
            <X className="w-4 h-4" strokeWidth={1.5} />
          </button>
        </div>

        <div className="p-6 flex flex-col gap-4 bg-[var(--ws-surface)]">
          {/* Vault Storage & Import Actions */}
          <div className="p-3.5 rounded-xl bg-[var(--ws-bg)] border border-[var(--ws-border)] flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <span className="font-medium text-[var(--ws-text-primary)]">
                Active storage: <span className="font-mono text-[11px] text-[var(--ws-accent)]">{vaultLabel}</span>
              </span>
              {vaultKind === 'disk' && (
                <button
                  onClick={switchToBrowserVault}
                  className="text-[11px] underline text-[var(--ws-text-secondary)] hover:text-[var(--ws-text-primary)]"
                >
                  Use Browser Vault
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={openLocalFolder}
                className="h-8 px-3 rounded-lg border border-[var(--ws-border)] bg-[var(--ws-surface)] hover:bg-[var(--ws-raised)] text-[var(--ws-text-primary)] font-medium flex items-center gap-1.5 ws-transition"
              >
                <FolderOpen className="w-3.5 h-3.5 text-[var(--ws-text-secondary)]" strokeWidth={1.5} />
                <span>Open local folder</span>
              </button>
              <button
                onClick={() => fileInputRef.current?.click()}
                className="h-8 px-3 rounded-lg border border-[var(--ws-border)] bg-[var(--ws-surface)] hover:bg-[var(--ws-raised)] text-[var(--ws-text-primary)] font-medium flex items-center gap-1.5 ws-transition"
              >
                <Upload className="w-3.5 h-3.5 text-[var(--ws-text-secondary)]" strokeWidth={1.5} />
                <span>Import files</span>
              </button>
              <button
                onClick={resetSampleVault}
                className="h-8 px-3 rounded-lg border border-[var(--ws-border)] bg-[var(--ws-surface)] hover:border-[var(--ws-danger)] text-[var(--ws-text-secondary)] hover:text-[var(--ws-danger)] font-medium flex items-center gap-1.5 ws-transition ml-auto"
              >
                <RefreshCw className="w-3.5 h-3.5" strokeWidth={1.5} />
                <span>Reset sample notes</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept=".md,.markdown,.lnecanvas,.txt,.json,image/*"
                className="hidden"
                onChange={async (e) => {
                  if (e.target.files && e.target.files.length > 0) {
                    const count = await importVaultFiles(e.target.files);
                    setFeedback(`Imported ${count} files`);
                    e.target.value = '';
                  }
                }}
              />
            </div>
          </div>

          <div className="flex items-center justify-between gap-4 p-3 rounded-xl bg-[var(--ws-bg)] border border-[var(--ws-border)]">
            <span className="text-[var(--ws-text-secondary)] text-xs leading-relaxed">
              Snapshots are saved as JSON archives in <code className="text-[var(--ws-accent)] font-mono">.lne/backups</code>
            </span>
            <button
              onClick={handleCreateBackup}
              disabled={isProcessing}
              className="h-8 flex items-center gap-1.5 px-3 rounded-lg bg-[var(--ws-text-primary)] text-[var(--ws-bg-deep)] hover:opacity-90 font-medium ws-transition shrink-0"
            >
              <Plus className="w-4 h-4" strokeWidth={1.5} />
              <span>Create snapshot</span>
            </button>
          </div>

          {feedback && (
            <div className="p-3 rounded-xl bg-[var(--ws-bg)] border border-[var(--ws-border-strong)] text-[var(--ws-text-primary)] text-xs">
              {feedback}
            </div>
          )}

          <div className="flex flex-col gap-2 max-h-60 overflow-y-auto pr-1">
            <div className="text-xs font-medium text-[var(--ws-text-muted)] tabular-nums">
              Available snapshots ({backups.length})
            </div>
            {backups.length > 0 ? (
              backups.map((b) => (
                <div
                  key={b.id}
                  className="p-3 rounded-xl bg-[var(--ws-bg)] border border-[var(--ws-border)] flex items-center justify-between gap-3"
                >
                  <div>
                    <div className="font-medium text-[var(--ws-text-primary)] text-xs tabular-nums">
                      Snapshot {new Date(b.timestamp).toLocaleString()}
                    </div>
                    <div className="text-[11px] font-mono text-[var(--ws-text-muted)] mt-0.5 tabular-nums">
                      {b.noteCount} notes · {b.filePath}
                    </div>
                  </div>
                  <button
                    onClick={() => handleRestore(b.filePath)}
                    disabled={isProcessing}
                    className="h-7 flex items-center gap-1.5 px-3 rounded-lg bg-[var(--ws-surface)] hover:bg-[var(--ws-raised)] border border-[var(--ws-border)] text-[var(--ws-text-primary)] font-medium ws-transition text-xs"
                  >
                    <RotateCcw className="w-3.5 h-3.5 text-[var(--ws-text-secondary)]" strokeWidth={1.5} />
                    <span>Restore</span>
                  </button>
                </div>
              ))
            ) : (
              <div className="text-[var(--ws-text-muted)] py-6 text-center text-xs">No snapshot backups found</div>
            )}
          </div>
        </div>

        <div className="flex items-center justify-end px-6 py-4 border-t border-[var(--ws-border)] bg-[var(--ws-bg-deep)]">
          <button
            onClick={onClose}
            className="h-8 flex items-center gap-1.5 px-4 rounded-lg bg-[var(--ws-text-primary)] text-[var(--ws-bg-deep)] hover:opacity-90 font-medium ws-transition text-xs"
          >
            <Check className="w-4 h-4" strokeWidth={1.5} />
            <span>Done</span>
          </button>
        </div>
      </div>
    </div>
  );
};
