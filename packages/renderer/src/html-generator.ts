import { renderMath } from './math.js';
import { highlightCode } from './highlighter.js';
import { parseFrontmatter } from '@lne/parser';

export interface RenderOptions {
  onWikilinkClick?: (target: string) => void;
  onTagClick?: (tag: string) => void;
}

export function renderMarkdownToHtml(markdown: string): string {
  // 0. Extract and format YAML frontmatter cleanly as document metadata banner
  const { metadata, body: markdownBody } = parseFrontmatter(markdown);
  
  let metadataHtml = '';
  const hasMeta = Boolean(
    metadata.title ||
    (metadata.tags && metadata.tags.length > 0) ||
    (metadata.customProperties && Object.keys(metadata.customProperties).length > 0)
  );

  if (hasMeta) {
    const tagsHtml = metadata.tags && metadata.tags.length > 0
      ? `<div class="flex flex-wrap gap-1.5 mt-2">
          ${metadata.tags.map((t: string) => `<span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-mono bg-black/5 dark:bg-white/10 text-current opacity-80">#${t}</span>`).join('')}
        </div>`
      : '';
    
    metadataHtml = `<div class="document-metadata-banner mb-8 p-4 rounded-2xl bg-black/[0.03] dark:bg-white/[0.04] border border-[#171717]/10 dark:border-white/10 font-sans select-none">
      <div class="text-[10px] font-bold uppercase tracking-wider opacity-50 mb-1">Document Properties</div>
      ${metadata.title ? `<div class="font-bold text-sm text-current">${metadata.title}</div>` : ''}
      ${tagsHtml}
    </div>`;
  }

  // 1. Extract and preserve fenced code blocks with placeholders
  const codeBlocks: string[] = [];
  let processed = markdownBody.replace(/```([a-zA-Z0-9_\-\+]*)\r?\n([\s\S]*?)```/g, (_, lang, code) => {
    const trimmedLang = lang.trim().toLowerCase();
    const placeholder = `__LNE_CODE_BLOCK_${codeBlocks.length}__`;

    if (trimmedLang === 'mermaid') {
      const escapedCode = code.trim().replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      codeBlocks.push(`<div class="mermaid-diagram-container my-6 rounded-2xl border border-[#171717]/10 dark:border-white/10 bg-[#FFFFFF] dark:bg-[#1E1E1C] p-6 overflow-x-auto text-center shadow-xs">
        <pre class="mermaid text-sm font-mono text-current">${escapedCode}</pre>
      </div>`);
    } else {
      const highlighted = highlightCode(code.trim(), trimmedLang);
      codeBlocks.push(`<div class="code-block-container my-4 rounded-2xl border border-[#171717]/10 dark:border-white/10 bg-[#FFFFFF] dark:bg-[#1E1E1C] overflow-hidden text-left shadow-xs">
        <div class="code-header flex items-center justify-between px-4 py-2 border-b border-[#171717]/5 dark:border-white/5 bg-[#F7F5F0] dark:bg-[#252522] text-xs font-mono text-current opacity-60">
          <span>${trimmedLang || 'text'}</span>
        </div>
        <pre class="p-4 overflow-x-auto font-mono text-xs leading-relaxed text-current"><code>${highlighted}</code></pre>
      </div>`);
    }
    return placeholder;
  });

  // 2. Math Blocks: $$ ... $$
  processed = processed.replace(/\$\$([\s\S]*?)\$\$/g, (_, eq) => {
    const rendered = renderMath(eq, true);
    return `<div class="katex-block my-5 overflow-x-auto text-center py-2">${rendered}</div>`;
  });

  // 3. Inline Math: $ ... $ (ensuring not matched with money e.g. $10)
  processed = processed.replace(/(?<!\\)\$([^\$\n]+?)(?<!\\)\$/g, (_, eq) => {
    return `<span class="katex-inline inline-block">${renderMath(eq, false)}</span>`;
  });

  // 3.5. Canvas Embeds: ![[Name.lnecanvas]] or ![label](path.lnecanvas)
  const renderCanvasEmbedCard = (alt: string, canvasPath: string) => {
    const cleanPath = canvasPath.trim();
    const safePath = cleanPath.replace(/"/g, '&quot;');
    const name = alt.trim() || cleanPath.split('/').pop()?.replace(/\.lnecanvas$/i, '') || cleanPath;
    const safeName = name.replace(/</g, '&lt;').replace(/>/g, '&gt;');
    return `<div class="lne-canvas-embed my-6 rounded-2xl border border-[var(--ws-border-strong,#17171720)] bg-[var(--ws-surface,#FFFFFF)] overflow-hidden select-none" data-canvas-target="${safePath}">
      <div class="lne-canvas-svg-slot w-full overflow-hidden flex items-center justify-center bg-[var(--ws-bg,#F7F5F0)] empty:hidden"></div>
      <div class="px-4 py-3 flex items-center justify-between gap-3 border-t border-[var(--ws-border,#17171710)]">
        <div class="flex items-center gap-2.5 min-w-0">
          <div class="w-8 h-8 rounded-lg bg-[#FFCA08]/20 flex items-center justify-center text-[#171717] dark:text-[#FFCA08] shrink-0">
            <svg class="w-4 h-4 stroke-[2]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="m12 19 7-7 3 3-7 7-3-3z"/><path d="m18 13-1.5-7.5L2 2l3.5 14.5L13 18l5-5z"/><path d="m2 2 7.586 7.586"/><circle cx="11" cy="11" r="2"/></svg>
          </div>
          <div class="min-w-0">
            <div class="font-semibold text-xs text-current truncate">${safeName}</div>
            <div class="text-[11px] opacity-60">Interactive .lnecanvas diagram</div>
          </div>
        </div>
        <a href="#note:${encodeURIComponent(cleanPath)}" class="wikilink px-3 py-1.5 rounded-lg bg-[#171717] text-white dark:bg-[#FFCA08] dark:text-[#171717] text-xs font-medium hover:opacity-90 transition-opacity no-underline shrink-0" data-target="${safePath}">Open Canvas</a>
      </div>
    </div>`;
  };

  processed = processed.replace(/!\[\[([^\]]+\.lnecanvas)\]\]/gi, (_, canvasPath) =>
    renderCanvasEmbedCard('', canvasPath)
  );

  processed = processed.replace(/!\[([^\]]*)\]\(([^)]+\.lnecanvas)\)/gi, (_, alt, canvasPath) =>
    renderCanvasEmbedCard(alt, canvasPath)
  );

  // 3.6. Embedded Images: ![[asset.png]] and standard Markdown ![alt](src)
  processed = processed.replace(/!\[\[([^\]]+\.(?:png|jpe?g|webp|gif|svg))\]\]/gi, (_, assetPath) => {
    const clean = assetPath.trim().replace(/"/g, '&quot;');
    const alt = clean.split('/').pop() || 'Embedded image';
    return `<figure class="my-5"><img src="" data-lne-asset="${clean}" alt="${alt}" class="max-w-full rounded-xl border border-black/10 dark:border-white/10" /></figure>`;
  });

  processed = processed.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, (_, alt, src) => {
    const cleanSrc = src.trim();
    const safeAlt = alt.replace(/"/g, '&quot;');
    if (cleanSrc.startsWith('http://') || cleanSrc.startsWith('https://') || cleanSrc.startsWith('data:image/')) {
      return `<figure class="my-5"><img src="${cleanSrc.replace(/"/g, '&quot;')}" alt="${safeAlt}" class="max-w-full rounded-xl border border-black/10 dark:border-white/10" /></figure>`;
    }
    return `<figure class="my-5"><img src="" data-lne-asset="${cleanSrc.replace(/"/g, '&quot;')}" alt="${safeAlt}" class="max-w-full rounded-xl border border-black/10 dark:border-white/10" /></figure>`;
  });

  // 4. Wikilinks: [[Target|Alias]] or [[Target]]
  processed = processed.replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_, target, alias) => {
    const label = alias ? alias.trim() : target.trim();
    const cleanTarget = target.trim();
    return `<a href="#note:${encodeURIComponent(cleanTarget)}" class="wikilink font-medium underline underline-offset-2 decoration-[#FF5B18]/40 hover:decoration-[#FF5B18] text-[#FF5B18] dark:text-[#FFCA08] transition-colors cursor-pointer" data-target="${cleanTarget}">${label}</a>`;
  });

  // 5. Tags: #tag or #domain/subdomain
  processed = processed.replace(/(?:^|\s)#([a-zA-Z0-9_\-\/]+)(?=\s|$|[.,;:!?])/g, (fullMatch, tag) => {
    if (/^\d+$/.test(tag)) return fullMatch;
    return ` <a href="#tag:${encodeURIComponent(tag)}" class="lne-tag inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-mono font-medium bg-black/5 dark:bg-white/10 text-current hover:bg-black/10 dark:hover:bg-white/20 transition-colors" data-tag="${tag}">#${tag}</a>`;
  });

  // 6. GitHub Callouts: > [!NOTE], > [!WARNING], > [!TIP], > [!IMPORTANT], > [!CAUTION]
  processed = processed.replace(/^>\s*\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]\s*\r?\n([\s\S]*?)(?=\n\n|$)/gm, (_, type, content) => {
    const cleanContent = content.replace(/^>\s?/gm, '').trim();
    const alertThemes: Record<string, { border: string; bg: string; text: string; label: string }> = {
      NOTE: { border: 'border-[#B8DDE0]', bg: 'bg-[#B8DDE0]/20 dark:bg-[#B8DDE0]/10', text: 'text-[#194C52] dark:text-[#B8DDE0]', label: 'Note' },
      TIP: { border: 'border-[#B6DD91]', bg: 'bg-[#B6DD91]/20 dark:bg-[#B6DD91]/10', text: 'text-[#2E5516] dark:text-[#B6DD91]', label: 'Tip' },
      IMPORTANT: { border: 'border-[#FFCA08]', bg: 'bg-[#FFCA08]/20 dark:bg-[#FFCA08]/10', text: 'text-[#171717] dark:text-[#FFCA08]', label: 'Important' },
      WARNING: { border: 'border-[#FF5B18]', bg: 'bg-[#FF5B18]/15 dark:bg-[#FF5B18]/10', text: 'text-[#FF5B18]', label: 'Warning' },
      CAUTION: { border: 'border-rose-500', bg: 'bg-rose-500/15 dark:bg-rose-500/10', text: 'text-rose-600 dark:text-rose-400', label: 'Caution' },
    };
    const style = alertThemes[type.toUpperCase()] || alertThemes.NOTE;

    return `<div class="callout my-4 p-4 rounded-2xl border-l-4 ${style.border} ${style.bg} text-current">
      <div class="callout-title font-bold text-xs tracking-wider uppercase mb-1.5 ${style.text}">${style.label}</div>
      <div class="callout-body text-sm leading-relaxed text-current">${cleanContent}</div>
    </div>`;
  });

  // 7. Headings with IDs for outline navigation
  processed = processed.replace(/^######\s+(.+)$/gm, (_, t) => {
    const id = t.toLowerCase().replace(/[^\w\s-]/g, '').replace(/\s+/g, '-');
    return `<h6 id="${id}" class="text-sm font-semibold text-current mt-4 mb-1.5">${t}</h6>`;
  });
  processed = processed.replace(/^#####\s+(.+)$/gm, (_, t) => {
    const id = t.toLowerCase().replace(/[^\w\s-]/g, '').replace(/\s+/g, '-');
    return `<h5 id="${id}" class="text-base font-semibold text-current mt-4 mb-2">${t}</h5>`;
  });
  processed = processed.replace(/^####\s+(.+)$/gm, (_, t) => {
    const id = t.toLowerCase().replace(/[^\w\s-]/g, '').replace(/\s+/g, '-');
    return `<h4 id="${id}" class="text-lg font-semibold text-current mt-5 mb-2">${t}</h4>`;
  });
  processed = processed.replace(/^###\s+(.+)$/gm, (_, t) => {
    const id = t.toLowerCase().replace(/[^\w\s-]/g, '').replace(/\s+/g, '-');
    return `<h3 id="${id}" class="text-xl font-bold text-current mt-6 mb-2.5">${t}</h3>`;
  });
  processed = processed.replace(/^##\s+(.+)$/gm, (_, t) => {
    const id = t.toLowerCase().replace(/[^\w\s-]/g, '').replace(/\s+/g, '-');
    return `<h2 id="${id}" class="text-2xl font-bold text-current mt-7 mb-3">${t}</h2>`;
  });
  processed = processed.replace(/^#\s+(.+)$/gm, (_, t) => {
    const id = t.toLowerCase().replace(/[^\w\s-]/g, '').replace(/\s+/g, '-');
    return `<h1 id="${id}" class="text-3xl font-extrabold text-current tracking-tight mt-8 mb-4">${t}</h1>`;
  });

  // 8. Basic inline formatting: bold, italic, inline code
  processed = processed.replace(/\*\*([^*]+)\*\*/g, '<strong class="font-bold text-current">$1</strong>');
  processed = processed.replace(/(?<!\*)\*([^*]+)\*(?!\*)/g, '<em class="italic text-current">$1</em>');
  processed = processed.replace(/`([^`]+)`/g, '<code class="px-1.5 py-0.5 rounded-md bg-black/5 dark:bg-white/10 text-current font-mono text-xs font-medium">$1</code>');

  // 9. Blockquotes
  processed = processed.replace(/^>\s+(.+)$/gm, '<blockquote class="border-l-3 border-[#FF5B18] pl-4 my-3 text-current opacity-80 italic">$1</blockquote>');

  // 10. Horizontal rule
  processed = processed.replace(/^---$/gm, '<hr class="border-black/10 dark:border-white/10 my-8" />');

  // 11. Lists
  processed = processed.replace(/^[-*]\s+\[ \]\s+(.+)$/gm, '<div class="flex items-center gap-2 my-1.5"><input type="checkbox" disabled class="rounded" /><span class="text-current text-sm">$1</span></div>');
  processed = processed.replace(/^[-*]\s+\[x\]\s+(.+)$/gm, '<div class="flex items-center gap-2 my-1.5"><input type="checkbox" checked disabled class="rounded" /><span class="text-current opacity-60 line-through text-sm">$1</span></div>');
  processed = processed.replace(/^[-*]\s+(.+)$/gm, '<li class="my-1 ml-5 list-disc text-current leading-relaxed">$1</li>');

  // 12. Restore code blocks
  for (let i = 0; i < codeBlocks.length; i++) {
    processed = processed.replace(`__LNE_CODE_BLOCK_${i}__`, () => codeBlocks[i]);
  }

  return metadataHtml + processed;
}

/**
 * Exports document to clean, standalone styled HTML document.
 */
export function exportToHtml(title: string, markdown: string): string {
  const renderedBody = renderMarkdownToHtml(markdown);

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title} — ln(e)</title>
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.css">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">
  <style>
    body {
      font-family: 'Manrope', system-ui, -apple-system, sans-serif;
      line-height: 1.7;
      color: #171717;
      background: #F7F5F0;
      max-width: 820px;
      margin: 0 auto;
      padding: 48px 24px;
    }
    @media (prefers-color-scheme: dark) {
      body {
        color: #F7F5F0;
        background: #171717;
      }
    }
    h1, h2, h3, h4, h5, h6 { font-weight: 700; margin-top: 1.5em; margin-bottom: 0.5em; letter-spacing: -0.02em; }
    pre { background: rgba(0,0,0,0.04); padding: 16px; border-radius: 12px; overflow-x: auto; }
    code { font-family: 'JetBrains Mono', monospace; }
    .wikilink { color: #FF5B18; text-decoration: underline; text-underline-offset: 2px; }
    .lne-tag { background: rgba(0,0,0,0.06); padding: 2px 8px; border-radius: 9999px; font-size: 0.85em; font-family: 'JetBrains Mono', monospace; }
  </style>
</head>
<body>
  ${renderedBody}
</body>
</html>`;
}
