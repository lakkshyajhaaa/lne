import React from 'react';
import { X } from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext.js';

export const TabBar: React.FC = () => {
  const { openTabs, activeFilePath, isDirty, openFile, closeTab } = useWorkspace();

  if (openTabs.length === 0) return null;

  return (
    <div className="h-10 border-b border-lne-border bg-lne-paper/60 backdrop-blur-sm flex items-center overflow-x-auto select-none px-2.5 gap-1.5 transition-colors duration-200">
      {openTabs.map((path) => {
        const isActive = activeFilePath === path;
        const filename = path.split('/').filter(Boolean).pop()?.replace(/\.(md|markdown)$/i, '') || path;

        return (
          <div
            key={path}
            onClick={() => openFile(path)}
            className={`group h-8 px-3 rounded-lg flex items-center gap-2 text-xs cursor-pointer border transition-all duration-150 ${
              isActive
                ? 'bg-lne-surface border-lne-border text-lne-text font-medium shadow-tactile-sm'
                : 'border-transparent text-lne-text-secondary hover:text-lne-text hover:bg-lne-elevated/60'
            }`}
          >
            <span className={`w-2 h-2 rounded-full transition-colors ${isActive ? 'bg-lne-accent' : 'bg-lne-border-strong group-hover:bg-lne-text-muted'}`} />
            <span className="truncate max-w-[150px] font-sans">{filename}</span>

            {isActive && isDirty && (
              <span className="w-1.5 h-1.5 rounded-full bg-brand-lemon animate-pulse" title="Unsaved changes" />
            )}

            <button
              onClick={(e) => {
                e.stopPropagation();
                closeTab(path);
              }}
              className="p-1 ml-1 rounded-md hover:bg-lne-elevated text-lne-text-muted hover:text-lne-text opacity-0 group-hover:opacity-100 transition-all"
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
