/**
 * Syntax highlighter for ln(e) code blocks
 */

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function highlightCode(code: string, language: string = ''): string {
  const lang = language.toLowerCase().trim();
  const escaped = escapeHtml(code);

  if (!lang || lang === 'text' || lang === 'plain') {
    return escaped;
  }

  // Token patterns for common languages
  const keywords = new Set([
    'const', 'let', 'var', 'function', 'return', 'if', 'else', 'for', 'while', 'switch',
    'case', 'break', 'continue', 'class', 'extends', 'import', 'export', 'from', 'default',
    'try', 'catch', 'finally', 'throw', 'async', 'await', 'yield', 'new', 'this', 'typeof',
    'instanceof', 'void', 'delete', 'in', 'of', 'fn', 'pub', 'mut', 'impl', 'struct', 'enum',
    'trait', 'type', 'use', 'mod', 'crate', 'where', 'match', 'def', 'elif', 'pass', 'lambda',
    'with', 'as', 'raise', 'except', 'select', 'insert', 'update', 'delete', 'where', 'group',
  ]);

  const lines = escaped.split('\n');
  const highlightedLines = lines.map((line) => {
    // Comments: // or # or --
    if (line.trim().startsWith('//') || line.trim().startsWith('#') || line.trim().startsWith('--')) {
      return `<span class="token-comment text-slate-500 italic">${line}</span>`;
    }

    // Replace strings: "..." or '...' or `...`
    let processed = line.replace(/(["'`])(?:(?=(\\?))\2.)*?\1/g, (m) => {
      return `<span class="token-string text-emerald-400">${m}</span>`;
    });

    // Replace numbers
    processed = processed.replace(/\b(\d+(\.\d+)?)\b/g, (m) => {
      return `<span class="token-number text-amber-400">${m}</span>`;
    });

    // Replace keywords
    processed = processed.replace(/\b([a-zA-Z_$][a-zA-Z0-9_$]*)\b/g, (m) => {
      if (keywords.has(m)) {
        return `<span class="token-keyword text-blue-400 font-semibold">${m}</span>`;
      }
      return m;
    });

    return processed;
  });

  return highlightedLines.join('\n');
}
