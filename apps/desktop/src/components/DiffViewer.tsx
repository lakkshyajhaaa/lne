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
    <div className="flex flex-col h-full bg-[var(--ws-surface)] border border-[var(--ws-border)] rounded-xl overflow-hidden font-mono text-xs select-text">
      {/* Diff Header */}
      <div className="flex items-center justify-between px-4 py-2 bg-[var(--ws-bg-deep)] border-b border-[var(--ws-border)] font-sans">
        <div className="flex items-center gap-2.5 min-w-0">
          <FileCode className="w-4 h-4 text-[var(--ws-text-secondary)] shrink-0" strokeWidth={1.5} />
          <span className="font-medium text-[var(--ws-text-primary)] truncate">{diff.file}</span>
          <div className="flex items-center gap-1.5 font-mono text-[11px] tabular-nums shrink-0">
            <span className="px-1.5 py-0.5 rounded bg-emerald-500/10 text-[var(--ws-positive)] font-medium">
              +{additions}
            </span>
            <span className="px-1.5 py-0.5 rounded bg-rose-500/10 text-[var(--ws-negative)] font-medium">
              -{deletions}
            </span>
          </div>
        </div>

        {onToggleStage && (
          <button
            onClick={onToggleStage}
            className="h-7 flex items-center gap-1.5 px-3 rounded-lg text-xs font-medium border border-[var(--ws-border)] bg-[var(--ws-surface)] dark:bg-[var(--ws-raised)] hover:border-[var(--ws-border-strong)] text-[var(--ws-text-primary)] ws-transition shrink-0"
          >
            {isStaged ? <Minus className="w-3.5 h-3.5" strokeWidth={1.5} /> : <Plus className="w-3.5 h-3.5" strokeWidth={1.5} />}
            <span>{isStaged ? 'Unstage' : 'Stage'}</span>
          </button>
        )}
      </div>

      {/* Diff Content Lines */}
      <div className="flex-1 overflow-auto divide-y divide-[var(--ws-border)] leading-relaxed font-mono tabular-nums">
        {diff.lines.map((line, idx) => {
          if (line.type === 'header') {
            return (
              <div key={idx} className="bg-[var(--ws-raised)] text-[var(--ws-text-secondary)] px-4 py-1 text-[11px]">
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
                  ? 'bg-emerald-500/10 text-[var(--ws-positive)]'
                  : isDel
                  ? 'bg-rose-500/10 text-[var(--ws-negative)]'
                  : 'text-[var(--ws-text-secondary)] hover:bg-[var(--ws-raised)]'
              }`}
            >
              <div className="w-10 px-2 py-0.5 text-right text-[var(--ws-text-muted)] select-none border-r border-[var(--ws-border)] text-[11px]">
                {line.oldLine || ''}
              </div>
              <div className="w-10 px-2 py-0.5 text-right text-[var(--ws-text-muted)] select-none border-r border-[var(--ws-border)] text-[11px]">
                {line.newLine || ''}
              </div>
              <div className="w-6 py-0.5 text-center select-none text-[11px]">
                {isAdd ? '+' : isDel ? '-' : ' '}
              </div>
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
