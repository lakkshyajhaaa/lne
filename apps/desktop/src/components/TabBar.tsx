import React from 'react';
import { X, FileText, PenTool } from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext.js';

export const TabBar: React.FC = () => {
  const { openTabs, activeFilePath, isDirty, openFile, closeTab } = useWorkspace();

  if (openTabs.length === 0) return null;

  return (
    <div className="h-10 border-b border-[#171717]/10 dark:border-white/10 bg-[#F7F5F0] dark:bg-[#171717] flex items-stretch overflow-x-auto select-none px-3 gap-1 transition-colors duration-200">
      {openTabs.map((path) => {
        const isActive = activeFilePath === path;
        const isCanvas = path.endsWith('.lnecanvas');
        const filename = path.split('/').filter(Boolean).pop()?.replace(/\.(md|markdown|lnecanvas)$/i, '') || path;

        return (
          <div
            key={path}
            onClick={() => openFile(path)}
            className={`group relative flex items-center gap-2 px-3.5 py-1 text-xs cursor-pointer transition-all duration-150 rounded-t-xl ${
              isActive
                ? 'bg-[#FFFFFF] dark:bg-[#20201D] text-[#171717] dark:text-[#F7F5F0] font-bold border-t border-x border-[#171717]/10 dark:border-white/10 shadow-[0_-1px_3px_rgba(0,0,0,0.02)]'
                : 'text-[#171717]/60 dark:text-[#F7F5F0]/60 hover:text-[#171717] dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/5 font-medium'
            }`}
          >
            {/* Active tab top indicator */}
            {isActive && (
              <span className="absolute top-0 left-2 right-2 h-0.5 bg-[#FFCA08] rounded-full" />
            )}

            {isCanvas ? (
              <PenTool className={`w-3.5 h-3.5 shrink-0 ${isActive ? 'text-[#FF5B18]' : 'text-[#FFCA08]'}`} />
            ) : (
              <FileText className={`w-3.5 h-3.5 shrink-0 ${isActive ? 'text-[#FF5B18]' : 'opacity-40'}`} />
            )}

            <span className="truncate max-w-[140px] sm:max-w-[200px] font-sans">
              {filename}
            </span>

            {/* Unsaved indicator */}
            {isActive && isDirty ? (
              <span className="w-1.5 h-1.5 rounded-full bg-[#FF5B18] shrink-0" title="Unsaved changes" />
            ) : null}

            {/* Close Tab Control */}
            <button
              onClick={(e) => {
                e.stopPropagation();
                closeTab(path);
              }}
              className="p-1 -mr-1 rounded-full hover:bg-black/10 dark:hover:bg-white/10 text-[#171717]/40 dark:text-white/40 hover:text-[#171717] dark:hover:text-white opacity-0 group-hover:opacity-100 transition-opacity"
              title="Close Tab"
            >
              <X className="w-3 h-3 stroke-[2]" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
