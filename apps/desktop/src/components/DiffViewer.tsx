import React from 'react';
import { ParsedDiff } from '@lne/git-adapter';
import { Plus, Minus, FileCode } from 'lucide-react';

interface DiffViewerProps {
  diff: ParsedDiff;
  isStaged?: boolean;
  onToggleStage?: () => void;
}

export const DiffViewer: React.FC<DiffViewerProps> = ({ diff, isStaged, onToggleStage }) => {
  const additions = diff.lines.filter((l) => l.type === 'add').length;
  const deletions = diff.lines.filter((l) => l.type === 'delete').length;

  return (
    <div className="flex flex-col h-full bg-lne-paper border border-lne-border rounded-xl overflow-hidden font-mono text-xs select-text shadow-tactile-sm">
      {/* Diff Header */}
      <div className="flex items-center justify-between px-3.5 py-2.5 bg-lne-surface border-b border-lne-border font-sans">
        <div className="flex items-center gap-2.5">
          <FileCode className="w-4 h-4 text-brand-coral" />
          <span className="font-semibold text-lne-text">{diff.file}</span>
          <div className="flex items-center gap-1.5 ml-2 font-mono text-[11px]">
            <span className="px-2 py-0.5 rounded-full bg-brand-sage-soft dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 font-semibold">
              +{additions}
            </span>
            <span className="px-2 py-0.5 rounded-full bg-brand-rose-soft dark:bg-rose-950/40 text-rose-800 dark:text-rose-300 font-semibold">
              -{deletions}
            </span>
          </div>
        </div>

        {onToggleStage && (
          <button
            onClick={onToggleStage}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-sans font-medium transition-all shadow-tactile-sm ${
              isStaged
                ? 'bg-lne-paper hover:bg-lne-elevated text-lne-text border border-lne-border'
                : 'bg-lne-accent hover:bg-lne-accent-hover text-white'
            }`}
          >
            {isStaged ? <Minus className="w-3.5 h-3.5 text-amber-500" /> : <Plus className="w-3.5 h-3.5" />}
            <span>{isStaged ? 'Unstage' : 'Stage Changes'}</span>
          </button>
        )}
      </div>

      {/* Diff Content Lines */}
      <div className="flex-1 overflow-auto divide-y divide-lne-border/30 leading-relaxed font-mono">
        {diff.lines.map((line, idx) => {
          if (line.type === 'header') {
            return (
              <div key={idx} className="bg-brand-powder/30 dark:bg-lne-elevated text-brand-coral px-3.5 py-1 font-bold text-[11px] border-b border-lne-border/60">
                {line.text}
              </div>
            );
          }

          const isAdd = line.type === 'add';
          const isDel = line.type === 'delete';

          return (
            <div
              key={idx}
              className={`flex items-stretch ${
                isAdd
                  ? 'bg-brand-sage-soft/60 dark:bg-emerald-950/25 text-emerald-800 dark:text-emerald-300'
                  : isDel
                  ? 'bg-brand-rose-soft/60 dark:bg-rose-950/25 text-rose-800 dark:text-rose-300'
                  : 'text-lne-text-secondary hover:bg-lne-elevated/40'
              }`}
            >
              {/* Old Line Number */}
              <div className="w-10 px-2 py-0.5 text-right text-lne-text-muted select-none bg-lne-surface/50 border-r border-lne-border/60 text-[11px]">
                {line.oldLine || ''}
              </div>

              {/* New Line Number */}
              <div className="w-10 px-2 py-0.5 text-right text-lne-text-muted select-none bg-lne-surface/50 border-r border-lne-border/60 text-[11px]">
                {line.newLine || ''}
              </div>

              {/* Prefix +/- */}
              <div className="w-6 py-0.5 text-center font-bold select-none text-[11px]">
                {isAdd ? '+' : isDel ? '-' : ' '}
              </div>

              {/* Line Code Text */}
              <div className="flex-1 px-2.5 py-0.5 overflow-x-auto whitespace-pre text-xs">
                {line.text}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
