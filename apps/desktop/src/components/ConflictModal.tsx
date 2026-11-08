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
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-6">
      <div className="w-full max-w-3xl bg-slate-900 border border-amber-500/40 rounded-xl shadow-2xl flex flex-col overflow-hidden text-xs">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-800 bg-slate-950">
          <div className="flex items-center gap-2 text-amber-400 font-semibold text-sm">
            <AlertTriangle className="w-4 h-4" />
            <span>File Modification Conflict Detected</span>
          </div>
          <span className="font-mono text-[11px] text-slate-400">{conflict.filePath}</span>
        </div>

        {/* Warning Banner */}
        <div className="px-5 py-3 bg-amber-950/20 border-b border-amber-500/20 text-slate-300 leading-relaxed">
          The file on disk was modified by an external process while you have unsaved edits in your buffer.
          Choose how to reconcile these changes:
        </div>

        {/* Comparison Panes */}
        <div className="grid grid-cols-2 divide-x divide-slate-800 h-64 overflow-hidden bg-slate-950">
          {/* Your unsaved buffer */}
          <div className="flex flex-col h-full overflow-hidden">
            <div className="px-3 py-1.5 bg-slate-900/80 border-b border-slate-800 font-mono text-[10px] text-blue-400 font-semibold flex items-center justify-between">
              <span>Your Editor Buffer (Unsaved)</span>
              <span>{conflict.memoryContent.length} bytes</span>
            </div>
            <pre className="flex-1 p-3 overflow-auto font-mono text-[11px] text-slate-300 leading-relaxed whitespace-pre-wrap select-text">
              {conflict.memoryContent}
            </pre>
          </div>

          {/* External disk version */}
          <div className="flex flex-col h-full overflow-hidden">
            <div className="px-3 py-1.5 bg-slate-900/80 border-b border-slate-800 font-mono text-[10px] text-emerald-400 font-semibold flex items-center justify-between">
              <span>External Disk Version</span>
              <span>{conflict.diskContent.length} bytes</span>
            </div>
            <pre className="flex-1 p-3 overflow-auto font-mono text-[11px] text-slate-300 leading-relaxed whitespace-pre-wrap select-text">
              {conflict.diskContent}
            </pre>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-between px-5 py-3.5 border-t border-slate-800 bg-slate-950/80">
          <button
            onClick={() => onResolve('save_both')}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium transition-colors"
          >
            <Copy className="w-3.5 h-3.5 text-blue-400" />
            <span>Save Both (Create .conflict copy)</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              onClick={() => onResolve('accept_disk')}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-slate-800 hover:bg-red-900/60 text-slate-300 hover:text-white transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Discard Buffer & Accept Disk</span>
            </button>

            <button
              onClick={() => onResolve('keep_memory')}
              className="flex items-center gap-1.5 px-4 py-1.5 rounded bg-blue-600 hover:bg-blue-500 text-white font-medium shadow transition-colors"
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
