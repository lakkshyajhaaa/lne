import React, { useState, useRef, useEffect } from 'react';
import { GripVertical } from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext.js';
import { EditorPane } from './EditorPane.js';
import { PreviewPane } from './PreviewPane.js';

export const SplitView: React.FC = () => {
  const { splitRatio, setSplitRatio } = useWorkspace();
  const containerRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [mobileActiveTab, setMobileActiveTab] = useState<'editor' | 'preview'>('editor');

  // Detect small viewport (< 768px)
  useEffect(() => {
    const checkViewport = () => {
      setIsMobile(window.innerWidth < 768);
    };
    checkViewport();
    window.addEventListener('resize', checkViewport);
    return () => window.removeEventListener('resize', checkViewport);
  }, []);

  // Split Divider Dragging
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

  // Mobile / Narrow Viewport Adaptation (< 768px)
  // Prevents squeezing two panels into a narrow phone screen
  if (isMobile) {
    return (
      <div className="flex-1 flex flex-col h-full overflow-hidden bg-lne-surface">
        {/* Mobile Split Switcher Notice */}
        <div className="h-9 px-4 bg-[#F5ECCC] dark:bg-[#252522] border-b border-[#171717]/10 dark:border-white/10 flex items-center justify-between text-xs font-sans">
          <span className="text-[#171717]/70 dark:text-white/70">
            Split Mode: Switch View
          </span>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setMobileActiveTab('editor')}
              className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold transition-all ${
                mobileActiveTab === 'editor'
                  ? 'bg-[#171717] text-white dark:bg-[#FFCA08] dark:text-[#171717]'
                  : 'text-[#171717]/60 dark:text-white/60'
              }`}
            >
              Editor
            </button>
            <button
              onClick={() => setMobileActiveTab('preview')}
              className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold transition-all ${
                mobileActiveTab === 'preview'
                  ? 'bg-[#171717] text-white dark:bg-[#FFCA08] dark:text-[#171717]'
                  : 'text-[#171717]/60 dark:text-white/60'
              }`}
            >
              Preview
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-hidden">
          {mobileActiveTab === 'editor' ? <EditorPane /> : <PreviewPane />}
        </div>
      </div>
    );
  }

  // Desktop / Tablet Split View with Adjustable Hairline Divider
  const leftPercent = `${(splitRatio * 100).toFixed(1)}%`;
  const rightPercent = `${((1 - splitRatio) * 100).toFixed(1)}%`;

  return (
    <div
      ref={containerRef}
      className={`flex-1 flex flex-row h-full overflow-hidden relative ${
        isDragging ? 'select-none cursor-col-resize' : ''
      }`}
    >
      {/* Left: Source Editor */}
      <div
        style={{ width: leftPercent }}
        className="h-full overflow-hidden min-w-[280px]"
      >
        <EditorPane />
      </div>

      {/* Interactive Hairline Divider */}
      <div
        onMouseDown={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        className={`w-1.5 shrink-0 bg-[#171717]/10 dark:bg-white/10 hover:bg-[#FFCA08] dark:hover:bg-[#FFCA08] cursor-col-resize relative group transition-colors z-20 ${
          isDragging ? 'bg-[#FFCA08] dark:bg-[#FFCA08]' : ''
        }`}
        title="Drag to adjust split proportions"
      >
        {/* Subtle Grip Handle indicator */}
        <div
          className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-4 h-9 rounded-full bg-[#FFFFFF] dark:bg-[#252522] border border-[#171717]/15 dark:border-white/15 flex items-center justify-center transition-opacity shadow-sm pointer-events-none ${
            isDragging ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
          }`}
        >
          <GripVertical className="w-3 h-3 text-[#171717]/50 dark:text-white/50" />
        </div>
      </div>

      {/* Right: Rendered Preview */}
      <div
        style={{ width: rightPercent }}
        className="h-full overflow-hidden min-w-[280px]"
      >
        <PreviewPane />
      </div>

      {/* Dragging protective overlay to keep pointer events smooth */}
      {isDragging && (
        <div className="absolute inset-0 z-50 cursor-col-resize select-none pointer-events-auto" />
      )}
    </div>
  );
};
