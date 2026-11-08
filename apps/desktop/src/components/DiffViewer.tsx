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
    <div className="flex flex-col h-full bg-lne-paper border border-lne-border rounded-lg overflow-hidden font-mono text-xs select-text">
      {/* Diff Header */}
      <div className="flex items-center justify-between px-3 py-2 bg-lne-surface border-b border-lne-border font-sans">
        <div className="flex items-center gap-2">
          <FileCode className="w-4 h-4 text-lne-accent" />
          <span className="font-semibold text-lne-text">{diff.file}</span>
          <div className="flex items-center gap-1.5 ml-2 font-mono text-[11px]">
            <span className="text-emerald-500 font-medium">+{additions}</span>
            <span className="text-red-500 font-medium">-{deletions}</span>
          </div>
        </div>

        {onToggleStage && (
          <button
            onClick={onToggleStage}
            className={`flex items-center gap-1 px-2.5 py-1 rounded text-xs font-sans transition-colors ${
              isStaged
                ? 'bg-lne-paper hover:bg-lne-elevated text-lne-text border border-lne-border'
                : 'bg-lne-accent hover:bg-lne-accent-hover text-white shadow-sm'
            }`}
          >
            {isStaged ? <Minus className="w-3 h-3 text-amber-500" /> : <Plus className="w-3 h-3" />}
            <span>{isStaged ? 'Unstage' : 'Stage Changes'}</span>
          </button>
        )}
      </div>

      {/* Diff Content Lines */}
      <div className="flex-1 overflow-auto divide-y divide-lne-border/40 leading-relaxed">
        {diff.lines.map((line, idx) => {
          if (line.type === 'header') {
            return (
              <div key={idx} className="bg-lne-elevated text-lne-accent px-3 py-1 font-bold text-[11px] border-b border-lne-border/60">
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
                  ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                  : isDel
                  ? 'bg-red-500/10 text-red-600 dark:text-red-400'
                  : 'text-lne-text-secondary hover:bg-lne-elevated/40'
              }`}
            >
              {/* Old Line Number */}
              <div className="w-10 px-2 py-0.5 text-right text-lne-text-muted select-none bg-lne-surface/40 border-r border-lne-border">
                {line.oldLine || ''}
              </div>

              {/* New Line Number */}
              <div className="w-10 px-2 py-0.5 text-right text-lne-text-muted select-none bg-lne-surface/40 border-r border-lne-border">
                {line.newLine || ''}
              </div>

              {/* Prefix +/- */}
              <div className="w-6 py-0.5 text-center font-bold select-none">
                {isAdd ? '+' : isDel ? '-' : ' '}
              </div>

              {/* Line Code Text */}
              <div className="flex-1 px-2 py-0.5 overflow-x-auto whitespace-pre">
                {line.text}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
