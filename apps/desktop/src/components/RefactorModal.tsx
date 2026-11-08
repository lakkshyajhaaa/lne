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
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 transition-colors duration-200">
      <div className="w-full max-w-xl bg-lne-surface border border-lne-border rounded-xl shadow-2xl flex flex-col overflow-hidden text-xs">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-lne-border bg-lne-paper/80">
          <div className="flex items-center gap-2 text-lne-text font-semibold text-sm">
            <RefreshCw className="w-4 h-4 text-lne-accent" />
            <span className="font-serif text-base">Refactor Wikilinks Across Workspace</span>
          </div>
          <button onClick={onCancel} className="p-1 hover:bg-lne-elevated text-lne-text-muted hover:text-lne-text rounded">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 flex flex-col gap-4 bg-lne-surface">
          <div className="p-3 rounded-lg bg-lne-paper border border-lne-border flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-lne-accent shrink-0 mt-0.5" />
            <div className="text-lne-text-secondary leading-relaxed font-sans">
              Renaming <strong className="text-lne-text">"{preview.oldTitle}"</strong> to{' '}
              <strong className="text-lne-accent">"{preview.newTitle}"</strong> will safely update{' '}
              <span className="font-semibold text-emerald-500">{preview.totalOccurrences} wikilink(s)</span> across{' '}
              <span className="font-semibold text-lne-text">{preview.affectedFiles.length} file(s)</span>.
            </div>
          </div>

          {/* List of Affected Files and Changes */}
          <div className="flex flex-col gap-2 max-h-60 overflow-y-auto pr-1">
            {preview.affectedFiles.map((file) => (
              <div key={file.filePath} className="p-3 rounded-lg bg-lne-paper border border-lne-border">
                <div className="flex items-center gap-1.5 text-lne-text font-mono text-[11px] font-semibold mb-2">
                  <FileText className="w-3.5 h-3.5 text-lne-accent" />
                  <span>{file.filePath}</span>
                </div>
                <div className="space-y-1.5">
                  {file.replacements.map((r, idx) => (
                    <div key={idx} className="font-mono text-[10px] bg-lne-surface p-2 rounded border border-lne-border/60">
                      <div className="text-lne-text-muted mb-0.5">Line {r.line}:</div>
                      <div className="text-red-500 line-through truncate">{r.oldRaw}</div>
                      <div className="text-emerald-500 font-semibold truncate">{r.newRaw}</div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-5 py-3 border-t border-lne-border bg-lne-paper/80 font-mono">
          <button
            onClick={onCancel}
            className="px-3 py-1.5 text-lne-text-secondary hover:text-lne-text"
          >
            Cancel
          </button>

          <div className="flex items-center gap-2">
            <button
              onClick={onSkipRefactor}
              className="px-3 py-1.5 rounded bg-lne-surface hover:bg-lne-elevated border border-lne-border text-lne-text transition-colors"
              title="Rename file only, leave existing links unchanged"
            >
              Rename File Only
            </button>

            <button
              onClick={onConfirmRefactor}
              className="flex items-center gap-1.5 px-4 py-1.5 rounded bg-lne-accent hover:bg-lne-accent-hover text-white font-medium shadow-sm transition-colors"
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
