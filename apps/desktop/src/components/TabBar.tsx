import React from 'react';
import { X, FileText, PenTool } from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext.js';

export const TabBar: React.FC = () => {
  const { openTabs, activeFilePath, isDirty, openFile, closeTab } = useWorkspace();

  if (openTabs.length === 0) return null;

  return (
    <div className="h-10 border-b border-[var(--ws-border)] bg-[var(--ws-bg-deep)] flex items-stretch overflow-x-auto select-none px-3 gap-1 ws-transition">
      {openTabs.map((path) => {
        const isActive = activeFilePath === path;
        const isCanvas = path.endsWith('.lnecanvas');
        const filename = path.split('/').filter(Boolean).pop()?.replace(/\.(md|markdown|lnecanvas)$/i, '') || path;

        return (
          <div
            key={path}
            onClick={() => openFile(path)}
            className={`group relative flex items-center gap-2 px-3 py-1 text-[13px] cursor-pointer ws-transition rounded-t-lg ${
              isActive
                ? 'bg-[var(--ws-surface)] text-[var(--ws-text-primary)] font-medium border-t border-x border-[var(--ws-border)]'
                : 'text-[var(--ws-text-secondary)] hover:text-[var(--ws-text-primary)] hover:bg-[var(--ws-raised)] font-normal'
            }`}
          >
            {isActive && (
              <span className="absolute top-0 left-2 right-2 h-0.5 bg-[var(--ws-accent)] rounded-full" />
            )}

            {isCanvas ? (
              <PenTool
                className={`w-4 h-4 shrink-0 ${isActive ? 'text-[var(--ws-accent)]' : 'text-[var(--ws-text-muted)]'}`}
                strokeWidth={1.5}
              />
            ) : (
              <FileText
                className={`w-4 h-4 shrink-0 ${isActive ? 'text-[var(--ws-accent)]' : 'text-[var(--ws-text-muted)]'}`}
                strokeWidth={1.5}
              />
            )}

            <span className="truncate max-w-[160px] sm:max-w-[200px]">
              {filename}
            </span>

            {isActive && isDirty ? (
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--ws-accent)] shrink-0" title="Unsaved changes" />
            ) : null}

            <button
              onClick={(e) => {
                e.stopPropagation();
                closeTab(path);
              }}
              className={`p-0.5 rounded text-[var(--ws-text-muted)] hover:text-[var(--ws-text-primary)] hover:bg-[var(--ws-raised)] ws-transition ${
                isActive ? 'opacity-70 sm:opacity-0 sm:group-hover:opacity-100' : 'opacity-0 group-hover:opacity-100'
              }`}
              title="Close tab"
            >
              <X className="w-3.5 h-3.5" strokeWidth={1.5} />
            </button>
          </div>
        );
      })}
    </div>
  );
};
