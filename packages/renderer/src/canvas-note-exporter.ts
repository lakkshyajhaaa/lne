import { parseFrontmatter } from '@lne/parser';

export interface NoteImageExportOptions {
  theme?: 'dark' | 'light';
  format?: 'png' | 'jpeg' | 'jpg' | 'webp';
  quality?: number; // 0.0 - 1.0 (default 0.95)
  scale?: number;   // default 2 (HiDPI)
  width?: number;   // default 920
}

interface BlockItem {
  type: 'h1' | 'h2' | 'h3' | 'p' | 'code' | 'callout' | 'list' | 'hr';
  text?: string;
  lines?: string[];
  lang?: string;
  calloutType?: string;
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  if (!text) return [''];
  const words = text.split(' ');
  const lines: string[] = [];
  let currentLine = words[0] || '';

  for (let i = 1; i < words.length; i++) {
    const word = words[i];
    const testLine = `${currentLine} ${word}`;
    const metrics = ctx.measureText(testLine);
    if (metrics.width > maxWidth) {
      lines.push(currentLine);
      currentLine = word;
    } else {
      currentLine = testLine;
    }
  }
  lines.push(currentLine);
  return lines;
}

/**
 * Renders a Markdown note into a high-resolution 2x canvas image (PNG, JPG, WebP)
 */
