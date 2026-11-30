import React from 'react';
import { RefreshCw, X, ArrowRight, AlertTriangle, FileText } from 'lucide-react';
import { RefactorPreview } from '@lne/graph';

interface RefactorModalProps {
  isOpen: boolean;
  preview: RefactorPreview | null;
  onConfirmRefactor: () => Promise<void>;
  onSkipRefactor: () => Promise<void>;
  onCancel: () => void;
}

export const RefactorModal: React.FC<RefactorModalProps> = ({
  isOpen,
  preview,
  onConfirmRefactor,
  onSkipRefactor,
  onCancel,
}) => {
  if (!isOpen || !preview) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
      <div className="w-full max-w-xl bg-[var(--ws-surface)] border border-[var(--ws-border-strong)] rounded-2xl shadow-[0_16px_48px_rgba(0,0,0,0.18)] dark:shadow-[0_16px_48px_rgba(0,0,0,0.5)] flex flex-col overflow-hidden text-xs">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--ws-border)] bg-[var(--ws-bg-deep)]">
          <div className="flex items-center gap-2 text-[var(--ws-text-primary)] font-medium text-sm">
            <RefreshCw className="w-4 h-4 text-[var(--ws-text-secondary)]" strokeWidth={1.5} />
            <span>Refactor wikilinks across workspace</span>
          </div>
          <button
            onClick={onCancel}
            className="w-8 h-8 flex items-center justify-center hover:bg-[var(--ws-raised)] text-[var(--ws-text-muted)] hover:text-[var(--ws-text-primary)] rounded-lg ws-transition"
          >
            <X className="w-4 h-4" strokeWidth={1.5} />
          </button>
        </div>

        <div className="p-6 flex flex-col gap-4 bg-[var(--ws-surface)]">
          <div className="p-3 rounded-xl bg-[var(--ws-bg)] border border-[var(--ws-border)] flex items-start gap-3">
            <AlertTriangle className="w-4 h-4 text-[var(--ws-accent)] shrink-0 mt-0.5" strokeWidth={1.5} />
            <div className="text-[var(--ws-text-secondary)] leading-relaxed text-xs tabular-nums">
              Renaming <span className="text-[var(--ws-text-primary)] font-medium">"{preview.oldTitle}"</span> to{' '}
              <span className="text-[var(--ws-accent)] font-medium">"{preview.newTitle}"</span> updates{' '}
              <span className="text-[var(--ws-positive)] font-medium">{preview.totalOccurrences} wikilink(s)</span> across{' '}
              <span className="text-[var(--ws-text-primary)] font-medium">{preview.affectedFiles.length} note(s)</span>.
            </div>
          </div>

          <div className="flex flex-col gap-2 max-h-60 overflow-y-auto pr-1">
            {preview.affectedFiles.map((file) => (
              <div key={file.filePath} className="p-3 rounded-xl bg-[var(--ws-bg)] border border-[var(--ws-border)]">
                <div className="flex items-center gap-2 text-[var(--ws-text-primary)] font-mono text-xs font-medium mb-2">
                  <FileText className="w-4 h-4 text-[var(--ws-text-muted)]" strokeWidth={1.5} />
                  <span>{file.filePath}</span>
                </div>
                <div className="space-y-1.5">
                  {file.replacements.map((r, idx) => (
                    <div key={idx} className="font-mono text-xs bg-[var(--ws-surface)] p-2 rounded-lg border border-[var(--ws-border)] tabular-nums">
                      <div className="text-[var(--ws-text-muted)] mb-0.5 text-[11px]">Line {r.line}:</div>
                      <div className="text-[var(--ws-negative)] line-through truncate">{r.oldRaw}</div>
                      <div className="text-[var(--ws-positive)] truncate">{r.newRaw}</div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between px-6 py-4 border-t border-[var(--ws-border)] bg-[var(--ws-bg-deep)]">
          <button
            onClick={onCancel}
            className="h-8 px-3 text-[var(--ws-text-secondary)] hover:text-[var(--ws-text-primary)] rounded-lg ws-transition text-xs font-medium"
          >
            Cancel
          </button>

          <div className="flex items-center gap-2">
            <button
              onClick={onSkipRefactor}
              className="h-8 px-3 rounded-lg bg-[var(--ws-surface)] hover:bg-[var(--ws-raised)] border border-[var(--ws-border)] text-[var(--ws-text-primary)] font-medium ws-transition text-xs"
              title="Rename note only without updating references"
            >
              Rename file only
            </button>

            <button
              onClick={onConfirmRefactor}
              className="h-8 flex items-center gap-2 px-4 rounded-lg bg-[var(--ws-text-primary)] text-[var(--ws-bg-deep)] hover:opacity-90 font-medium ws-transition text-xs"
            >
              <span>Update all links</span>
              <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
