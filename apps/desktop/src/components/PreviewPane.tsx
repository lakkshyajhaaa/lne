import React, { useEffect, useRef } from 'react';
import mermaid from 'mermaid';
import { renderMarkdownToHtml } from '@lne/renderer';
import { useWorkspace } from '../context/WorkspaceContext.js';

export const PreviewPane: React.FC = () => {
  const { activeContent, theme, openFile, setSearchQuery, setActiveSidebarTab } = useWorkspace();
  const containerRef = useRef<HTMLDivElement>(null);

  // Initialize mermaid with theme support
  useEffect(() => {
    mermaid.initialize({
      startOnLoad: false,
      theme: theme === 'dark' ? 'dark' : 'neutral',
      securityLevel: 'loose',
      fontFamily: '"Instrument Sans", Inter, sans-serif',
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

  return (
    <div className="flex-1 h-full flex flex-col bg-lne-paper overflow-hidden transition-colors duration-200">
      {/* Top Preview Sub-header */}
      <div className="flex items-center justify-between px-4 py-2 border-b border-lne-border bg-lne-surface/70 backdrop-blur-sm text-xs font-mono text-lne-text-muted">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-brand-sage" />
          <span className="font-sans font-medium text-lne-text text-xs">Formatted Reading Surface</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="px-2 py-0.5 rounded-full bg-brand-powder/50 dark:bg-lne-elevated text-[11px] text-lne-text-secondary">
            KaTeX + Mermaid AST
          </span>
        </div>
      </div>

      {/* Rendered Document Body */}
      <div className="flex-1 overflow-y-auto px-6 sm:px-12 lg:px-16 py-10 select-text">
        <div
          ref={containerRef}
          dangerouslySetInnerHTML={{ __html: htmlContent }}
          className="markdown-preview max-w-3xl mx-auto text-lne-text text-sm leading-relaxed"
        />
      </div>
    </div>
  );
};
