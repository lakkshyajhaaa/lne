import React from 'react';
import { AlertTriangle, Copy, Check, RefreshCw } from 'lucide-react';
import { ConflictInfo, ConflictResolutionChoice } from '../sync/conflict-resolver.js';

interface ConflictModalProps {
  conflict: ConflictInfo | null;
  onResolve: (choice: ConflictResolutionChoice) => Promise<void>;
}

export const ConflictModal: React.FC<ConflictModalProps> = ({ conflict, onResolve }) => {
  if (!conflict) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
      <div className="w-full max-w-3xl bg-[var(--ws-surface)] border border-[var(--ws-border-strong)] rounded-2xl shadow-[0_16px_48px_rgba(0,0,0,0.18)] dark:shadow-[0_16px_48px_rgba(0,0,0,0.5)] flex flex-col overflow-hidden text-xs">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--ws-border)] bg-[var(--ws-bg-deep)]">
          <div className="flex items-center gap-2 text-[var(--ws-accent)] font-medium text-sm">
            <AlertTriangle className="w-4 h-4" strokeWidth={1.5} />
            <span>External file modification detected</span>
          </div>
          <span className="font-mono text-xs text-[var(--ws-text-muted)]">{conflict.filePath}</span>
        </div>

        <div className="px-6 py-3 bg-[var(--ws-bg)] border-b border-[var(--ws-border)] text-[var(--ws-text-secondary)] leading-relaxed text-xs">
          The file on disk changed while you have unsaved edits in memory. Choose how to resolve the conflict
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[var(--ws-border)] h-64 overflow-hidden bg-[var(--ws-bg)]">
          <div className="flex flex-col h-full overflow-hidden">
            <div className="px-4 py-2 bg-[var(--ws-surface)] border-b border-[var(--ws-border)] font-mono text-xs text-[var(--ws-accent)] font-medium flex items-center justify-between tabular-nums">
              <span>Editor buffer (unsaved)</span>
              <span>{conflict.memoryContent.length} bytes</span>
            </div>
            <pre className="flex-1 p-4 overflow-auto font-mono text-xs text-[var(--ws-text-primary)] leading-relaxed whitespace-pre-wrap select-text">
              {conflict.memoryContent}
            </pre>
          </div>

          <div className="flex flex-col h-full overflow-hidden">
            <div className="px-4 py-2 bg-[var(--ws-surface)] border-b border-[var(--ws-border)] font-mono text-xs text-[var(--ws-positive)] font-medium flex items-center justify-between tabular-nums">
              <span>Disk version</span>
              <span>{conflict.diskContent.length} bytes</span>
            </div>
            <pre className="flex-1 p-4 overflow-auto font-mono text-xs text-[var(--ws-text-primary)] leading-relaxed whitespace-pre-wrap select-text">
              {conflict.diskContent}
            </pre>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-t border-[var(--ws-border)] bg-[var(--ws-bg-deep)]">
          <button
            onClick={() => onResolve('save_both')}
            className="h-8 flex items-center gap-2 px-3 rounded-lg bg-[var(--ws-surface)] hover:bg-[var(--ws-raised)] border border-[var(--ws-border)] text-[var(--ws-text-primary)] font-medium ws-transition text-xs"
          >
            <Copy className="w-4 h-4 text-[var(--ws-text-secondary)]" strokeWidth={1.5} />
            <span>Save both (.conflict)</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              onClick={() => onResolve('accept_disk')}
              className="h-8 flex items-center gap-2 px-3 rounded-lg bg-[var(--ws-surface)] hover:bg-[var(--ws-raised)] border border-[var(--ws-border)] text-[var(--ws-text-secondary)] hover:text-[var(--ws-negative)] ws-transition text-xs font-medium"
            >
              <RefreshCw className="w-4 h-4" strokeWidth={1.5} />
              <span>Accept disk</span>
            </button>

            <button
              onClick={() => onResolve('keep_memory')}
              className="h-8 flex items-center gap-2 px-4 rounded-lg bg-[var(--ws-text-primary)] text-[var(--ws-bg-deep)] hover:opacity-90 font-medium ws-transition text-xs"
            >
              <Check className="w-4 h-4" strokeWidth={1.5} />
              <span>Keep editor buffer</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
