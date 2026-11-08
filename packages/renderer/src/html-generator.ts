import { renderMath } from './math.js';
import { highlightCode } from './highlighter.js';

export interface RenderOptions {
  onWikilinkClick?: (target: string) => void;
  onTagClick?: (tag: string) => void;
}

export function renderMarkdownToHtml(markdown: string): string {
  // 1. Extract and preserve fenced code blocks with placeholders
  const codeBlocks: string[] = [];
  let processed = markdown.replace(/```([a-zA-Z0-9_\-\+]*)\r?\n([\s\S]*?)```/g, (_, lang, code) => {
    const trimmedLang = lang.trim().toLowerCase();
    const placeholder = `__LNE_CODE_BLOCK_${codeBlocks.length}__`;

    if (trimmedLang === 'mermaid') {
      const escapedCode = code.trim().replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      codeBlocks.push(`<div class="mermaid-diagram-container my-6 rounded-lg border border-slate-700/60 bg-slate-900/60 p-4 overflow-x-auto text-center">
        <pre class="mermaid text-sm font-mono text-slate-300">${escapedCode}</pre>
      </div>`);
    } else {
      const highlighted = highlightCode(code.trim(), trimmedLang);
      codeBlocks.push(`<div class="code-block-container my-4 rounded-lg border border-slate-800 bg-slate-950/90 overflow-hidden text-left">
        <div class="code-header flex items-center justify-between px-4 py-1.5 border-b border-slate-800 bg-slate-900/40 text-xs font-mono text-slate-400">
          <span>${trimmedLang || 'text'}</span>
        </div>
        <pre class="p-4 overflow-x-auto font-mono text-xs leading-relaxed text-slate-200"><code>${highlighted}</code></pre>
      </div>`);
    }
    return placeholder;
  });

  // 2. Math Blocks: $$ ... $$
  processed = processed.replace(/\$\$([\s\S]*?)\$\$/g, (_, eq) => {
    const rendered = renderMath(eq, true);
    return `<div class="katex-block my-4 overflow-x-auto text-center py-2">${rendered}</div>`;
  });

  // 3. Inline Math: $ ... $ (ensuring not matched with money e.g. $10)
  processed = processed.replace(/(?<!\\)\$([^\$\n]+?)(?<!\\)\$/g, (_, eq) => {
    return `<span class="katex-inline inline-block">${renderMath(eq, false)}</span>`;
  });

  // 4. Wikilinks: [[Target|Alias]] or [[Target]]
  processed = processed.replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_, target, alias) => {
    const label = alias ? alias.trim() : target.trim();
    const cleanTarget = target.trim();
    return `<a href="#note:${encodeURIComponent(cleanTarget)}" class="wikilink text-blue-400 hover:text-blue-300 underline underline-offset-4 decoration-blue-500/40 hover:decoration-blue-400 font-medium cursor-pointer transition-colors" data-target="${cleanTarget}">${label}</a>`;
  });

  // 5. Tags: #tag or #domain/subdomain
  processed = processed.replace(/(?:^|\s)#([a-zA-Z0-9_\-\/]+)(?=\s|$|[.,;:!?])/g, (fullMatch, tag) => {
    if (/^\d+$/.test(tag)) return fullMatch;
    return ` <a href="#tag:${encodeURIComponent(tag)}" class="lne-tag inline-flex items-center px-2 py-0.5 rounded text-xs font-mono font-medium bg-blue-500/10 text-blue-400 border border-blue-500/20 hover:bg-blue-500/20 transition-colors" data-tag="${tag}">#${tag}</a>`;
  });

  // 6. GitHub Callouts: > [!NOTE], > [!WARNING], > [!TIP], > [!IMPORTANT], > [!CAUTION]
  processed = processed.replace(/^>\s*\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]\s*\r?\n([\s\S]*?)(?=\n\n|$)/gm, (_, type, content) => {
    const cleanContent = content.replace(/^>\s?/gm, '').trim();
    const alertThemes: Record<string, { border: string; bg: string; text: string; label: string }> = {
      NOTE: { border: 'border-blue-500/50', bg: 'bg-blue-950/20', text: 'text-blue-400', label: 'Note' },
      TIP: { border: 'border-emerald-500/50', bg: 'bg-emerald-950/20', text: 'text-emerald-400', label: 'Tip' },
      IMPORTANT: { border: 'border-purple-500/50', bg: 'bg-purple-950/20', text: 'text-purple-400', label: 'Important' },
      WARNING: { border: 'border-amber-500/50', bg: 'bg-amber-950/20', text: 'text-amber-400', label: 'Warning' },
      CAUTION: { border: 'border-red-500/50', bg: 'bg-red-950/20', text: 'text-red-400', label: 'Caution' },
    };
    const style = alertThemes[type.toUpperCase()] || alertThemes.NOTE;

    return `<div class="callout my-4 p-4 rounded-lg border-l-4 ${style.border} ${style.bg} text-slate-200">
      <div class="callout-title font-semibold text-xs tracking-wider uppercase mb-1 ${style.text}">${style.label}</div>
      <div class="callout-body text-sm leading-relaxed">${cleanContent}</div>
    </div>`;
  });

  // 7. Headings with IDs for outline navigation
  processed = processed.replace(/^######\s+(.+)$/gm, (_, t) => {
    const id = t.toLowerCase().replace(/[^\w\s-]/g, '').replace(/\s+/g, '-');
    return `<h6 id="${id}" class="text-sm font-semibold text-slate-300 mt-4 mb-2">${t}</h6>`;
  });
  processed = processed.replace(/^#####\s+(.+)$/gm, (_, t) => {
    const id = t.toLowerCase().replace(/[^\w\s-]/g, '').replace(/\s+/g, '-');
    return `<h5 id="${id}" class="text-base font-semibold text-slate-200 mt-4 mb-2">${t}</h5>`;
  });
  processed = processed.replace(/^####\s+(.+)$/gm, (_, t) => {
    const id = t.toLowerCase().replace(/[^\w\s-]/g, '').replace(/\s+/g, '-');
    return `<h4 id="${id}" class="text-lg font-semibold text-slate-100 mt-5 mb-2">${t}</h4>`;
  });
  processed = processed.replace(/^###\s+(.+)$/gm, (_, t) => {
    const id = t.toLowerCase().replace(/[^\w\s-]/g, '').replace(/\s+/g, '-');
    return `<h3 id="${id}" class="text-xl font-semibold text-slate-100 mt-6 mb-3">${t}</h3>`;
  });
  processed = processed.replace(/^##\s+(.+)$/gm, (_, t) => {
    const id = t.toLowerCase().replace(/[^\w\s-]/g, '').replace(/\s+/g, '-');
    return `<h2 id="${id}" class="text-2xl font-bold text-slate-50 border-b border-slate-800 pb-2 mt-8 mb-4">${t}</h2>`;
  });
  processed = processed.replace(/^#\s+(.+)$/gm, (_, t) => {
    const id = t.toLowerCase().replace(/[^\w\s-]/g, '').replace(/\s+/g, '-');
    return `<h1 id="${id}" class="text-3xl font-extrabold text-white tracking-tight mt-8 mb-4">${t}</h1>`;
  });

  // 8. Basic inline formatting: bold, italic, inline code
  processed = processed.replace(/\*\*([^*]+)\*\*/g, '<strong class="font-bold text-slate-100">$1</strong>');
  processed = processed.replace(/(?<!\*)\*([^*]+)\*(?!\*)/g, '<em class="italic text-slate-200">$1</em>');
  processed = processed.replace(/`([^`]+)`/g, '<code class="px-1.5 py-0.5 rounded bg-slate-800/80 text-amber-300 font-mono text-xs">$1</code>');

  // 9. Blockquotes
  processed = processed.replace(/^>\s+(.+)$/gm, '<blockquote class="border-l-2 border-slate-600 pl-4 my-2 text-slate-400 italic">$1</blockquote>');

  // 10. Horizontal rule
  processed = processed.replace(/^---$/gm, '<hr class="border-slate-800 my-6" />');

  // 11. Lists
  processed = processed.replace(/^[-*]\s+\[ \]\s+(.+)$/gm, '<div class="flex items-center gap-2 my-1"><input type="checkbox" disabled class="rounded border-slate-700 text-blue-500 bg-slate-900" /><span class="text-slate-300 text-sm">$1</span></div>');
  processed = processed.replace(/^[-*]\s+\[x\]\s+(.+)$/gm, '<div class="flex items-center gap-2 my-1"><input type="checkbox" checked disabled class="rounded border-slate-700 text-blue-500 bg-slate-900" /><span class="text-slate-500 line-through text-sm">$1</span></div>');
  processed = processed.replace(/^[-*]\s+(.+)$/gm, '<li class="text-slate-300 text-sm my-0.5 ml-4 list-disc">$1</li>');

  // 12. Restore code blocks
  for (let i = 0; i < codeBlocks.length; i++) {
    processed = processed.replace(`__LNE_CODE_BLOCK_${i}__`, () => codeBlocks[i]);
  }

  return processed;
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
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      line-height: 1.6;
      color: #0f172a;
      background: #ffffff;
      max-width: 860px;
      margin: 0 auto;
      padding: 40px 20px;
    }
    @media (prefers-color-scheme: dark) {
      body {
        color: #f8fafc;
        background: #090d16;
      }
    }
    h1, h2, h3, h4, h5, h6 { font-weight: 700; margin-top: 1.5em; margin-bottom: 0.5em; }
    pre { background: #0f172a; color: #f8fafc; padding: 16px; border-radius: 8px; overflow-x: auto; }
    code { font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; }
    .wikilink { color: #2563eb; text-decoration: underline; }
    .lne-tag { background: rgba(37, 99, 235, 0.1); color: #2563eb; padding: 2px 6px; border-radius: 4px; font-size: 0.85em; }
  </style>
</head>
<body>
  ${renderedBody}
</body>
</html>`;
}
