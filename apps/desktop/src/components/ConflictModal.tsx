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
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6 transition-colors duration-200">
      <div className="w-full max-w-3xl bg-lne-surface border border-lne-border rounded-xl shadow-2xl flex flex-col overflow-hidden text-xs">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-lne-border bg-lne-paper/80">
          <div className="flex items-center gap-2 text-lne-accent font-semibold text-sm">
            <AlertTriangle className="w-4 h-4" />
            <span className="font-serif">External File Modification Detected</span>
          </div>
          <span className="font-mono text-[11px] text-lne-text-muted">{conflict.filePath}</span>
        </div>

        {/* Warning Banner */}
        <div className="px-5 py-3 bg-lne-elevated border-b border-lne-border text-lne-text-secondary leading-relaxed font-sans">
          The file on disk was modified by an external process while you have unsaved edits in your buffer.
          Choose how to reconcile these changes:
        </div>

        {/* Comparison Panes */}
        <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-lne-border h-64 overflow-hidden bg-lne-paper">
          {/* Your unsaved buffer */}
          <div className="flex flex-col h-full overflow-hidden">
            <div className="px-3 py-1.5 bg-lne-surface border-b border-lne-border font-mono text-[10px] text-lne-accent font-semibold flex items-center justify-between">
              <span>Your Editor Buffer (Unsaved)</span>
              <span>{conflict.memoryContent.length} bytes</span>
            </div>
            <pre className="flex-1 p-3 overflow-auto font-mono text-[11px] text-lne-text leading-relaxed whitespace-pre-wrap select-text">
              {conflict.memoryContent}
            </pre>
          </div>

          {/* External disk version */}
          <div className="flex flex-col h-full overflow-hidden">
            <div className="px-3 py-1.5 bg-lne-surface border-b border-lne-border font-mono text-[10px] text-emerald-500 font-semibold flex items-center justify-between">
              <span>External Disk Version</span>
              <span>{conflict.diskContent.length} bytes</span>
            </div>
            <pre className="flex-1 p-3 overflow-auto font-mono text-[11px] text-lne-text leading-relaxed whitespace-pre-wrap select-text">
              {conflict.diskContent}
            </pre>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-t border-lne-border bg-lne-paper/80">
          <button
            onClick={() => onResolve('save_both')}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-lne-surface hover:bg-lne-elevated border border-lne-border text-lne-text font-medium transition-colors"
          >
            <Copy className="w-3.5 h-3.5 text-lne-accent" />
            <span>Save Both (.conflict copy)</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              onClick={() => onResolve('accept_disk')}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-lne-surface hover:bg-red-500/10 border border-lne-border text-lne-text-secondary hover:text-red-500 transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Discard Buffer & Accept Disk</span>
            </button>

            <button
              onClick={() => onResolve('keep_memory')}
              className="flex items-center gap-1.5 px-4 py-1.5 rounded bg-lne-accent hover:bg-lne-accent-hover text-white font-medium shadow transition-colors"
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
