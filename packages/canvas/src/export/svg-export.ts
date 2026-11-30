import {
  ArrowheadType,
  CanvasDocument,
  CanvasElement,
  CanvasGridMode,
  CanvasThemeMode,
} from '../model/types.js';
import { boundsFromElement, combineBounds } from '../geometry/bounds.js';
import { getCatmullRomPath } from '../geometry/curves.js';
import {
  buildArrowSvgPathData,
  getLineOrArrowEndTangents,
  LinearElement,
} from '../geometry/arrow-path.js';
import {
  resolveContainerLabelColor,
  resolvePatternInkColor,
  resolveThemeStrokeColor,
} from '../render/color-utils.js';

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

function colorToken(color: string): string {
  return color.replace(/[^a-zA-Z0-9]/g, '').toLowerCase() || 'ink';
}

interface SvgDefsCollector {
  markers: Map<string, string>;
  patterns: Map<string, string>;
  paths: Map<string, string>;
}

function ensureArrowMarker(
  defs: SvgDefsCollector,
  type: ArrowheadType,
  color: string
): string | null {
  if (type === 'none' || color === 'none') return null;
  const id = `lne-head-${type}-${colorToken(color)}`;
  if (!defs.markers.has(id)) {
    if (type === 'triangle') {
      defs.markers.set(
        id,
        `<marker id="${id}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 0 1.5 L 10 5 L 0 8.5 z" fill="${escapeXml(color)}" />
    </marker>`
      );
    } else if (type === 'circle') {
      defs.markers.set(
        id,
        `<marker id="${id}" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
      <circle cx="5" cy="5" r="3.5" fill="${escapeXml(color)}" />
    </marker>`
      );
    } else if (type === 'bar') {
      defs.markers.set(
        id,
        `<marker id="${id}" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <line x1="5" y1="1.5" x2="5" y2="8.5" stroke="${escapeXml(color)}" stroke-width="2" stroke-linecap="round" />
    </marker>`
      );
    }
  }
  return id;
}

function resolveSvgFill(
  el: CanvasElement,
  resolvedStroke: string,
  theme: CanvasThemeMode,
  defs: SvgDefsCollector
): string {
  const rawFill = el.style.fillColor;
  const fillStyle = el.style.fillStyle || 'solid';
  const hasFill = Boolean(rawFill) && rawFill !== 'none';

  if (fillStyle === 'solid') {
    return hasFill ? rawFill! : 'none';
  }

  const patternInk = resolvePatternInkColor(rawFill, resolvedStroke, theme);
  const bgToken = hasFill ? colorToken(rawFill!) : 'none';
  const id = `lne-${fillStyle}-${colorToken(patternInk)}-${bgToken}`;

  if (!defs.patterns.has(id)) {
    const backdrop = hasFill
      ? `<rect width="8" height="8" fill="${escapeXml(rawFill!)}" fill-opacity="0.4" />\n      `
      : '';

    if (fillStyle === 'hatch') {
      defs.patterns.set(
        id,
        `<pattern id="${id}" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
      ${backdrop}<line x1="4" y1="0" x2="4" y2="8" stroke="${escapeXml(patternInk)}" stroke-width="1.2" stroke-opacity="0.65" />
    </pattern>`
      );
    } else if (fillStyle === 'stipple') {
      defs.patterns.set(
        id,
        `<pattern id="${id}" width="8" height="8" patternUnits="userSpaceOnUse">
      ${backdrop}<circle cx="4" cy="4" r="1.1" fill="${escapeXml(patternInk)}" fill-opacity="0.72" />
    </pattern>`
      );
    }
  }

  return `url(#${id})`;
}

function renderContainerLabelSvg(
  el: CanvasElement,
  label: string,
  labelAlign: 'center' | 'top' | 'bottom' | undefined,
  resolvedStroke: string,
  theme: CanvasThemeMode,
  opacity: number,
  transform: string
): string {
  const lines = label.split('\n');
  const fontSize = 14;
  const lineHeight = fontSize * 1.38;
  const totalH = lines.length * lineHeight;
  const cx = el.x + el.width / 2;
  const cy = el.y + el.height / 2;

  let startY: number;
  if (labelAlign === 'top') {
    startY = el.y + 14 + fontSize * 0.85;
  } else if (labelAlign === 'bottom') {
    startY = el.y + el.height - 14 - totalH + fontSize * 0.85;
  } else {
    startY = cy - totalH / 2 + fontSize * 0.85;
  }

  const labelFill = resolveContainerLabelColor(
    resolvedStroke,
    el.style.fillColor,
    el.style.fillStyle,
    theme
  );

  const tspans = lines
    .map(
      (line, idx) =>
        `<tspan x="${cx.toFixed(2)}" y="${(startY + idx * lineHeight).toFixed(2)}">${escapeXml(line)}</tspan>`
    )
    .join('');

  return `<text font-family="Manrope, system-ui, sans-serif" font-size="${fontSize}" font-weight="600" text-anchor="middle" fill="${escapeXml(labelFill)}" opacity="${opacity}" ${transform}>${tspans}</text>`;
}

