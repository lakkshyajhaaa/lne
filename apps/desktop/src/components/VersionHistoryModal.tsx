import React, { useState } from 'react';
import {
  History,
  X,
  RotateCcw,
  CloudUpload,
  CloudDownload,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  Undo2,
  Eye,
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext.js';

interface VersionHistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const VersionHistoryModal: React.FC<VersionHistoryModalProps> = ({ isOpen, onClose }) => {
  const {
    commitLog,
    gitStatus,
    connectedGitHubRepo,
    isDirty,
    isGitHubBusy,
    activeCommitDetail,
    setIsGitHubModalOpen,
    pushAllChangesToGitHub,
    pullRemote,
    fetchRemote,
    discardAllChanges,
    loadCommitDetails,
    rollbackToCommit,
    confirmAction,
  } = useWorkspace();

  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [expandedHash, setExpandedHash] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const unsyncedCount = gitStatus?.files.length ?? 0;
  const behindCount = gitStatus?.behind ?? 0;

  const handleSyncNow = async () => {
    if (!connectedGitHubRepo) {
      onClose();
      setIsGitHubModalOpen(true);
      return;
    }
    setBusyAction('sync');
    setErrorMsg(null);
    setFeedback(null);
    try {
      const res = await pushAllChangesToGitHub();
      setFeedback(res.output);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not sync changes');
    } finally {
      setBusyAction(null);
    }
  };

  const handlePull = async () => {
    setBusyAction('pull');
    setErrorMsg(null);
    setFeedback(null);
    try {
      await pullRemote();
      setFeedback('Workspace updated with latest version from GitHub');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not get latest changes');
    } finally {
      setBusyAction(null);
    }
  };

  const handleCheckUpdates = async () => {
    setBusyAction('fetch');
    setErrorMsg(null);
    setFeedback(null);
    try {
      const res = await fetchRemote();
      setFeedback(
        res.behind > 0
          ? `${res.behind} newer version(s) available on GitHub`
          : 'Your workspace is up to date'
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not check for updates');
    } finally {
      setBusyAction(null);
    }
  };

  const handleUndoUnsaved = async () => {
    const ok = await confirmAction({
      title: 'Discard unsaved edits',
      message: 'Undo all unsaved local edits and revert to your last synced version?',
      confirmLabel: 'Discard edits',
      destructive: true,
    });
    if (!ok) return;
    setBusyAction('undo');
    setErrorMsg(null);
    setFeedback(null);
    try {
      await discardAllChanges();
      setFeedback('Reverted unsaved edits to the last synced version');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not undo local changes');
    } finally {
      setBusyAction(null);
    }
  };

  const handleRestoreVersion = async (hash: string, label: string) => {
    const ok = await confirmAction({
      title: 'Restore version',
      message: `Restore workspace to "${label}"? A new backup commit will be saved so you can undo this restore anytime.`,
      confirmLabel: 'Restore',
    });
    if (!ok) return;
    setBusyAction(hash);
    setErrorMsg(null);
    setFeedback(null);
    try {
      await rollbackToCommit(hash, 'revert');
      setFeedback(`Workspace restored to "${label}"`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not restore this version');
    } finally {
      setBusyAction(null);
    }
  };

  const handleTogglePreview = async (hash: string) => {
    if (expandedHash === hash) {
      setExpandedHash(null);
      return;
    }
    setExpandedHash(hash);
    try {
      await loadCommitDetails(hash);
    } catch {
      // ignore preview errors
    }
  };

  const isWorking = Boolean(busyAction) || isGitHubBusy;

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
      <div className="w-full max-w-2xl max-h-[90vh] bg-[var(--ws-surface)] border border-[var(--ws-border-strong)] rounded-2xl shadow-[0_16px_48px_rgba(0,0,0,0.18)] dark:shadow-[0_16px_48px_rgba(0,0,0,0.5)] flex flex-col overflow-hidden text-xs">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--ws-border)] bg-[var(--ws-bg-deep)]">
          <div className="flex items-center gap-2 text-[var(--ws-text-primary)] font-medium text-sm">
            <History className="w-4 h-4 text-[var(--ws-text-secondary)]" strokeWidth={1.5} />
            <span>Version history & restore</span>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center hover:bg-[var(--ws-raised)] text-[var(--ws-text-muted)] hover:text-[var(--ws-text-primary)] rounded-lg ws-transition"
          >
            <X className="w-4 h-4" strokeWidth={1.5} />
          </button>
        </div>

        <div className="p-6 flex flex-col gap-4 overflow-y-auto bg-[var(--ws-surface)]">
          <div className="p-4 rounded-xl bg-[var(--ws-bg)] border border-[var(--ws-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="font-medium text-[var(--ws-text-primary)] text-xs">
                {connectedGitHubRepo
                  ? `Connected to ${connectedGitHubRepo.owner}/${connectedGitHubRepo.repo}`
                  : 'Local mode (connect GitHub to sync remotely)'}
              </div>
              <div className="text-xs text-[var(--ws-text-secondary)] mt-0.5 tabular-nums">
                {unsyncedCount > 0 || isDirty
                  ? `${unsyncedCount + (isDirty ? 1 : 0)} pending edit(s)`
                  : 'All local notes synced'}
                {behindCount > 0 ? ` · ${behindCount} update(s) available` : ''}
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap shrink-0">
              <button
                onClick={handleCheckUpdates}
                disabled={isWorking}
                className="h-8 flex items-center gap-1.5 px-3 rounded-lg bg-[var(--ws-surface)] border border-[var(--ws-border)] text-[var(--ws-text-primary)] font-medium hover:bg-[var(--ws-raised)] ws-transition disabled:opacity-50"
              >
                <RefreshCw className={`w-4 h-4 ${busyAction === 'fetch' ? 'animate-spin' : ''}`} strokeWidth={1.5} />
                <span>Check updates</span>
              </button>

              <button
                onClick={handlePull}
                disabled={isWorking}
                className="h-8 flex items-center gap-1.5 px-3 rounded-lg bg-[var(--ws-surface)] border border-[var(--ws-border)] text-[var(--ws-text-primary)] font-medium hover:bg-[var(--ws-raised)] ws-transition disabled:opacity-50"
              >
                <CloudDownload className="w-4 h-4 text-[var(--ws-text-secondary)]" strokeWidth={1.5} />
                <span className="tabular-nums">Get latest{behindCount > 0 ? ` (${behindCount})` : ''}</span>
              </button>

              <button
                onClick={handleSyncNow}
                disabled={isWorking}
                className="h-8 flex items-center gap-1.5 px-3 rounded-lg bg-[var(--ws-accent)] hover:bg-[var(--ws-accent-hover)] text-white dark:text-[#0f0f10] font-medium ws-transition disabled:opacity-50"
              >
                <CloudUpload className="w-4 h-4" strokeWidth={1.5} />
                <span>{connectedGitHubRepo ? 'Save & sync' : 'Connect GitHub'}</span>
              </button>
            </div>
          </div>

          {(unsyncedCount > 0 || isDirty) && (
            <div className="p-3 rounded-xl bg-[var(--ws-bg)] border border-[var(--ws-border-strong)] flex items-center justify-between gap-3">
              <div className="text-xs text-[var(--ws-text-secondary)]">
                <span className="font-medium text-[var(--ws-text-primary)]">Unsynced edits:</span> discard current local edits and revert to the last synced version
              </div>
              <button
                onClick={handleUndoUnsaved}
                disabled={isWorking}
                className="h-8 flex items-center gap-1.5 px-3 rounded-lg bg-[var(--ws-surface)] border border-[var(--ws-border)] hover:text-[var(--ws-negative)] text-[var(--ws-text-primary)] font-medium shrink-0 ws-transition"
              >
                <Undo2 className="w-4 h-4" strokeWidth={1.5} />
                <span>Discard edits</span>
              </button>
            </div>
          )}

          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-[var(--ws-negative)] flex items-start gap-2 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.5} />
              <span>{errorMsg}</span>
            </div>
          )}

          {feedback && (
            <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-[var(--ws-positive)] flex items-center gap-2 text-xs">
              <CheckCircle2 className="w-4 h-4 shrink-0" strokeWidth={1.5} />
              <span>{feedback}</span>
            </div>
          )}

          <div className="space-y-2">
            <div className="text-xs font-medium text-[var(--ws-text-muted)] tabular-nums">
              Saved versions ({commitLog.length})
            </div>

            {commitLog.map((c, index) => {
              const isLatest = index === 0;
              const isExpanded = expandedHash === c.hash;
              const detail = activeCommitDetail?.commit.hash === c.hash ? activeCommitDetail : null;

              return (
                <div
                  key={c.hash || index}
                  className="p-3.5 rounded-xl bg-[var(--ws-bg)] border border-[var(--ws-border)] flex flex-col gap-2"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-[var(--ws-text-primary)] text-xs truncate">
                          {c.message}
                        </span>
                        {isLatest && (
                          <span className="px-2 py-0.5 rounded bg-[var(--ws-surface)] border border-[var(--ws-border)] text-[var(--ws-positive)] text-[11px] font-mono shrink-0">
                            Current
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-[var(--ws-text-muted)] mt-1 flex items-center gap-2 tabular-nums">
                        <span className="font-mono">{new Date(c.date).toLocaleString()}</span>
                        <span>·</span>
                        <span>{c.author}</span>
                        {c.htmlUrl && (
                          <a
                            href={c.htmlUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-[var(--ws-accent)] hover:underline"
                          >
                            <span>GitHub</span>
                            <ExternalLink className="w-3 h-3" strokeWidth={1.5} />
                          </a>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        onClick={() => handleTogglePreview(c.hash)}
                        className="h-7 flex items-center gap-1 px-2.5 rounded-lg bg-[var(--ws-surface)] border border-[var(--ws-border)] text-[var(--ws-text-secondary)] hover:text-[var(--ws-text-primary)] font-medium text-xs ws-transition"
                      >
                        <Eye className="w-3.5 h-3.5" strokeWidth={1.5} />
                        <span>{isExpanded ? 'Hide' : 'Details'}</span>
                      </button>

                      {!isLatest && (
                        <button
                          onClick={() => handleRestoreVersion(c.hash, c.message)}
                          disabled={isWorking}
                          className="h-7 flex items-center gap-1.5 px-2.5 rounded-lg bg-[var(--ws-text-primary)] text-[var(--ws-bg-deep)] hover:opacity-90 font-medium text-xs ws-transition disabled:opacity-50"
                        >
                          <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.5} />
                          <span>{busyAction === c.hash ? 'Restoring' : 'Restore'}</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="pt-2 border-t border-[var(--ws-border)] text-[11px] space-y-1">
                      {detail ? (
                        detail.files.length > 0 ? (
                          detail.files.map((f) => (
                            <div
                              key={f.filename}
                              className="flex items-center justify-between px-2.5 py-1 rounded-lg bg-[var(--ws-surface)] border border-[var(--ws-border)] font-mono"
                            >
                              <span className="truncate text-[var(--ws-text-primary)]">{f.filename}</span>
                              <span className="shrink-0 tabular-nums">
                                <span className="text-[var(--ws-positive)] mr-2">+{f.additions}</span>
                                <span className="text-[var(--ws-negative)]">-{f.deletions}</span>
                              </span>
                            </div>
                          ))
                        ) : (
                          <div className="text-[var(--ws-text-muted)]">No file changes recorded</div>
                        )
                      ) : (
                        <div className="text-[var(--ws-text-muted)] font-mono">Loading version details</div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div className="flex items-center justify-end px-6 py-4 border-t border-[var(--ws-border)] bg-[var(--ws-bg-deep)]">
          <button
            onClick={onClose}
            className="h-8 px-4 rounded-lg bg-[var(--ws-text-primary)] text-[var(--ws-bg-deep)] hover:opacity-90 font-medium ws-transition text-xs"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
