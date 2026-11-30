import React, { useState, useEffect } from 'react';
import { Github, ArrowUp, X, AlertTriangle, LogOut, CheckCircle2 } from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext.js';

export const ExitPushModal: React.FC = () => {
  const {
    isExitPushModalOpen,
    setIsExitPushModalOpen,
    setIsGitHubModalOpen,
    connectedGitHubRepo,
    gitStatus,
    isDirty,
    isGitHubBusy,
    pushAllChangesToGitHub,
    confirmExitWithoutPush,
    completeExitAfterPush,
  } = useWorkspace();

  const [commitMessage, setCommitMessage] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    if (isExitPushModalOpen) {
      const stamp = new Date().toISOString().slice(0, 16).replace('T', ' ');
      setCommitMessage(`sync: workspace session ${stamp}`);
      setErrorMsg(null);
      setSuccessMsg(null);
    }
  }, [isExitPushModalOpen]);

  if (!isExitPushModalOpen) return null;

  const changedCount = gitStatus?.files.length ?? 0;
  const aheadCount = gitStatus?.ahead ?? 0;

  const handlePushAndExit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    try {
      const res = await pushAllChangesToGitHub(commitMessage);
      setSuccessMsg(res.output);
      setTimeout(() => {
        completeExitAfterPush();
      }, 450);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to push changes to GitHub');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
      <div className="w-full max-w-lg bg-[var(--ws-surface)] border border-[var(--ws-border-strong)] rounded-2xl shadow-[0_16px_48px_rgba(0,0,0,0.18)] dark:shadow-[0_16px_48px_rgba(0,0,0,0.5)] flex flex-col overflow-hidden text-xs">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--ws-border)] bg-[var(--ws-bg-deep)]">
          <div className="flex items-center gap-2 text-[var(--ws-text-primary)] font-medium text-sm">
            <Github className="w-4 h-4 text-[var(--ws-text-secondary)]" strokeWidth={1.5} />
            <span>Push to GitHub before exiting</span>
          </div>
          <button
            onClick={() => setIsExitPushModalOpen(false)}
            className="w-8 h-8 flex items-center justify-center hover:bg-[var(--ws-raised)] text-[var(--ws-text-muted)] hover:text-[var(--ws-text-primary)] rounded-lg ws-transition"
          >
            <X className="w-4 h-4" strokeWidth={1.5} />
          </button>
        </div>

        <form onSubmit={handlePushAndExit} className="p-6 flex flex-col gap-4">
          <div className="p-3 rounded-xl bg-[var(--ws-bg)] border border-[var(--ws-border)] flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-[var(--ws-accent)] shrink-0 mt-0.5" strokeWidth={1.5} />
            <div className="text-[var(--ws-text-secondary)] leading-relaxed">
              {connectedGitHubRepo ? (
                <>
                  You have unpushed workspace changes
                  {isDirty ? ' (including unsaved edits in the active editor)' : ''}. Push them to{' '}
                  <code className="font-mono text-[var(--ws-accent)]">
                    {connectedGitHubRepo.owner}/{connectedGitHubRepo.repo}
                  </code>{' '}
                  ({connectedGitHubRepo.branch}) before leaving?
                  <div className="mt-1 font-mono text-[11px] text-[var(--ws-text-muted)] tabular-nums">
                    {changedCount} modified file(s) · {aheadCount} unpushed commit(s)
                  </div>
                </>
              ) : (
                <>
                  You have unsaved or modified notes in this session, and no GitHub repository is connected yet. Connect your GitHub account to push them before exiting.
                </>
              )}
            </div>
          </div>

          {connectedGitHubRepo && (
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-[var(--ws-text-secondary)]">
                Commit message
              </label>
              <input
                type="text"
                value={commitMessage}
                onChange={(e) => setCommitMessage(e.target.value)}
                placeholder="Commit message"
                className="h-9 bg-[var(--ws-bg)] border border-[var(--ws-border)] rounded-lg px-3 text-xs text-[var(--ws-text-primary)] font-mono outline-none focus:border-[var(--ws-accent)]"
              />
            </div>
          )}

          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-[var(--ws-negative)] text-xs">
              {errorMsg}
            </div>
          )}

          {successMsg && (
            <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-[var(--ws-positive)] flex items-center gap-2 text-xs">
              <CheckCircle2 className="w-4 h-4 shrink-0" strokeWidth={1.5} />
              <span>{successMsg}</span>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setIsExitPushModalOpen(false)}
              disabled={isGitHubBusy}
              className="h-8 px-3 rounded-lg border border-[var(--ws-border)] text-[var(--ws-text-secondary)] hover:text-[var(--ws-text-primary)] hover:bg-[var(--ws-raised)] font-medium ws-transition"
            >
              Cancel
            </button>

            <button
              type="button"
              onClick={confirmExitWithoutPush}
              disabled={isGitHubBusy}
              className="h-8 flex items-center gap-1.5 px-3 rounded-lg border border-[var(--ws-border)] text-[var(--ws-text-primary)] hover:bg-[var(--ws-raised)] hover:text-[var(--ws-negative)] font-medium ws-transition"
            >
              <LogOut className="w-4 h-4" strokeWidth={1.5} />
              <span>Exit without pushing</span>
            </button>

            {connectedGitHubRepo ? (
              <button
                type="submit"
                disabled={isGitHubBusy}
                className="h-8 flex items-center gap-1.5 px-4 rounded-lg bg-[var(--ws-accent)] hover:bg-[var(--ws-accent-hover)] text-white dark:text-[#0f0f10] font-medium ws-transition disabled:opacity-50"
              >
                <ArrowUp className="w-4 h-4" strokeWidth={1.5} />
                <span>{isGitHubBusy ? 'Pushing' : 'Push & exit'}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setIsExitPushModalOpen(false);
                  setIsGitHubModalOpen(true);
                }}
                className="h-8 flex items-center gap-1.5 px-4 rounded-lg bg-[var(--ws-text-primary)] text-[var(--ws-bg-deep)] hover:opacity-90 font-medium ws-transition"
              >
                <Github className="w-4 h-4" strokeWidth={1.5} />
                <span>Connect GitHub</span>
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};
