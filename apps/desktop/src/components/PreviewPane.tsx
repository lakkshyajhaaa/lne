import React, { useEffect, useRef } from 'react';
import mermaid from 'mermaid';
import { Edit3 } from 'lucide-react';
import { renderMarkdownToHtml } from '@lne/renderer';
import { deserializeCanvasDocument, exportToSvg } from '@lne/canvas';
import { useWorkspace } from '../context/WorkspaceContext.js';

export const PreviewPane: React.FC = () => {
  const {
    activeContent,
    fsAdapter,
    graphData,
    theme,
    viewMode,
    setViewMode,
    openFile,
    setSearchQuery,
    setActiveSidebarTab,
  } = useWorkspace();
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const isDark = theme === 'dark';
    mermaid.initialize({
      startOnLoad: false,
      theme: 'base',
      securityLevel: 'loose',
      fontFamily: '"Manrope", system-ui, sans-serif',
      themeVariables: isDark
        ? {
            background: '#20201d',
            primaryColor: '#262624',
            primaryTextColor: '#f7f5f0',
            primaryBorderColor: 'rgba(247, 245, 240, 0.22)',
            secondaryColor: '#20201d',
            tertiaryColor: '#262624',
            lineColor: '#b8b8b5',
            textColor: '#f7f5f0',
            mainBkg: '#262624',
            nodeBorder: 'rgba(247, 245, 240, 0.22)',
            clusterBkg: '#171717',
            clusterBorder: 'rgba(247, 245, 240, 0.14)',
            edgeLabelBackground: '#20201d',
          }
        : {
            background: '#ffffff',
            primaryColor: '#f5eccc',
            primaryTextColor: '#171717',
            primaryBorderColor: 'rgba(23, 23, 23, 0.24)',
            secondaryColor: '#f7f5f0',
            tertiaryColor: '#f5eccc',
            lineColor: '#525252',
            textColor: '#171717',
            mainBkg: '#f5eccc',
            nodeBorder: 'rgba(23, 23, 23, 0.24)',
            clusterBkg: '#f7f5f0',
            clusterBorder: 'rgba(23, 23, 23, 0.14)',
            edgeLabelBackground: '#ffffff',
          },
    });
  }, [theme]);

  const htmlContent = renderMarkdownToHtml(activeContent);

  useEffect(() => {
    if (!containerRef.current) return;

    const diagramContainers = containerRef.current.querySelectorAll('.mermaid-diagram-container');
    diagramContainers.forEach(async (el, idx) => {
      const preEl = el.querySelector('pre.mermaid');
      const code = preEl?.textContent?.trim() || el.getAttribute('data-mermaid-code');
      if (!code) return;
      el.setAttribute('data-mermaid-code', code);

      const id = `mermaid-svg-${idx}-${Date.now()}`;
      try {
        const { svg } = await mermaid.render(id, code);
        el.innerHTML = svg;
      } catch (err: any) {
        el.innerHTML = `<div class="p-3 bg-[var(--ws-raised)] border border-[var(--ws-border)] rounded-lg text-[var(--ws-negative)] text-xs font-mono">
          <div class="font-medium mb-1">Mermaid syntax error</div>
          <div>${err.message || 'Diagram syntax parsing failed'}</div>
        </div>`;
      }
    });

    const wikilinks = containerRef.current.querySelectorAll('.wikilink');
    wikilinks.forEach((link) => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        const target = link.getAttribute('data-target');
        if (target) {
          openFile(target);
        }
      });
    });

    // Hydrate embedded .lnecanvas diagrams into live responsive SVGs
    const canvasEmbeds = containerRef.current.querySelectorAll('.lne-canvas-embed[data-canvas-target]');
    canvasEmbeds.forEach(async (embedEl) => {
      const target = embedEl.getAttribute('data-canvas-target');
      const slot = embedEl.querySelector('.lne-canvas-svg-slot');
      if (!target || !slot) return;

      const candidatePaths = [
        target.startsWith('/') ? target : `/${target}`,
        target.endsWith('.lnecanvas') ? target : `/${target}.lnecanvas`,
      ];

      let rawCanvas: string | null = null;
      for (const candidate of candidatePaths) {
        try {
          if (await fsAdapter.exists(candidate)) {
            rawCanvas = await fsAdapter.readFile(candidate);
            break;
          }
        } catch {
          // try next candidate
        }
      }

      if (!rawCanvas) return;
      try {
        const doc = deserializeCanvasDocument(rawCanvas);
        const svg = exportToSvg(doc, {
          theme: theme === 'dark' ? 'dark' : 'light',
          gridMode: 'dots',
          padding: 24,
        });
        slot.innerHTML = svg;
        const svgNode = slot.querySelector('svg');
        if (svgNode) {
          svgNode.style.width = '100%';
          svgNode.style.height = 'auto';
          svgNode.style.maxHeight = '420px';
          svgNode.style.display = 'block';
        }
      } catch {
        // leave card placeholder if invalid JSON
      }
    });

    // Hydrate embedded vault images
    const assetImgs = containerRef.current.querySelectorAll('img[data-lne-asset]');
    assetImgs.forEach(async (imgEl) => {
      const assetPath = imgEl.getAttribute('data-lne-asset');
      if (!assetPath) return;
      const normalized = assetPath.startsWith('/') ? assetPath : `/${assetPath}`;
      try {
        if (await fsAdapter.exists(normalized)) {
          const dataUrl = await fsAdapter.readFile(normalized);
          if (dataUrl.startsWith('data:') || dataUrl.startsWith('<svg')) {
            (imgEl as HTMLImageElement).src = dataUrl.startsWith('<svg')
              ? `data:image/svg+xml;utf8,${encodeURIComponent(dataUrl)}`
              : dataUrl;
          }
        }
      } catch {
        // ignore unreadable asset
      }
    });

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
  }, [htmlContent, fsAdapter, graphData, openFile, setSearchQuery, setActiveSidebarTab, theme]);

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
    <div className="flex-1 h-full flex flex-col bg-[var(--ws-surface)] overflow-hidden relative ws-transition">
      {/* Contextual Edit Trigger */}
      {viewMode === 'preview' && (
        <div className="absolute top-4 right-6 z-20 flex items-center gap-2 pointer-events-auto">
          <button
            onClick={() => setViewMode('edit')}
            className="h-8 flex items-center gap-2 px-3 rounded-lg bg-[var(--ws-bg)] border border-[var(--ws-border)] hover:border-[var(--ws-border-strong)] text-xs font-medium text-[var(--ws-text-primary)] ws-transition active:scale-[0.98]"
            title="Edit document (Double-click or press ⌘E)"
          >
            <Edit3 className="w-4 h-4 text-[var(--ws-text-secondary)]" strokeWidth={1.5} />
            <span>Edit</span>
            <kbd className="px-1.5 py-0.5 rounded bg-[var(--ws-surface)] border border-[var(--ws-border)] text-[10px] font-mono text-[var(--ws-text-muted)] hidden sm:inline">
              ⌘E
            </kbd>
          </button>
        </div>
      )}

      {/* Rendered Document Body */}
      <div className="flex-1 overflow-y-auto px-6 sm:px-12 md:px-16 lg:px-24 py-10 select-text">
        <div
          ref={containerRef}
          onDoubleClick={handleDoubleClick}
          dangerouslySetInnerHTML={{ __html: htmlContent }}
          className="markdown-preview max-w-3xl mx-auto text-[var(--ws-text-primary)] text-sm leading-relaxed"
        />
      </div>
    </div>
  );
};
