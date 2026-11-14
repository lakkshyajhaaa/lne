import React, { useState } from 'react';
import { GitCommit, GitRemote } from '@lne/git-adapter';
import { GitCommit as CommitIcon, GitPullRequest, ArrowUp, ArrowDown } from 'lucide-react';

interface CommitHistoryProps {
  commits: GitCommit[];
  remotes: GitRemote[];
  ahead: number;
  behind: number;
  onPush: () => Promise<void>;
  onPull: () => Promise<void>;
}

export const CommitHistory: React.FC<CommitHistoryProps> = ({
  commits,
  remotes,
  ahead,
  behind,
  onPush,
  onPull,
}) => {
  const [isPushing, setIsPushing] = useState(false);
  const [isPulling, setIsPulling] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const handlePush = async () => {
    setIsPushing(true);
    setFeedback(null);
    try {
      await onPush();
      setFeedback('Successfully pushed commits to remote.');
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
      setFeedback('Successfully pulled latest changes.');
    } catch (e: any) {
      setFeedback(`Pull error: ${e.message}`);
    } finally {
      setIsPulling(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-lne-surface p-3.5 overflow-hidden text-xs transition-colors duration-200">
      {/* Remote Sync Header */}
      <div className="flex items-center justify-between pb-3 mb-3 border-b border-lne-border">
        <div className="flex items-center gap-2">
          <GitPullRequest className="w-4 h-4 text-[#FF5B18]" />
          <span className="font-bold text-[#171717] dark:text-[#F7F5F0]">Repository Synchronization</span>
          {remotes[0] && (
            <span className="text-[11px] font-mono text-[#171717]/50 dark:text-white/50 truncate max-w-[200px]" title={remotes[0].fetchUrl}>
              ({remotes[0].name})
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handlePull}
            disabled={isPulling}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white dark:bg-[#20201D] hover:bg-[#F5ECCC] border border-lne-border text-lne-text font-bold transition-all shadow-xs disabled:opacity-50"
            title="Pull commits from remote"
          >
            <ArrowDown className={`w-3.5 h-3.5 text-[#FF5B18] ${isPulling ? 'opacity-40' : ''}`} />
            <span>{isPulling ? 'Pulling...' : `Pull ${behind > 0 ? `(${behind})` : ''}`}</span>
          </button>

          <button
            onClick={handlePush}
            disabled={isPushing}
            className="flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#171717] dark:bg-[#FFCA08] hover:bg-[#FF5B18] text-white dark:text-[#171717] font-bold shadow-sm transition-all disabled:opacity-50"
            title="Push commits to remote"
          >
            <ArrowUp className={`w-3.5 h-3.5 ${isPushing ? 'opacity-40' : ''}`} />
            <span>{isPushing ? 'Pushing...' : `Push ${ahead > 0 ? `(${ahead})` : ''}`}</span>
          </button>
        </div>
      </div>

      {feedback && (
        <div className="mb-2 p-2.5 rounded-xl bg-brand-powder/40 dark:bg-lne-elevated border border-lne-border text-lne-accent text-xs font-mono shadow-tactile-sm">
          {feedback}
        </div>
      )}

      {/* Commit Timeline List */}
      <div className="flex-1 overflow-y-auto space-y-2.5 pr-1">
        <div className="text-[11px] font-semibold text-lne-text-muted uppercase tracking-wider mb-2 font-mono">
          Commit Log ({commits.length})
        </div>

        {commits.map((c, idx) => (
          <div
            key={c.hash || idx}
            className="p-3 rounded-xl bg-lne-paper border border-lne-border hover:border-lne-accent transition-all shadow-tactile-sm"
          >
            <div className="flex items-start justify-between gap-2 mb-1">
              <div className="flex items-center gap-2">
                <CommitIcon className="w-3.5 h-3.5 text-brand-coral shrink-0" />
                <span className="font-semibold text-lne-text">{c.message}</span>
              </div>
              <span className="font-mono text-[10px] text-brand-coral bg-brand-coral-soft/50 dark:bg-lne-elevated px-2 py-0.5 rounded-full border border-brand-coral/30 shrink-0 font-medium">
                {c.shortHash}
              </span>
            </div>

            <div className="flex items-center justify-between text-[11px] text-lne-text-secondary mt-2 font-sans">
              <span className="font-medium">{c.author}</span>
              <span className="font-mono text-[10px] text-lne-text-muted">
                {new Date(c.date).toLocaleDateString()}
              </span>
            </div>

            {c.filesChanged && c.filesChanged.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-2 pt-2 border-t border-lne-border/60 font-mono text-[10px]">
                {c.filesChanged.map((f) => (
                  <span key={f} className="px-2 py-0.5 rounded-md bg-lne-surface border border-lne-border text-lne-text-secondary truncate max-w-[200px]">
                    {f}
                  </span>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
