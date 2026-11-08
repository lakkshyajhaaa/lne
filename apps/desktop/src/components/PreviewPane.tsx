import React, { useEffect, useRef } from 'react';
import mermaid from 'mermaid';
import { renderMarkdownToHtml } from '@lne/renderer';
import { useWorkspace } from '../context/WorkspaceContext.js';

mermaid.initialize({
  startOnLoad: false,
  theme: 'dark',
  securityLevel: 'loose',
  fontFamily: 'Inter, sans-serif',
});

export const PreviewPane: React.FC = () => {
  const { activeContent, openFile, setSearchQuery, setActiveSidebarTab } = useWorkspace();
  const containerRef = useRef<HTMLDivElement>(null);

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
        el.innerHTML = `<div class="p-3 bg-red-950/40 border border-red-500/30 rounded text-red-400 text-xs font-mono">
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
          // Open target note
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
  }, [htmlContent, openFile, setSearchQuery, setActiveSidebarTab]);

  return (
    <div className="flex-1 h-full flex flex-col bg-lne-surface overflow-hidden transition-colors duration-200">
      <div className="flex items-center justify-between px-4 py-1.5 border-b border-lne-border bg-lne-paper/60 text-[11px] font-mono text-lne-text-muted">
        <span className="flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-lne-accent" />
          <span>Technical Live Preview</span>
        </span>
        <span className="text-lne-accent font-medium">KaTeX + Mermaid</span>
      </div>
      <div className="flex-1 overflow-y-auto px-6 sm:px-10 py-8 select-text">
        <div
          ref={containerRef}
          dangerouslySetInnerHTML={{ __html: htmlContent }}
          className="markdown-preview max-w-3xl mx-auto text-lne-text text-sm leading-relaxed"
        />
      </div>
    </div>
  );
};
