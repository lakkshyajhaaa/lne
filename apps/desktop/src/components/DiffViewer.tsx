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
    <div className="flex flex-col h-full bg-slate-950 border border-slate-800 rounded-lg overflow-hidden font-mono text-xs select-text">
      {/* Diff Header */}
      <div className="flex items-center justify-between px-3 py-2 bg-slate-900 border-b border-slate-800 font-sans">
        <div className="flex items-center gap-2">
          <FileCode className="w-4 h-4 text-blue-400" />
          <span className="font-semibold text-slate-200">{diff.file}</span>
          <div className="flex items-center gap-1.5 ml-2 font-mono text-[11px]">
            <span className="text-emerald-400 font-medium">+{additions}</span>
            <span className="text-red-400 font-medium">-{deletions}</span>
          </div>
        </div>

        {onToggleStage && (
          <button
            onClick={onToggleStage}
            className={`flex items-center gap-1 px-2.5 py-1 rounded text-xs font-sans transition-colors ${
              isStaged
                ? 'bg-slate-800 hover:bg-slate-700 text-slate-300'
                : 'bg-blue-600 hover:bg-blue-500 text-white'
            }`}
          >
            {isStaged ? <Minus className="w-3 h-3 text-amber-400" /> : <Plus className="w-3 h-3" />}
            <span>{isStaged ? 'Unstage' : 'Stage Changes'}</span>
          </button>
        )}
      </div>

      {/* Diff Content Lines */}
      <div className="flex-1 overflow-auto divide-y divide-slate-900/60 leading-relaxed">
        {diff.lines.map((line, idx) => {
          if (line.type === 'header') {
            return (
              <div key={idx} className="bg-blue-950/40 text-blue-300 px-3 py-1 font-bold text-[11px]">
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
                  ? 'bg-emerald-950/30 text-emerald-300'
                  : isDel
                  ? 'bg-red-950/30 text-red-300'
                  : 'text-slate-400 hover:bg-slate-900/30'
              }`}
            >
              {/* Old Line Number */}
              <div className="w-10 px-2 py-0.5 text-right text-slate-600 select-none bg-slate-950/40 border-r border-slate-900">
                {line.oldLine || ''}
              </div>

              {/* New Line Number */}
              <div className="w-10 px-2 py-0.5 text-right text-slate-600 select-none bg-slate-950/40 border-r border-slate-900">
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
