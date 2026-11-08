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
    <div className="flex flex-col h-full bg-slate-950 p-3 overflow-hidden text-xs">
      {/* Remote Sync Header */}
      <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-800">
        <div className="flex items-center gap-2">
          <GitPullRequest className="w-4 h-4 text-blue-400" />
          <span className="font-semibold text-slate-200">Repository Synchronization</span>
          {remotes[0] && (
            <span className="text-[11px] font-mono text-slate-500 truncate max-w-[200px]" title={remotes[0].fetchUrl}>
              ({remotes[0].name})
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handlePull}
            disabled={isPulling}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium transition-colors"
            title="Pull commits from remote"
          >
            <ArrowDown className={`w-3.5 h-3.5 ${isPulling ? 'animate-bounce' : ''}`} />
            <span>Pull {behind > 0 ? `(${behind})` : ''}</span>
          </button>

          <button
            onClick={handlePush}
            disabled={isPushing}
            className="flex items-center gap-1.5 px-3 py-1 rounded bg-blue-600 hover:bg-blue-500 text-white font-medium transition-colors"
            title="Push commits to remote"
          >
            <ArrowUp className={`w-3.5 h-3.5 ${isPushing ? 'animate-bounce' : ''}`} />
            <span>Push {ahead > 0 ? `(${ahead})` : ''}</span>
          </button>
        </div>
      </div>

      {feedback && (
        <div className="mb-2 p-2 rounded bg-blue-950/40 border border-blue-500/30 text-blue-300 text-xs font-mono">
          {feedback}
        </div>
      )}

      {/* Commit Timeline List */}
      <div className="flex-1 overflow-y-auto space-y-3 pr-1">
        <div className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-2 font-mono">
          Commit History ({commits.length})
        </div>

        {commits.map((c, idx) => (
          <div
            key={c.hash || idx}
            className="p-3 rounded-lg bg-slate-900/70 border border-slate-800/80 hover:border-slate-700 transition-colors"
          >
            <div className="flex items-start justify-between gap-2 mb-1">
              <div className="flex items-center gap-1.5">
                <CommitIcon className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                <span className="font-semibold text-slate-200">{c.message}</span>
              </div>
              <span className="font-mono text-[10px] text-blue-400 bg-blue-950/40 px-1.5 py-0.5 rounded border border-blue-500/30 shrink-0">
                {c.shortHash}
              </span>
            </div>

            <div className="flex items-center justify-between text-[11px] text-slate-400 mt-2 font-sans">
              <span>{c.author}</span>
              <span className="font-mono text-[10px] text-slate-500">
                {new Date(c.date).toLocaleDateString()}
              </span>
            </div>

            {c.filesChanged && c.filesChanged.length > 0 && (
              <div className="flex flex-wrap gap-1 mt-2 pt-2 border-t border-slate-800/60 font-mono text-[10px]">
                {c.filesChanged.map((f) => (
                  <span key={f} className="px-1.5 py-0.2 rounded bg-slate-800 text-slate-400 truncate max-w-[200px]">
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
