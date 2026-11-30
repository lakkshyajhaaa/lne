import React, { useState, useRef, useEffect } from 'react';
import { GripVertical } from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext.js';
import { EditorPane } from './EditorPane.js';
import { PreviewPane } from './PreviewPane.js';
import { CanvasWorkspace } from './canvas/CanvasWorkspace.js';

export const SplitView: React.FC = () => {
  const { splitRatio, setSplitRatio, activeFilePath } = useWorkspace();
  const isCanvasFile = Boolean(activeFilePath?.endsWith('.lnecanvas'));
  const containerRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [mobileActiveTab, setMobileActiveTab] = useState<'editor' | 'preview'>('editor');

  useEffect(() => {
    const checkViewport = () => {
      setIsMobile(window.innerWidth < 768);
    };
    checkViewport();
    window.addEventListener('resize', checkViewport);
    return () => window.removeEventListener('resize', checkViewport);
  }, []);

  useEffect(() => {
    if (!isDragging) return;

    const handleMouseMove = (e: MouseEvent) => {
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const currentX = e.clientX - rect.left;
      const newRatio = currentX / rect.width;
      setSplitRatio(newRatio);
    };

    const handleMouseUp = () => {
      setIsDragging(false);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging, setSplitRatio]);

  if (isMobile) {
    return (
      <div className="flex-1 flex flex-col h-full overflow-hidden bg-[var(--ws-surface)]">
        <div className="h-10 px-4 bg-[var(--ws-bg-deep)] border-b border-[var(--ws-border)] flex items-center justify-between text-xs">
          <span className="text-[var(--ws-text-secondary)]">Split view</span>
          <div className="flex items-center p-0.5 rounded-lg bg-[var(--ws-bg)] border border-[var(--ws-border)] gap-1">
            <button
              onClick={() => setMobileActiveTab('editor')}
              className={`px-2.5 py-1 rounded-[6px] text-xs font-medium ws-transition ${
                mobileActiveTab === 'editor'
                  ? 'bg-[var(--ws-surface)] dark:bg-[var(--ws-raised)] text-[var(--ws-text-primary)]'
                  : 'text-[var(--ws-text-secondary)]'
              }`}
            >
              {isCanvasFile ? 'Source' : 'Editor'}
            </button>
            <button
              onClick={() => setMobileActiveTab('preview')}
              className={`px-2.5 py-1 rounded-[6px] text-xs font-medium ws-transition ${
                mobileActiveTab === 'preview'
                  ? 'bg-[var(--ws-surface)] dark:bg-[var(--ws-raised)] text-[var(--ws-text-primary)]'
                  : 'text-[var(--ws-text-secondary)]'
              }`}
            >
              {isCanvasFile ? 'Canvas' : 'Preview'}
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-hidden">
          {mobileActiveTab === 'editor' ? (
            <EditorPane />
          ) : isCanvasFile ? (
            <CanvasWorkspace />
          ) : (
            <PreviewPane />
          )}
        </div>
      </div>
    );
  }

  const leftPercent = `${(splitRatio * 100).toFixed(1)}%`;
  const rightPercent = `${((1 - splitRatio) * 100).toFixed(1)}%`;

  return (
    <div
      ref={containerRef}
      className={`flex-1 flex flex-row h-full overflow-hidden relative ${
        isDragging ? 'select-none cursor-col-resize' : ''
      }`}
    >
      <div style={{ width: leftPercent }} className="h-full overflow-hidden min-w-[280px]">
        <EditorPane />
      </div>

      <div
        onMouseDown={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        className={`w-1 shrink-0 bg-[var(--ws-border)] hover:bg-[var(--ws-accent)] cursor-col-resize relative group ws-transition z-20 ${
          isDragging ? 'bg-[var(--ws-accent)]' : ''
        }`}
        title="Drag to resize panes"
      >
        <div
          className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-4 h-8 rounded-md bg-[var(--ws-surface)] border border-[var(--ws-border-strong)] flex items-center justify-center ws-transition pointer-events-none ${
            isDragging ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
          }`}
        >
          <GripVertical className="w-3 h-3 text-[var(--ws-text-muted)]" strokeWidth={1.5} />
        </div>
      </div>

      <div style={{ width: rightPercent }} className="h-full overflow-hidden min-w-[280px]">
        {isCanvasFile ? <CanvasWorkspace /> : <PreviewPane />}
      </div>

      {isDragging && (
        <div className="absolute inset-0 z-50 cursor-col-resize select-none pointer-events-auto" />
      )}
    </div>
  );
};
