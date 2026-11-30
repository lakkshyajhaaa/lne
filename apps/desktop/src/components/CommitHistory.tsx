import React, { useState } from 'react';
import { GitCommit, GitCommitDetail, GitRemote, GitRollbackMode } from '@lne/git-adapter';
import {
  GitCommit as CommitIcon,
  GitPullRequest,
  ArrowUp,
  ArrowDown,
  RefreshCw,
  RotateCcw,
  ExternalLink,
  ChevronDown,
  ChevronRight,
  AlertTriangle,
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext.js';

interface CommitHistoryProps {
  commits: GitCommit[];
  remotes: GitRemote[];
  ahead: number;
  behind: number;
  activeCommitDetail?: GitCommitDetail | null;
  onFetch?: () => Promise<{ ahead: number; behind: number; output: string }>;
  onPush: (force?: boolean) => Promise<void>;
  onPull: () => Promise<void>;
  onInspectCommit?: (sha: string) => Promise<GitCommitDetail | null>;
  onRollback?: (sha: string, mode: GitRollbackMode) => Promise<string>;
}

export const CommitHistory: React.FC<CommitHistoryProps> = ({
  commits,
  remotes,
  ahead,
  behind,
  activeCommitDetail,
  onFetch,
  onPush,
  onPull,
  onInspectCommit,
  onRollback,
}) => {
  const { confirmAction } = useWorkspace();
  const [isFetching, setIsFetching] = useState(false);
  const [isPushing, setIsPushing] = useState(false);
  const [isPulling, setIsPulling] = useState(false);
  const [isRollingBack, setIsRollingBack] = useState<string | null>(null);
  const [expandedSha, setExpandedSha] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const handleFetch = async () => {
    if (!onFetch) return;
    setIsFetching(true);
    setFeedback(null);
    try {
      const res = await onFetch();
      setFeedback(res.output);
    } catch (e: any) {
      setFeedback(`Fetch error: ${e.message}`);
    } finally {
      setIsFetching(false);
    }
  };

  const handlePush = async (force = false) => {
    if (force) {
      const ok = await confirmAction({
        title: 'Force push branch',
        message: 'Force push will overwrite remote history on this branch. Continue?',
        confirmLabel: 'Force push',
        destructive: true,
      });
      if (!ok) return;
    }
    setIsPushing(true);
    setFeedback(null);
    try {
      await onPush(force);
      setFeedback(force ? 'Force-pushed commits to remote' : 'Pushed commits to remote');
    } catch (e: any) {
      setFeedback(`Push error: ${e.message}`);
    } finally {
      setIsPushing(false);
    }
  };

  const handlePull = async () => {
    setIsPulling(true);
    setFeedback(null);
    try {
      await onPull();
      setFeedback('Pulled latest changes from remote');
    } catch (e: any) {
      setFeedback(`Pull error: ${e.message}`);
    } finally {
      setIsPulling(false);
    }
  };

  const handleToggleCommit = async (sha: string) => {
    if (expandedSha === sha) {
      setExpandedSha(null);
      return;
    }
    setExpandedSha(sha);
    if (onInspectCommit) {
      try {
        await onInspectCommit(sha);
      } catch (e: any) {
        setFeedback(`Could not load commit details: ${e.message}`);
      }
    }
  };

  const handleRollback = async (sha: string, mode: GitRollbackMode) => {
    if (!onRollback) return;
    const msg =
      mode === 'reset'
        ? `Hard reset this branch to ${sha.slice(0, 7)}? Later commits will be detached.`
        : `Create a new revert commit restoring workspace files to ${sha.slice(0, 7)}?`;
    const ok = await confirmAction({
      title: mode === 'reset' ? 'Hard reset branch' : 'Revert to snapshot',
      message: msg,
      confirmLabel: mode === 'reset' ? 'Hard reset' : 'Revert',
      destructive: mode === 'reset',
    });
    if (!ok) return;

    setIsRollingBack(sha);
    setFeedback(null);
    try {
      const output = await onRollback(sha, mode);
      setFeedback(output);
    } catch (e: any) {
      setFeedback(`Rollback error: ${e.message}`);
    } finally {
      setIsRollingBack(null);
    }
  };

  return (
    <div className="flex flex-col h-full bg-[var(--ws-bg)] p-4 overflow-hidden text-xs">
      {/* Remote Sync Header */}
      <div className="flex items-center justify-between gap-2 pb-3 mb-3 border-b border-[var(--ws-border)] flex-wrap">
        <div className="flex items-center gap-2 min-w-0">
          <GitPullRequest className="w-4 h-4 text-[var(--ws-text-secondary)] shrink-0" strokeWidth={1.5} />
          <span className="font-medium text-[var(--ws-text-primary)]">Repository sync</span>
          {remotes[0] && (
            <span
              className="text-xs font-mono text-[var(--ws-text-muted)] truncate max-w-[220px]"
              title={remotes[0].fetchUrl}
            >
              {remotes[0].fetchUrl.replace(/^https:\/\/github\.com\//, '').replace(/\.git$/, '')}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 flex-wrap tabular-nums">
          {onFetch && (
            <button
              onClick={handleFetch}
              disabled={isFetching}
              className="h-7 flex items-center gap-1.5 px-2.5 rounded-lg bg-[var(--ws-surface)] hover:bg-[var(--ws-raised)] border border-[var(--ws-border)] text-[var(--ws-text-primary)] font-medium ws-transition disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isFetching ? 'animate-spin' : ''}`} strokeWidth={1.5} />
              <span>Fetch</span>
            </button>
          )}

          <button
            onClick={handlePull}
            disabled={isPulling}
            className="h-7 flex items-center gap-1.5 px-2.5 rounded-lg bg-[var(--ws-surface)] hover:bg-[var(--ws-raised)] border border-[var(--ws-border)] text-[var(--ws-text-primary)] font-medium ws-transition disabled:opacity-50"
          >
            <ArrowDown className="w-3.5 h-3.5" strokeWidth={1.5} />
            <span>{isPulling ? 'Pulling' : `Pull${behind > 0 ? ` (${behind})` : ''}`}</span>
          </button>

          <button
            onClick={() => handlePush(false)}
            disabled={isPushing}
            className="h-7 flex items-center gap-1.5 px-3 rounded-lg bg-[var(--ws-text-primary)] text-[var(--ws-bg-deep)] hover:opacity-90 font-medium ws-transition disabled:opacity-50"
          >
            <ArrowUp className="w-3.5 h-3.5" strokeWidth={1.5} />
            <span>{isPushing ? 'Pushing' : `Push${ahead > 0 ? ` (${ahead})` : ''}`}</span>
          </button>

          <button
            onClick={() => handlePush(true)}
            disabled={isPushing || ahead === 0}
            className="h-7 flex items-center px-2.5 rounded-lg border border-[var(--ws-border)] text-[var(--ws-text-muted)] hover:text-[var(--ws-negative)] font-mono text-[11px] ws-transition disabled:opacity-40"
            title="Force push local commits"
          >
            Force
          </button>
        </div>
      </div>

      {feedback && (
        <div className="mb-3 p-2.5 rounded-lg bg-[var(--ws-surface)] border border-[var(--ws-border)] text-[var(--ws-text-primary)] text-xs font-mono">
          {feedback}
        </div>
      )}

      {/* Commit Timeline List */}
      <div className="flex-1 overflow-y-auto space-y-2 pr-1">
        <div className="text-xs font-medium text-[var(--ws-text-muted)] mb-2 tabular-nums">
          Commit log ({commits.length})
        </div>

        {commits.map((c, idx) => {
          const isExpanded = expandedSha === c.hash;
          const detailMatches = activeCommitDetail?.commit.hash === c.hash ? activeCommitDetail : null;
          const isBusy = isRollingBack === c.hash;

          return (
            <div
              key={c.hash || idx}
              className="p-3 rounded-xl bg-[var(--ws-surface)] border border-[var(--ws-border)] hover:border-[var(--ws-border-strong)] ws-transition"
            >
              <div
                onClick={() => handleToggleCommit(c.hash)}
                className="flex items-start justify-between gap-2 cursor-pointer"
              >
                <div className="flex items-center gap-2 min-w-0">
                  {isExpanded ? (
                    <ChevronDown className="w-4 h-4 text-[var(--ws-text-muted)] shrink-0" strokeWidth={1.5} />
                  ) : (
                    <ChevronRight className="w-4 h-4 text-[var(--ws-text-muted)] shrink-0" strokeWidth={1.5} />
                  )}
                  <CommitIcon className="w-4 h-4 text-[var(--ws-text-muted)] shrink-0" strokeWidth={1.5} />
                  <span className="font-medium text-[var(--ws-text-primary)] truncate">{c.message}</span>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className="font-mono text-[11px] text-[var(--ws-text-secondary)] bg-[var(--ws-raised)] px-2 py-0.5 rounded border border-[var(--ws-border)] tabular-nums">
                    {c.shortHash}
                  </span>
                  {c.htmlUrl && (
                    <a
                      href={c.htmlUrl}
                      target="_blank"
                      rel="noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="text-[var(--ws-text-muted)] hover:text-[var(--ws-text-primary)]"
                      title="View on GitHub"
                    >
                      <ExternalLink className="w-3.5 h-3.5" strokeWidth={1.5} />
                    </a>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between text-[11px] text-[var(--ws-text-muted)] mt-1.5 pl-6">
                <span>{c.author}</span>
                <span className="font-mono tabular-nums">{new Date(c.date).toLocaleString()}</span>
              </div>

              {isExpanded && (
                <div className="mt-3 pt-3 border-t border-[var(--ws-border)] pl-6 space-y-2.5">
                  {onRollback && (
                    <div className="flex items-center gap-2 flex-wrap">
                      <button
                        onClick={() => handleRollback(c.hash, 'revert')}
                        disabled={isBusy}
                        className="h-7 flex items-center gap-1.5 px-2.5 rounded-lg bg-[var(--ws-text-primary)] text-[var(--ws-bg-deep)] hover:opacity-90 font-medium text-xs ws-transition disabled:opacity-50"
                      >
                        <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.5} />
                        <span>{isBusy ? 'Rolling back' : 'Revert to snapshot'}</span>
                      </button>

                      <button
                        onClick={() => handleRollback(c.hash, 'reset')}
                        disabled={isBusy}
                        className="h-7 flex items-center gap-1.5 px-2.5 rounded-lg border border-[var(--ws-border)] text-[var(--ws-negative)] hover:bg-rose-500/10 font-medium text-xs ws-transition disabled:opacity-50"
                      >
                        <AlertTriangle className="w-3.5 h-3.5" strokeWidth={1.5} />
                        <span>Hard reset</span>
                      </button>
                    </div>
                  )}

                  {detailMatches ? (
                    <div className="space-y-1.5">
                      <div className="text-xs text-[var(--ws-text-muted)] tabular-nums">
                        Changed files ({detailMatches.files.length})
                      </div>
                      {detailMatches.files.map((f) => (
                        <div
                          key={f.filename}
                          className="p-2 rounded-lg bg-[var(--ws-bg)] border border-[var(--ws-border)] font-mono text-[11px]"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[var(--ws-text-primary)] truncate">{f.filename}</span>
                            <span className="shrink-0 tabular-nums">
                              <span className="text-[var(--ws-positive)] mr-2">+{f.additions}</span>
                              <span className="text-[var(--ws-negative)]">-{f.deletions}</span>
                            </span>
                          </div>
                          {f.patch && (
                            <pre className="mt-1.5 p-2 rounded bg-[var(--ws-surface)] border border-[var(--ws-border)] text-[11px] overflow-x-auto max-h-36 text-[var(--ws-text-secondary)]">
                              {f.patch}
                            </pre>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-xs text-[var(--ws-text-muted)] font-mono">
                      Loading commit files
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
