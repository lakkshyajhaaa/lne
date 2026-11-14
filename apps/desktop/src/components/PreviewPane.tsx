import React, { useEffect, useRef } from 'react';
import mermaid from 'mermaid';
import { Edit3, List } from 'lucide-react';
import { renderMarkdownToHtml } from '@lne/renderer';
import { useWorkspace } from '../context/WorkspaceContext.js';

export const PreviewPane: React.FC = () => {
  const {
    activeContent,
    theme,
    viewMode,
    setViewMode,
    isInspectorOpen,
    setIsInspectorOpen,
    openFile,
    setSearchQuery,
    setActiveSidebarTab,
  } = useWorkspace();
  const containerRef = useRef<HTMLDivElement>(null);

  // Initialize mermaid with theme support and Manrope font
  useEffect(() => {
    mermaid.initialize({
      startOnLoad: false,
      theme: theme === 'dark' ? 'dark' : 'neutral',
      securityLevel: 'loose',
      fontFamily: '"Manrope", system-ui, sans-serif',
    });
  }, [theme]);

  const htmlContent = renderMarkdownToHtml(activeContent);

  // Render Mermaid diagrams asynchronously after DOM updates
  useEffect(() => {
    if (!containerRef.current) return;

    const diagramContainers = containerRef.current.querySelectorAll('.mermaid-diagram-container');
    diagramContainers.forEach(async (el, idx) => {
      const preEl = el.querySelector('pre.mermaid');
      const code = preEl?.textContent?.trim() || el.getAttribute('data-mermaid-code');
      if (!code) return;

      const id = `mermaid-svg-${idx}-${Date.now()}`;
      try {
        const { svg } = await mermaid.render(id, code);
        el.innerHTML = svg;
      } catch (err: any) {
        el.innerHTML = `<div class="p-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-500/30 rounded-xl text-red-600 dark:text-red-400 text-xs font-mono">
          <div class="font-bold mb-1">Mermaid Syntax Error</div>
          <div>${err.message || 'Diagram syntax parsing failed'}</div>
        </div>`;
      }
    });

    // Intercept clicks on wikilinks
    const wikilinks = containerRef.current.querySelectorAll('.wikilink');
    wikilinks.forEach((link) => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        const target = link.getAttribute('data-target');
        if (target) {
          openFile(target.endsWith('.md') ? target : `/${target}.md`);
        }
      });
    });

    // Intercept clicks on tags
    const tags = containerRef.current.querySelectorAll('.lne-tag');
    tags.forEach((tagEl) => {
      tagEl.addEventListener('click', (e) => {
        e.preventDefault();
        const tag = tagEl.getAttribute('data-tag');
        if (tag) {
          setSearchQuery(`tag:${tag}`);
          setActiveSidebarTab('search');
        }
      });
    });
  }, [htmlContent, openFile, setSearchQuery, setActiveSidebarTab, theme]);

  const handleDoubleClick = (e: React.MouseEvent) => {
    const target = e.target as HTMLElement;
    if (
      target.closest('a') ||
      target.closest('button') ||
      target.closest('.wikilink') ||
      target.closest('.lne-tag') ||
      target.closest('pre') ||
      target.closest('code')
    ) {
      return;
    }
    setViewMode('edit');
  };

  return (
    <div className="flex-1 h-full flex flex-col bg-[#F7F5F0] dark:bg-[#1E1E1C] overflow-hidden relative transition-colors duration-200">
      {/* Contextual Reading Surface Actions in Preview Mode */}
      {viewMode === 'preview' && (
        <div className="absolute top-4 right-6 z-20 flex items-center gap-2 pointer-events-auto">
          {!isInspectorOpen && (
            <button
              onClick={() => setIsInspectorOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#FFFFFF]/90 dark:bg-[#252522]/90 backdrop-blur-md border border-[#171717]/10 dark:border-white/10 hover:border-[#171717]/30 dark:hover:border-white/30 text-xs text-[#171717]/70 dark:text-white/70 hover:text-[#171717] dark:hover:text-white shadow-xs transition-all"
              title="Show Document Outline & Backlinks"
            >
              <List className="w-3.5 h-3.5 text-[#FF5B18]" />
              <span className="hidden sm:inline">Outline</span>
            </button>
          )}

          <button
            onClick={() => setViewMode('edit')}
            className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#FFFFFF]/90 dark:bg-[#252522]/90 backdrop-blur-md border border-[#171717]/15 dark:border-white/15 hover:border-[#171717] dark:hover:border-white text-xs font-bold text-[#171717] dark:text-[#F7F5F0] hover:text-[#FF5B18] shadow-sm hover:scale-102 active:scale-98 transition-all"
            title="Edit Document (Double-click text or press Ctrl+E)"
          >
            <Edit3 className="w-3.5 h-3.5 text-[#FF5B18]" />
            <span>Edit note</span>
            <span className="text-[10px] opacity-40 font-mono hidden sm:inline">⌘E</span>
          </button>
        </div>
      )}

      {/* Rendered Document Body */}
      <div className="flex-1 overflow-y-auto px-6 sm:px-12 md:px-16 lg:px-24 py-10 select-text">
        <div
          ref={containerRef}
          onDoubleClick={handleDoubleClick}
          dangerouslySetInnerHTML={{ __html: htmlContent }}
          className="markdown-preview max-w-3xl mx-auto text-[#171717] dark:text-[#F7F5F0] text-sm leading-relaxed"
        />
      </div>
    </div>
  );
};
