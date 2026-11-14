import { CanvasDocument, CanvasElement, CanvasGridMode, CanvasThemeMode } from '../model/types.js';
import { boundsFromElement, combineBounds } from '../geometry/bounds.js';
import { getCatmullRomPath } from '../geometry/curves.js';

export interface SvgExportOptions {
  padding?: number;
  background?: string | 'transparent';
  theme?: CanvasThemeMode;
  gridMode?: CanvasGridMode;
  view?: 'content' | 'viewport';
  viewportWidth?: number;
  viewportHeight?: number;
  cameraPan?: { x: number; y: number };
  cameraZoom?: number;
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function elementToSvg(el: CanvasElement): string {
  const opacity = el.style.opacity ?? 1;
  const stroke = el.style.strokeColor === 'none' ? 'none' : el.style.strokeColor;
  const strokeWidth = el.style.strokeWidth ?? 2;
  const fill = el.style.fillColor === 'none' ? 'none' : el.style.fillColor;
  const dashArray =
    el.style.strokeStyle === 'dashed'
      ? 'stroke-dasharray="8 6"'
      : el.style.strokeStyle === 'dotted'
      ? 'stroke-dasharray="3 5"'
      : '';

  const cx = el.x + el.width / 2;
  const cy = el.y + el.height / 2;
  const rotDeg = (el.rotation * 180) / Math.PI;
  const transform = Math.abs(el.rotation) > 1e-6 ? `transform="rotate(${rotDeg.toFixed(2)} ${cx.toFixed(2)} ${cy.toFixed(2)})"` : '';

  switch (el.type) {
    case 'rectangle': {
      const rx = el.cornerRadius ?? el.style.roundness ?? 12;
      return `<rect x="${el.x}" y="${el.y}" width="${el.width}" height="${el.height}" rx="${rx}" fill="${fill}" stroke="${stroke}" stroke-width="${strokeWidth}" opacity="${opacity}" ${dashArray} ${transform} />`;
    }

    case 'ellipse': {
      const rX = el.width / 2;
      const rY = el.height / 2;
      return `<ellipse cx="${cx}" cy="${cy}" rx="${rX}" ry="${rY}" fill="${fill}" stroke="${stroke}" stroke-width="${strokeWidth}" opacity="${opacity}" ${dashArray} ${transform} />`;
    }

    case 'line': {
      if (!el.points || el.points.length < 2) return '';
      const d = el.points
        .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${(el.x + p.x).toFixed(2)} ${(el.y + p.y).toFixed(2)}`)
        .join(' ');
      return `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round" opacity="${opacity}" ${dashArray} ${transform} />`;
    }

    case 'arrow': {
      if (!el.points || el.points.length < 2) return '';
      const d = el.points
        .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${(el.x + p.x).toFixed(2)} ${(el.y + p.y).toFixed(2)}`)
        .join(' ');
      return `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round" marker-end="url(#arrowhead)" opacity="${opacity}" ${dashArray} ${transform} />`;
    }

    case 'pen': {
      if (!el.points || el.points.length < 2) return '';
      const absPoints = el.points.map((p) => ({ x: el.x + p.x, y: el.y + p.y }));
      const d = getCatmullRomPath(absPoints);
      return `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round" opacity="${opacity}" ${transform} />`;
    }

    case 'text': {
      const fontSize = el.fontSize || 16;
      const fontFamily = el.fontFamily || 'Manrope, system-ui, sans-serif';
      const anchor = el.textAlign === 'center' ? 'middle' : el.textAlign === 'right' ? 'end' : 'start';
      const textX = el.textAlign === 'center' ? cx : el.textAlign === 'right' ? el.x + el.width : el.x;
      const lines = el.text.split('\n');
      const lineHeight = fontSize * (el.lineHeight || 1.4);

      const tspans = lines
        .map(
          (line, idx) =>
            `<tspan x="${textX}" y="${(el.y + fontSize + idx * lineHeight).toFixed(2)}">${escapeXml(line)}</tspan>`
        )
        .join('');

      return `<text font-family="${escapeXml(fontFamily)}" font-size="${fontSize}" font-weight="600" text-anchor="${anchor}" fill="${stroke}" opacity="${opacity}" ${transform}>${tspans}</text>`;
    }
  }

  return '';
}

/**
 * Generates an SVG string representation of a CanvasDocument with WYSIWYG theme and grid support
 */
export function exportToSvg(doc: CanvasDocument, options: SvgExportOptions = {}): string {
  const padding = options.padding ?? 40;
  const theme = options.theme ?? 'light';
  const isDark = theme === 'dark';
  const gridMode = options.gridMode ?? 'clean';
  const background = options.background ?? (isDark ? '#1A1A18' : '#F7F5F0');
  const arrowheadColor = isDark ? '#F7F5F0' : '#171717';

  let viewBoxX: number;
  let viewBoxY: number;
  let viewBoxW: number;
  let viewBoxH: number;

  if (options.view === 'viewport') {
    const zoom = options.cameraZoom ?? 1;
    const pan = options.cameraPan ?? { x: 0, y: 0 };
    const w = options.viewportWidth || 1200;
    const h = options.viewportHeight || 800;
    viewBoxX = -pan.x;
    viewBoxY = -pan.y;
    viewBoxW = w / zoom;
    viewBoxH = h / zoom;
  } else {
    if (doc.elements.length === 0) {
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600" width="800" height="600"><rect width="800" height="600" fill="${background !== 'transparent' ? background : 'none'}" /></svg>`;
    }
    const allBounds = doc.elements.map(boundsFromElement);
    const bbox = combineBounds(allBounds);
    viewBoxX = bbox.minX - padding;
    viewBoxY = bbox.minY - padding;
    viewBoxW = bbox.width + padding * 2;
    viewBoxH = bbox.height + padding * 2;
  }

  // Deterministically sort elements by zIndex
  const sorted = [...doc.elements].sort((a, b) => a.zIndex - b.zIndex);
  const elementsSvg = sorted.map(elementToSvg).join('\n  ');

  const bgRect =
    background !== 'transparent'
      ? `<rect x="${viewBoxX}" y="${viewBoxY}" width="${viewBoxW}" height="${viewBoxH}" fill="${background}" />`
      : '';

  let gridPattern = '';
  let gridRect = '';
  if (gridMode === 'dots') {
    const dotColor = isDark ? 'rgba(245, 236, 204, 0.15)' : 'rgba(23, 23, 23, 0.12)';
    gridPattern = `
    <pattern id="lne-dot-grid" width="28" height="28" patternUnits="userSpaceOnUse">
      <circle cx="14" cy="14" r="1.2" fill="${dotColor}" />
    </pattern>`;
    gridRect = `<rect x="${viewBoxX}" y="${viewBoxY}" width="${viewBoxW}" height="${viewBoxH}" fill="url(#lne-dot-grid)" />`;
  } else if (gridMode === 'grid') {
    const lineColor = isDark ? 'rgba(255, 255, 255, 0.06)' : 'rgba(23, 23, 23, 0.06)';
    gridPattern = `
    <pattern id="lne-line-grid" width="28" height="28" patternUnits="userSpaceOnUse">
      <path d="M 28 0 L 0 0 0 28" fill="none" stroke="${lineColor}" stroke-width="1"/>
    </pattern>`;
    gridRect = `<rect x="${viewBoxX}" y="${viewBoxY}" width="${viewBoxW}" height="${viewBoxH}" fill="url(#lne-line-grid)" />`;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBoxX} ${viewBoxY} ${viewBoxW} ${viewBoxH}" width="${viewBoxW}" height="${viewBoxH}">
  <defs>
    <marker id="arrowhead" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 0 1.5 L 10 5 L 0 8.5 z" fill="${arrowheadColor}" />
    </marker>${gridPattern}
  </defs>
  ${bgRect}
  ${gridRect}
  ${elementsSvg}
</svg>`;
}
