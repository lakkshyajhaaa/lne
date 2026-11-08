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
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-xl bg-slate-900 border border-slate-800 rounded-xl shadow-2xl flex flex-col overflow-hidden text-xs">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-800 bg-slate-950/80">
          <div className="flex items-center gap-2 text-slate-100 font-semibold text-sm">
            <RefreshCw className="w-4 h-4 text-blue-400" />
            <span>Refactor Wikilinks Across Workspace</span>
          </div>
          <button onClick={onCancel} className="p-1 hover:bg-slate-800 text-slate-400 hover:text-white rounded">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 flex flex-col gap-4">
          <div className="p-3 rounded-lg bg-blue-950/20 border border-blue-500/30 flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <div className="text-slate-300 leading-relaxed">
              Renaming <strong className="text-white">"{preview.oldTitle}"</strong> to{' '}
              <strong className="text-blue-400">"{preview.newTitle}"</strong> will safely update{' '}
              <span className="font-semibold text-emerald-400">{preview.totalOccurrences} wikilink(s)</span> across{' '}
              <span className="font-semibold text-white">{preview.affectedFiles.length} file(s)</span>.
            </div>
          </div>

          {/* List of Affected Files and Changes */}
          <div className="flex flex-col gap-2 max-h-60 overflow-y-auto pr-1">
            {preview.affectedFiles.map((file) => (
              <div key={file.filePath} className="p-3 rounded-lg bg-slate-950 border border-slate-800">
                <div className="flex items-center gap-1.5 text-slate-300 font-mono text-[11px] font-semibold mb-2">
                  <FileText className="w-3.5 h-3.5 text-blue-400" />
                  <span>{file.filePath}</span>
                </div>
                <div className="space-y-1.5">
                  {file.replacements.map((r, idx) => (
                    <div key={idx} className="font-mono text-[10px] bg-slate-900/60 p-2 rounded border border-slate-800/80">
                      <div className="text-slate-500 mb-0.5">Line {r.line}:</div>
                      <div className="text-red-400 line-through truncate">{r.oldRaw}</div>
                      <div className="text-emerald-400 truncate">{r.newRaw}</div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between px-5 py-3 border-t border-slate-800 bg-slate-950/50">
          <button
            onClick={onCancel}
            className="px-3 py-1.5 rounded text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            Cancel
          </button>
          <div className="flex items-center gap-2">
            <button
              onClick={onSkipRefactor}
              className="px-3 py-1.5 rounded text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            >
              Rename Note Only
            </button>
            <button
              onClick={onConfirmRefactor}
              className="flex items-center gap-1.5 px-4 py-1.5 rounded bg-blue-600 hover:bg-blue-500 text-white font-medium shadow transition-colors"
            >
              <span>Refactor All Links</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