function renderArrowLabelSvg(
  el: LinearElement,
  resolvedStroke: string,
  theme: CanvasThemeMode,
  strokeWidth: number,
  opacity: number,
  transform: string,
  defs: SvgDefsCollector
): string {
  const label = el.label || '';
  if (!label) return '';

  const pts = el.points;
  const chordDx = pts[pts.length - 1].x - pts[0].x;
  const chordDy = pts[pts.length - 1].y - pts[0].y;
  const shouldReverse = chordDx < -1e-3 || (Math.abs(chordDx) <= 1e-3 && chordDy > 1e-3);

  const baseD = buildArrowSvgPathData(el, shouldReverse);
  const { startAngle, endAngle } = getLineOrArrowEndTangents(el);

  const pFirst = shouldReverse ? pts[pts.length - 1] : pts[0];
  const pLast = shouldReverse ? pts[0] : pts[pts.length - 1];
  const firstOutAngle = shouldReverse ? endAngle : startAngle;
  const lastOutAngle = shouldReverse ? startAngle : endAngle;

  const wingLen = 200;
  const startAbs = { x: el.x + pFirst.x, y: el.y + pFirst.y };
  const endAbs = { x: el.x + pLast.x, y: el.y + pLast.y };
  const wingStart = {
    x: startAbs.x + Math.cos(firstOutAngle) * wingLen,
    y: startAbs.y + Math.sin(firstOutAngle) * wingLen,
  };
  const wingEnd = {
    x: endAbs.x + Math.cos(lastOutAngle) * wingLen,
    y: endAbs.y + Math.sin(lastOutAngle) * wingLen,
  };

  // Replace leading "M sx sy" with extended wing so startOffset="50%" preserves midpoint even for wide labels
  const restMatch = baseD.replace(/^M\s+[-0-9.]+\s+[-0-9.]+\s*/, '');
  const textPathD = `M ${wingStart.x.toFixed(2)} ${wingStart.y.toFixed(2)} L ${startAbs.x.toFixed(2)} ${startAbs.y.toFixed(2)} ${restMatch} L ${wingEnd.x.toFixed(2)} ${wingEnd.y.toFixed(2)}`;

  const tpId = `lne-textpath-${colorToken(el.id)}`;
  defs.paths.set(tpId, `<path id="${tpId}" d="${textPathD}" fill="none" />`);

  const canvasBg = theme === 'dark' ? '#1C1C1A' : '#F7F5F0';
  const textFill =
    resolvedStroke === 'none' ? (theme === 'dark' ? '#F7F5F0' : '#171717') : resolvedStroke;
  const fontSize = 13;
  const lineHeight = fontSize * 1.3;
  const lines = label.split('\n');
  const baseDy = -(12 + strokeWidth / 2);

  return lines
    .map((lineText, idx) => {
      if (!lineText) return '';
      const dy = baseDy - (lines.length - 1 - idx) * lineHeight;
      return `<text font-family="Manrope, system-ui, sans-serif" font-size="${fontSize}" font-weight="600" dy="${dy.toFixed(1)}" fill="${escapeXml(textFill)}" paint-order="stroke" stroke="${canvasBg}" stroke-width="4" stroke-linejoin="round" opacity="${opacity}" ${transform}><textPath href="#${tpId}" startOffset="50%" text-anchor="middle">${escapeXml(lineText)}</textPath></text>`;
    })
    .filter(Boolean)
    .join('\n  ');
}

