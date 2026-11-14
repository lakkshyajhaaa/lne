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
    <div className="fixed inset-0 z-50 bg-brand-ink/60 dark:bg-black/75 backdrop-blur-md flex items-center justify-center p-4 sm:p-6 transition-colors duration-200">
      <div className="w-full max-w-3xl bg-lne-surface border border-lne-border rounded-2xl shadow-tactile-lg flex flex-col overflow-hidden text-xs animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-lne-border bg-lne-paper/80">
          <div className="flex items-center gap-2.5 text-[#FF5B18] font-semibold text-sm">
            <AlertTriangle className="w-4 h-4" />
            <span className="font-sans text-base font-bold">External File Modification Detected</span>
          </div>
          <span className="font-mono text-xs text-lne-text-muted">{conflict.filePath}</span>
        </div>

        {/* Warning Banner */}
        <div className="px-6 py-3 bg-[#FFCA08]/15 dark:bg-[#252522] border-b border-lne-border text-lne-text-secondary leading-relaxed font-sans text-xs">
          The file on disk was modified by an external application while you have unsaved edits in memory.
          Select reconciliation resolution:
        </div>

        {/* Comparison Panes */}
        <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-lne-border h-64 overflow-hidden bg-lne-paper">
          {/* Your unsaved buffer */}
          <div className="flex flex-col h-full overflow-hidden">
            <div className="px-3.5 py-2 bg-lne-surface border-b border-lne-border font-mono text-[11px] text-[#FF5B18] font-bold flex items-center justify-between">
              <span>Your Editor Buffer (Unsaved)</span>
              <span>{conflict.memoryContent.length} bytes</span>
            </div>
            <pre className="flex-1 p-3.5 overflow-auto font-mono text-xs text-lne-text leading-relaxed whitespace-pre-wrap select-text">
              {conflict.memoryContent}
            </pre>
          </div>

          {/* External disk version */}
          <div className="flex flex-col h-full overflow-hidden">
            <div className="px-3.5 py-2 bg-lne-surface border-b border-lne-border font-mono text-[11px] text-emerald-600 dark:text-emerald-400 font-bold flex items-center justify-between">
              <span>External Disk Version</span>
              <span>{conflict.diskContent.length} bytes</span>
            </div>
            <pre className="flex-1 p-3.5 overflow-auto font-mono text-xs text-lne-text leading-relaxed whitespace-pre-wrap select-text">
              {conflict.diskContent}
            </pre>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-t border-lne-border bg-lne-paper/80 font-sans">
          <button
            onClick={() => onResolve('save_both')}
            className="flex items-center gap-2 px-4 py-2 rounded-full bg-white dark:bg-[#20201D] hover:bg-lne-elevated border border-lne-border text-lne-text font-bold transition-all shadow-xs text-xs"
          >
            <Copy className="w-3.5 h-3.5 text-[#FF5B18]" />
            <span>Save Both (.conflict copy)</span>
          </button>

          <div className="flex items-center gap-2.5">
            <button
              onClick={() => onResolve('accept_disk')}
              className="flex items-center gap-2 px-4 py-2 rounded-full bg-white dark:bg-[#20201D] hover:bg-rose-50 dark:hover:bg-rose-950/30 border border-lne-border text-lne-text-secondary hover:text-rose-600 transition-all shadow-xs text-xs font-semibold"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Discard Buffer & Accept Disk</span>
            </button>

            <button
              onClick={() => onResolve('keep_memory')}
              className="flex items-center gap-2 px-5 py-2 rounded-full bg-[#171717] dark:bg-[#FFCA08] hover:bg-[#FF5B18] text-white dark:text-[#171717] font-bold shadow-sm transition-all text-xs"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Overwrite Disk with My Buffer</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
