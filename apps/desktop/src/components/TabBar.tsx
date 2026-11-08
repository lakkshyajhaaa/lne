import React from 'react';
import { X, FileText } from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext.js';

export const TabBar: React.FC = () => {
  const { openTabs, activeFilePath, isDirty, openFile, closeTab } = useWorkspace();

  if (openTabs.length === 0) return null;

  return (
    <div className="h-9 border-b border-slate-800 bg-slate-950/60 flex items-center overflow-x-auto select-none px-2 gap-1">
      {openTabs.map((path) => {
        const isActive = activeFilePath === path;
        const filename = path.split('/').filter(Boolean).pop()?.replace(/\.(md|markdown)$/i, '') || path;

        return (
          <div
            key={path}
            onClick={() => openFile(path)}
            className={`group h-7 px-2.5 rounded-t-md flex items-center gap-1.5 text-xs cursor-pointer border-t-2 transition-all ${
              isActive
                ? 'bg-[#090d16] border-blue-500 text-white font-medium shadow-sm'
                : 'border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-900/50'
            }`}
          >
            <FileText className={`w-3.5 h-3.5 ${isActive ? 'text-blue-400' : 'text-slate-500'}`} />
            <span className="truncate max-w-[140px]">{filename}</span>

            {isActive && isDirty && (
              <span className="w-1.5 h-1.5 rounded-full bg-blue-500" title="Unsaved changes" />
            )}

            <button
              onClick={(e) => {
                e.stopPropagation();
                closeTab(path);
              }}
              className="p-0.5 ml-1 rounded hover:bg-slate-800 text-slate-500 hover:text-white opacity-0 group-hover:opacity-100 transition-opacity"
              title="Close Tab"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