function elementToSvg(
  el: CanvasElement,
  theme: CanvasThemeMode,
  defs: SvgDefsCollector
): string {
  const opacity = el.style.opacity ?? 1;
  const stroke = resolveThemeStrokeColor(el.style.strokeColor, theme);
  const strokeWidth = el.style.strokeWidth ?? 2;
  const fill = resolveSvgFill(el, stroke, theme, defs);
  const dashArray =
    el.style.strokeStyle === 'dashed'
      ? 'stroke-dasharray="8 6"'
      : el.style.strokeStyle === 'dotted'
      ? 'stroke-dasharray="3 5"'
      : '';

  const cx = el.x + el.width / 2;
  const cy = el.y + el.height / 2;
  const rotDeg = (el.rotation * 180) / Math.PI;
  const transform =
    Math.abs(el.rotation) > 1e-6
      ? `transform="rotate(${rotDeg.toFixed(2)} ${cx.toFixed(2)} ${cy.toFixed(2)})"`
      : '';

  switch (el.type) {
    case 'rectangle': {
      const rx = el.cornerRadius ?? el.style.roundness ?? 12;
      const shape = `<rect x="${el.x}" y="${el.y}" width="${el.width}" height="${el.height}" rx="${rx}" fill="${fill}" stroke="${stroke}" stroke-width="${strokeWidth}" opacity="${opacity}" ${dashArray} ${transform} />`;
      if (el.label) {
        return `${shape}\n  ${renderContainerLabelSvg(el, el.label, el.labelAlign, stroke, theme, opacity, transform)}`;
      }
      return shape;
    }

    case 'ellipse': {
      const rX = el.width / 2;
      const rY = el.height / 2;
      const shape = `<ellipse cx="${cx}" cy="${cy}" rx="${rX}" ry="${rY}" fill="${fill}" stroke="${stroke}" stroke-width="${strokeWidth}" opacity="${opacity}" ${dashArray} ${transform} />`;
      if (el.label) {
        return `${shape}\n  ${renderContainerLabelSvg(el, el.label, el.labelAlign, stroke, theme, opacity, transform)}`;
      }
      return shape;
    }

    case 'line':
    case 'arrow': {
      if (!el.points || el.points.length < 2) return '';
      const d = buildArrowSvgPathData(el, false);

      const startHead: ArrowheadType = el.type === 'arrow' ? el.startArrowhead ?? 'none' : 'none';
      const endHead: ArrowheadType =
        el.type === 'arrow' ? el.endArrowhead ?? 'triangle' : el.arrowEnd ? 'triangle' : 'none';

      const startMarkerId = ensureArrowMarker(defs, startHead, stroke);
      const endMarkerId = ensureArrowMarker(defs, endHead, stroke);
      const markerStartAttr = startMarkerId ? `marker-start="url(#${startMarkerId})"` : '';
      const markerEndAttr = endMarkerId ? `marker-end="url(#${endMarkerId})"` : '';

      const pathSvg = `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round" ${markerStartAttr} ${markerEndAttr} opacity="${opacity}" ${dashArray} ${transform} />`;

      if (!el.label) {
        return pathSvg;
      }

      const labelSvg = renderArrowLabelSvg(el, stroke, theme, strokeWidth, opacity, transform, defs);
      return `${pathSvg}\n  ${labelSvg}`;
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
      const textFill = stroke === 'none' ? (theme === 'dark' ? '#F7F5F0' : '#171717') : stroke;
      const lines = el.text.split('\n');
      const lineHeight = fontSize * (el.lineHeight || 1.4);

      const tspans = lines
        .map(
          (line, idx) =>
            `<tspan x="${textX}" y="${(el.y + fontSize + idx * lineHeight).toFixed(2)}">${escapeXml(line)}</tspan>`
        )
        .join('');

      return `<text font-family="${escapeXml(fontFamily)}" font-size="${fontSize}" font-weight="600" text-anchor="${anchor}" fill="${escapeXml(textFill)}" opacity="${opacity}" ${transform}>${tspans}</text>`;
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
  const background = options.background ?? (isDark ? '#1C1C1A' : '#F7F5F0');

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

  const defs: SvgDefsCollector = {
    markers: new Map(),
    patterns: new Map(),
    paths: new Map(),
  };

  // Deterministically sort elements by zIndex
  const sorted = [...doc.elements].sort((a, b) => a.zIndex - b.zIndex);
  const elementsSvg = sorted.map((el) => elementToSvg(el, theme, defs)).join('\n  ');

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

  const markerDefs = Array.from(defs.markers.values()).join('\n    ');
  const patternDefs = Array.from(defs.patterns.values()).join('\n    ');
  const pathDefs = Array.from(defs.paths.values()).join('\n    ');

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBoxX} ${viewBoxY} ${viewBoxW} ${viewBoxH}" width="${viewBoxW}" height="${viewBoxH}">
  <defs>
    ${markerDefs}${patternDefs ? `\n    ${patternDefs}` : ''}${pathDefs ? `\n    ${pathDefs}` : ''}${gridPattern}
  </defs>
  ${bgRect}
  ${gridRect}
  ${elementsSvg}
</svg>`;
}
