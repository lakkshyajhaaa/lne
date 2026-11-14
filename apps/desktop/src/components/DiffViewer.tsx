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
    <div className="flex flex-col h-full bg-[#FFFFFF] dark:bg-[#1E1E1C] border border-[#171717]/10 dark:border-white/10 rounded-2xl overflow-hidden font-mono text-xs select-text shadow-xs">
      {/* Diff Header */}
      <div className="flex items-center justify-between px-4 py-2.5 bg-[#F7F5F0] dark:bg-[#252522] border-b border-[#171717]/10 dark:border-white/10 font-sans">
        <div className="flex items-center gap-2.5">
          <FileCode className="w-4 h-4 text-[#FF5B18]" />
          <span className="font-bold text-[#171717] dark:text-[#F7F5F0]">{diff.file}</span>
          <div className="flex items-center gap-1.5 ml-2 font-mono text-[11px]">
            <span className="px-2 py-0.5 rounded-full bg-[#B6DD91]/30 text-[#2E5516] dark:text-[#B6DD91] font-bold">
              +{additions}
            </span>
            <span className="px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-700 dark:text-rose-300 font-bold">
              -{deletions}
            </span>
          </div>
        </div>

        {onToggleStage && (
          <button
            onClick={onToggleStage}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-sans font-bold transition-all shadow-xs ${
              isStaged
                ? 'bg-white dark:bg-[#20201D] hover:bg-[#F5ECCC] text-[#171717] dark:text-white border border-[#171717]/10'
                : 'bg-[#171717] dark:bg-[#FFCA08] hover:bg-[#FF5B18] text-white dark:text-[#171717]'
            }`}
          >
            {isStaged ? <Minus className="w-3.5 h-3.5 text-[#FFCA08]" /> : <Plus className="w-3.5 h-3.5" />}
            <span>{isStaged ? 'Unstage' : 'Stage Changes'}</span>
          </button>
        )}
      </div>

      {/* Diff Content Lines */}
      <div className="flex-1 overflow-auto divide-y divide-[#171717]/5 dark:divide-white/5 leading-relaxed font-mono">
        {diff.lines.map((line, idx) => {
          if (line.type === 'header') {
            return (
              <div key={idx} className="bg-[#B8DDE0]/30 dark:bg-white/5 text-[#FF5B18] px-4 py-1 font-bold text-[11px] border-b border-[#171717]/10 dark:border-white/10">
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
                  ? 'bg-[#B6DD91]/15 text-[#2E5516] dark:text-[#B6DD91]'
                  : isDel
                  ? 'bg-rose-500/10 text-rose-700 dark:text-rose-300'
                  : 'text-[#171717]/80 dark:text-[#F7F5F0]/80 hover:bg-black/5 dark:hover:bg-white/5'
              }`}
            >
              {/* Old Line Number */}
              <div className="w-10 px-2 py-0.5 text-right opacity-40 select-none bg-black/5 dark:bg-white/5 border-r border-[#171717]/10 dark:border-white/10 text-[11px]">
                {line.oldLine || ''}
              </div>

              {/* New Line Number */}
              <div className="w-10 px-2 py-0.5 text-right opacity-40 select-none bg-black/5 dark:bg-white/5 border-r border-[#171717]/10 dark:border-white/10 text-[11px]">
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