export async function exportNoteToImageDataUrl(
  title: string,
  markdown: string,
  options: NoteImageExportOptions = {}
): Promise<string> {
  if (typeof document === 'undefined') {
    return '';
  }

  const theme = options.theme ?? 'light';
  const format = options.format ?? 'png';
  const quality = options.quality ?? 0.95;
  const scale = options.scale ?? 2;
  const canvasWidth = options.width ?? 920;
  const paddingX = 60;
  const contentWidth = canvasWidth - paddingX * 2;

  const isDark = theme === 'dark';
  const colors = {
    bg: isDark ? '#171717' : '#F7F5F0',
    cardBg: isDark ? '#20201D' : '#FFFFFF',
    codeBg: isDark ? '#232320' : '#EFECE6',
    calloutBg: isDark ? 'rgba(255, 91, 24, 0.08)' : 'rgba(255, 91, 24, 0.06)',
    textPrimary: isDark ? '#F7F5F0' : '#171717',
    textSecondary: isDark ? '#A5A5A0' : '#60605C',
    textMuted: isDark ? '#757570' : '#8A8A85',
    border: isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(23, 23, 23, 0.1)',
    accentOrange: '#FF5B18',
    accentYellow: '#FFCA08',
  };

  const { metadata, body: markdownBody } = parseFrontmatter(markdown);
  const displayTitle = metadata.title || title || 'Untitled Note';
  const tags: string[] = Array.isArray(metadata.tags) ? metadata.tags : [];

  // Parse markdownBody into semantic blocks
  const blocks: BlockItem[] = [];
  const rawLines = markdownBody.split(/\r?\n/);

  let inCodeBlock = false;
  let codeLang = '';
  let codeLines: string[] = [];

  for (let i = 0; i < rawLines.length; i++) {
    const line = rawLines[i];
    const trimmed = line.trim();

    // Fenced code blocks
    if (trimmed.startsWith('```')) {
      if (inCodeBlock) {
        blocks.push({
          type: 'code',
          lines: codeLines,
          lang: codeLang || 'text',
        });
        inCodeBlock = false;
        codeLines = [];
        codeLang = '';
      } else {
        inCodeBlock = true;
        codeLang = trimmed.slice(3).trim();
        codeLines = [];
      }
      continue;
    }

    if (inCodeBlock) {
      codeLines.push(line);
      continue;
    }

    if (!trimmed) {
      continue;
    }

    if (trimmed.startsWith('# ')) {
      blocks.push({ type: 'h1', text: trimmed.slice(2).trim() });
    } else if (trimmed.startsWith('## ')) {
      blocks.push({ type: 'h2', text: trimmed.slice(3).trim() });
    } else if (trimmed.startsWith('### ')) {
      blocks.push({ type: 'h3', text: trimmed.slice(4).trim() });
    } else if (trimmed === '---' || trimmed === '***') {
      blocks.push({ type: 'hr' });
    } else if (trimmed.startsWith('> [!')) {
      const match = trimmed.match(/^>\s*\[!([A-Z]+)\]/i);
      blocks.push({
        type: 'callout',
        calloutType: match ? match[1].toUpperCase() : 'NOTE',
        text: trimmed.replace(/^>\s*\[![A-Z]+\]\s*/i, '').trim(),
      });
    } else if (trimmed.startsWith('> ')) {
      blocks.push({
        type: 'callout',
        calloutType: 'NOTE',
        text: trimmed.slice(2).trim(),
      });
    } else if (trimmed.startsWith('- ') || trimmed.startsWith('* ') || /^\d+\.\s/.test(trimmed)) {
      const cleanListText = trimmed.replace(/^[-*]\s+|\d+\.\s+/, '');
      blocks.push({ type: 'list', text: cleanListText });
    } else {
      blocks.push({ type: 'p', text: trimmed });
    }
  }

  // If code block remains unclosed
  if (inCodeBlock && codeLines.length > 0) {
    blocks.push({ type: 'code', lines: codeLines, lang: codeLang || 'text' });
  }

  // Layout measurement pass
  const measureCanvas = document.createElement('canvas');
  const measureCtx = measureCanvas.getContext('2d');
  if (!measureCtx) return '';

  let currentY = 70; // Top margin

  // Title measurement
  currentY += 46;

  // Tags measurement
  if (tags.length > 0) {
    currentY += 36;
  }

  currentY += 24; // Divider gap

  // Measure content blocks
  interface MeasuredBlock {
    block: BlockItem;
    y: number;
    height: number;
    lines?: string[];
  }

  const measured: MeasuredBlock[] = [];

  for (const block of blocks) {
    let height = 0;

    switch (block.type) {
      case 'h1':
        currentY += 20;
        height = 36;
        measured.push({ block, y: currentY, height });
        currentY += height + 10;
        break;

      case 'h2':
        currentY += 16;
        height = 28;
        measured.push({ block, y: currentY, height });
        currentY += height + 8;
        break;

      case 'h3':
        currentY += 12;
        height = 24;
        measured.push({ block, y: currentY, height });
        currentY += height + 6;
        break;

      case 'p': {
        measureCtx.font = '15px "Manrope", -apple-system, sans-serif';
        const lines = wrapText(measureCtx, block.text || '', contentWidth);
        const lineHeight = 24;
        height = lines.length * lineHeight;
        measured.push({ block, y: currentY, height, lines });
        currentY += height + 12;
        break;
      }

      case 'list': {
        measureCtx.font = '15px "Manrope", -apple-system, sans-serif';
        const lines = wrapText(measureCtx, block.text || '', contentWidth - 28);
        const lineHeight = 22;
        height = lines.length * lineHeight;
        measured.push({ block, y: currentY, height, lines });
        currentY += height + 8;
        break;
      }

      case 'callout': {
        measureCtx.font = '14px "Manrope", -apple-system, sans-serif';
        const lines = wrapText(measureCtx, block.text || '', contentWidth - 40);
        const lineHeight = 22;
        height = Math.max(44, lines.length * lineHeight + 24);
        measured.push({ block, y: currentY, height, lines });
        currentY += height + 16;
        break;
      }

      case 'code': {
        const lineCount = block.lines?.length || 1;
        const lineHeight = 19;
        height = 34 + lineCount * lineHeight + 18;
        measured.push({ block, y: currentY, height });
        currentY += height + 16;
        break;
      }

      case 'hr':
        height = 16;
        measured.push({ block, y: currentY, height });
        currentY += height;
        break;
    }
  }

  currentY += 60; // Bottom margin for branding footer
  const totalHeight = Math.max(500, Math.ceil(currentY));

  // Render Pass
  const canvas = document.createElement('canvas');
  canvas.width = canvasWidth * scale;
  canvas.height = totalHeight * scale;

  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  ctx.scale(scale, scale);

  // 1. Draw Background
  ctx.fillStyle = colors.bg;
  ctx.fillRect(0, 0, canvasWidth, totalHeight);

  // 2. Draw subtle border around entire card
  ctx.strokeStyle = colors.border;
  ctx.lineWidth = 1;
  ctx.strokeRect(0.5, 0.5, canvasWidth - 1, totalHeight - 1);

  // 3. Draw Header Wordmark pill in top right
  const markX = canvasWidth - paddingX - 60;
  const markY = 46;
  ctx.font = 'bold 14px "Manrope", -apple-system, sans-serif';
  ctx.fillStyle = colors.textPrimary;
  ctx.fillText('ln', markX, markY);
  ctx.fillStyle = colors.textMuted;
  ctx.fillText('(', markX + 14, markY);
  ctx.fillStyle = colors.accentOrange;
  ctx.fillText('e', markX + 19, markY);
  ctx.fillStyle = colors.textMuted;
  ctx.fillText(')', markX + 27, markY);

  // 4. Draw Document Title
  ctx.font = '800 28px "Manrope", -apple-system, sans-serif';
  ctx.fillStyle = colors.textPrimary;
  ctx.fillText(displayTitle, paddingX, 68);

  // 5. Draw Tags
  let tagX = paddingX;
  const tagY = 100;
  if (tags.length > 0) {
    ctx.font = '500 11px "JetBrains Mono", monospace';
    for (const tag of tags) {
      const tagLabel = `#${tag}`;
      const tagWidth = ctx.measureText(tagLabel).width + 16;
      ctx.fillStyle = colors.cardBg;
      ctx.strokeStyle = colors.border;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(tagX, tagY - 14, tagWidth, 22, 11);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = colors.accentOrange;
      ctx.fillText(tagLabel, tagX + 8, tagY + 1);
      tagX += tagWidth + 8;
    }
  }

  // 6. Draw Divider Line
  const divY = tags.length > 0 ? 122 : 88;
  ctx.strokeStyle = colors.border;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(paddingX, divY);
  ctx.lineTo(canvasWidth - paddingX, divY);
  ctx.stroke();

  // 7. Render Measured Blocks
  for (const item of measured) {
    const { block, y, height, lines } = item;

    switch (block.type) {
      case 'h1':
        ctx.font = '800 22px "Manrope", -apple-system, sans-serif';
        ctx.fillStyle = colors.textPrimary;
        ctx.fillText(block.text || '', paddingX, y + 22);
        break;

      case 'h2':
        ctx.font = '700 18px "Manrope", -apple-system, sans-serif';
        ctx.fillStyle = colors.textPrimary;
        ctx.fillText(block.text || '', paddingX, y + 18);
        break;

      case 'h3':
        ctx.font = '700 15px "Manrope", -apple-system, sans-serif';
        ctx.fillStyle = colors.accentOrange;
        ctx.fillText(block.text || '', paddingX, y + 15);
        break;

      case 'p':
        ctx.font = '400 15px "Manrope", -apple-system, sans-serif';
        ctx.fillStyle = colors.textPrimary;
        if (lines) {
          lines.forEach((lineText, idx) => {
            ctx.fillText(lineText, paddingX, y + idx * 24 + 16);
          });
        }
        break;

      case 'list':
        // Bullet circle
        ctx.fillStyle = colors.accentOrange;
        ctx.beginPath();
        ctx.arc(paddingX + 6, y + 12, 3, 0, Math.PI * 2);
        ctx.fill();

        ctx.font = '400 15px "Manrope", -apple-system, sans-serif';
        ctx.fillStyle = colors.textPrimary;
        if (lines) {
          lines.forEach((lineText, idx) => {
            ctx.fillText(lineText, paddingX + 22, y + idx * 22 + 15);
          });
        }
        break;

      case 'callout': {
        // Callout Container Card
        ctx.fillStyle = colors.cardBg;
        ctx.strokeStyle = colors.border;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(paddingX, y, contentWidth, height, 12);
        ctx.fill();
        ctx.stroke();

        // Accent indicator bar on the left
        ctx.fillStyle = colors.accentOrange;
        ctx.beginPath();
        ctx.roundRect(paddingX, y, 4, height, [12, 0, 0, 12]);
        ctx.fill();

        // Badge pill
        ctx.font = 'bold 10px "JetBrains Mono", monospace';
        ctx.fillStyle = colors.accentOrange;
        ctx.fillText(block.calloutType || 'NOTE', paddingX + 16, y + 20);

        // Callout text
        ctx.font = '400 14px "Manrope", -apple-system, sans-serif';
        ctx.fillStyle = colors.textPrimary;
        if (lines) {
          lines.forEach((lineText, idx) => {
            ctx.fillText(lineText, paddingX + 16, y + 36 + idx * 22);
          });
        }
        break;
      }

      case 'code': {
        // Code Block Container
        ctx.fillStyle = colors.codeBg;
        ctx.strokeStyle = colors.border;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(paddingX, y, contentWidth, height, 12);
        ctx.fill();
        ctx.stroke();

        // Header bar
        ctx.fillStyle = colors.cardBg;
        ctx.beginPath();
        ctx.roundRect(paddingX, y, contentWidth, 26, [12, 12, 0, 0]);
        ctx.fill();

        ctx.font = '500 10px "JetBrains Mono", monospace';
        ctx.fillStyle = colors.textMuted;
        ctx.fillText(block.lang || 'code', paddingX + 14, y + 17);

        // Code lines
        ctx.font = '400 12px "JetBrains Mono", monospace';
        ctx.fillStyle = colors.textPrimary;
        if (block.lines) {
          block.lines.forEach((codeLine, idx) => {
            ctx.fillText(codeLine, paddingX + 14, y + 44 + idx * 19);
          });
        }
        break;
      }

      case 'hr':
        ctx.strokeStyle = colors.border;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(paddingX, y + 8);
        ctx.lineTo(canvasWidth - paddingX, y + 8);
        ctx.stroke();
        break;
    }
  }

  // 8. Footer branding
  const footerY = totalHeight - 24;
  ctx.font = '500 11px "JetBrains Mono", monospace';
  ctx.fillStyle = colors.textMuted;
  ctx.fillText('ln(e) — A space for ideas to take shape', paddingX, footerY);

  const isJpeg = format === 'jpeg' || format === 'jpg';
  const mimeType = isJpeg ? 'image/jpeg' : format === 'webp' ? 'image/webp' : 'image/png';
  return canvas.toDataURL(mimeType, quality);
}
