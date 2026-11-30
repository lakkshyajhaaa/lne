import { describe, it, expect } from 'vitest';
import { renderMath } from './math.js';
import { highlightCode } from './highlighter.js';
import { renderMarkdownToHtml, exportToHtml } from './html-generator.js';
import { exportNoteToImageDataUrl } from './canvas-note-exporter.js';

describe('Renderer Engine', () => {
  it('renders LaTeX mathematical expressions with KaTeX', () => {
    const math = renderMath('\\ln(e) = 1', false);
    expect(math).toContain('katex');
    expect(math).toContain('ln');
  });

  it('highlights code blocks with token classes', () => {
    const code = `const x = 42;\n// compute\nreturn x;`;
    const highlighted = highlightCode(code, 'typescript');
    expect(highlighted).toContain('token-keyword');
    expect(highlighted).toContain('token-comment');
    expect(highlighted).toContain('token-number');
  });

  it('renders markdown with math, callouts, and wikilinks', () => {
    const md = `
# System Architecture

> [!NOTE]
> This is a verified note.

We know that $\\ln(e) = 1$.
Reference: [[Operating Systems|OS Doc]] and #cs/systems.
`;
    const html = renderMarkdownToHtml(md);
    expect(html).toContain('System Architecture');
    expect(html).toContain('callout-title');
    expect(html).toContain('katex');
    expect(html).toContain('wikilink');
    expect(html).toContain('OS Doc');
    expect(html).toContain('lne-tag');
  });

  it('renders .lnecanvas embeds cleanly with SVG slot and embedded image assets', () => {
    const md = 'Here is the diagram:\n\n![[Architecture.lnecanvas]]\n\nAnd inline:\n![Data Flow](pipeline.lnecanvas)\n\nImage:\n![[assets/snap.png]]';
    const html = renderMarkdownToHtml(md);
    expect(html).toContain('lne-canvas-embed');
    expect(html).toContain('data-canvas-target="Architecture.lnecanvas"');
    expect(html).toContain('lne-canvas-svg-slot');
    expect(html).toContain('Data Flow');
    expect(html).toContain('Open Canvas');
    expect(html).toContain('data-lne-asset="assets/snap.png"');
  });

  it('exports to standalone HTML with KaTeX stylesheet link', () => {
    const standalone = exportToHtml('Sample Note', '# Note\n$\\ln(e) = 1$');
    expect(standalone).toContain('<!DOCTYPE html>');
    expect(standalone).toContain('Sample Note — ln(e)');
    expect(standalone).toContain('katex.min.css');
  });

  it('safely handles note image export in headless environment', async () => {
    const md = `# Getting Started
tags: [guide, lne]

This is a test note.
- Point A
- Point B

> [!NOTE]
> Important callout.

\`\`\`ts
const x = 42;
\`\`\`
`;
    // In Node.js without browser DOM, returns empty string gracefully without throwing
    const result = await exportNoteToImageDataUrl('Test Note', md);
    expect(result).toBe('');
  });
});
