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
    <div className="fixed inset-0 z-50 bg-brand-ink/60 dark:bg-black/75 backdrop-blur-md flex items-center justify-center p-4 transition-colors duration-200">
      <div className="w-full max-w-xl bg-lne-surface border border-lne-border rounded-2xl shadow-tactile-lg flex flex-col overflow-hidden text-xs animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-lne-border bg-lne-paper/80">
          <div className="flex items-center gap-2.5 text-lne-text font-semibold text-sm">
            <RefreshCw className="w-4 h-4 text-brand-coral" />
            <span className="font-serif text-lg font-normal">Refactor Wikilinks Across Workspace</span>
          </div>
          <button onClick={onCancel} className="p-1.5 hover:bg-lne-elevated text-lne-text-muted hover:text-lne-text rounded-lg transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 flex flex-col gap-4 bg-lne-surface">
          <div className="p-3.5 rounded-xl bg-brand-butter-soft dark:bg-brand-coral-soft/20 border border-brand-butter-deep dark:border-brand-coral/30 flex items-start gap-3">
            <AlertTriangle className="w-4 h-4 text-brand-coral shrink-0 mt-0.5" />
            <div className="text-lne-text-secondary leading-relaxed font-sans text-xs">
              Renaming <strong className="text-lne-text font-semibold">"{preview.oldTitle}"</strong> to{' '}
              <strong className="text-brand-coral font-semibold">"{preview.newTitle}"</strong> will update{' '}
              <span className="font-semibold text-emerald-700 dark:text-emerald-300">{preview.totalOccurrences} wikilink(s)</span> across{' '}
              <span className="font-semibold text-lne-text">{preview.affectedFiles.length} note(s)</span>.
            </div>
          </div>

          {/* List of Affected Files and Changes */}
          <div className="flex flex-col gap-2.5 max-h-60 overflow-y-auto pr-1">
            {preview.affectedFiles.map((file) => (
              <div key={file.filePath} className="p-3 rounded-xl bg-lne-paper border border-lne-border shadow-tactile-sm">
                <div className="flex items-center gap-2 text-lne-text font-mono text-[11px] font-medium mb-2">
                  <FileText className="w-3.5 h-3.5 text-brand-coral" />
                  <span>{file.filePath}</span>
                </div>
                <div className="space-y-1.5">
                  {file.replacements.map((r, idx) => (
                    <div key={idx} className="font-mono text-[11px] bg-lne-surface p-2 rounded-lg border border-lne-border/60">
                      <div className="text-lne-text-muted mb-0.5 text-[10px]">Line {r.line}:</div>
                      <div className="text-rose-600 line-through truncate">{r.oldRaw}</div>
                      <div className="text-emerald-700 dark:text-emerald-300 font-semibold truncate">{r.newRaw}</div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-6 py-3.5 border-t border-lne-border bg-lne-paper/80 font-mono">
          <button
            onClick={onCancel}
            className="px-3 py-1.5 text-lne-text-secondary hover:text-lne-text rounded-lg transition-colors font-sans"
          >
            Cancel
          </button>

          <div className="flex items-center gap-2.5">
            <button
              onClick={onSkipRefactor}
              className="px-3.5 py-2 rounded-xl bg-lne-surface hover:bg-lne-elevated border border-lne-border text-lne-text transition-all shadow-tactile-sm font-sans"
              title="Rename note only, leave existing references as-is"
            >
              Rename File Only
            </button>

            <button
              onClick={onConfirmRefactor}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-lne-accent hover:bg-lne-accent-hover text-white font-medium shadow-tactile-sm transition-all font-sans"
            >
              <span>Update All Links</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
