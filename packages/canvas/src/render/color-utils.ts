import { CanvasThemeMode, FillStyle } from '../model/types.js';

function parseHexColor(color: string): [number, number, number] | null {
  const c = color.trim();
  if (!c.startsWith('#')) return null;
  const hex = c.slice(1);
  if (hex.length === 3) {
    const r = parseInt(hex[0] + hex[0], 16);
    const g = parseInt(hex[1] + hex[1], 16);
    const b = parseInt(hex[2] + hex[2], 16);
    return Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b) ? null : [r, g, b];
  }
  if (hex.length === 6) {
    const r = parseInt(hex.slice(0, 2), 16);
    const g = parseInt(hex.slice(2, 4), 16);
    const b = parseInt(hex.slice(4, 6), 16);
    return Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b) ? null : [r, g, b];
  }
  return null;
}

function relativeLuminance([r, g, b]: [number, number, number]): number {
  const linear = [r, g, b].map((channel) => {
    const s = channel / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}

export function contrastRatio(fgHex: string, bgHex: string): number {
  const fg = parseHexColor(fgHex);
  const bg = parseHexColor(bgHex);
  if (!fg || !bg) return 7;
  const l1 = relativeLuminance(fg);
  const l2 = relativeLuminance(bg);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

const DARK_INK_TOKENS = new Set(['#171717', '#000000', '#1a1a18', '#1c1c1a', '#252522']);
const LIGHT_PAPER_TOKENS = new Set(['#f7f5f0']);

/**
 * Adapts neutral ink/paper strokes when switching light/dark canvas themes
 * while preserving explicit accent colors.
 */
export function resolveThemeStrokeColor(
  rawStroke: string | undefined,
  theme: CanvasThemeMode
): string {
  if (!rawStroke) return theme === 'dark' ? '#F7F5F0' : '#171717';
  if (rawStroke === 'none') return 'none';
  const normalized = rawStroke.trim().toLowerCase();
  if (theme === 'dark' && DARK_INK_TOKENS.has(normalized)) {
    return '#F7F5F0';
  }
  if (theme === 'light' && LIGHT_PAPER_TOKENS.has(normalized)) {
    return '#171717';
  }
  return rawStroke;
}

/**
 * Resolves legible label text color inside a filled or transparent container.
 */
export function resolveContainerLabelColor(
  resolvedStroke: string,
  fillColor: string | undefined,
  fillStyle: FillStyle | undefined,
  theme: CanvasThemeMode
): string {
  const canvasBg = theme === 'dark' ? '#1C1C1A' : '#F7F5F0';
  const hasSolidFill =
    Boolean(fillColor) &&
    fillColor !== 'none' &&
    fillStyle !== 'hatch' &&
    fillStyle !== 'stipple';

  const bg = hasSolidFill ? fillColor! : canvasBg;
  const candidate =
    resolvedStroke === 'none' ? (theme === 'dark' ? '#F7F5F0' : '#171717') : resolvedStroke;

  if (contrastRatio(candidate, bg) >= 4.2) {
    return candidate;
  }

  const inkContrast = contrastRatio('#171717', bg);
  const paperContrast = contrastRatio('#F7F5F0', bg);
  return inkContrast >= paperContrast ? '#171717' : '#F7F5F0';
}

/**
 * Resolves legible ink color for architectural hatch and stipple patterns
 * over either a tinted fill backdrop or transparent canvas background.
 */
export function resolvePatternInkColor(
  fillColor: string | undefined,
  resolvedStroke: string,
  theme: CanvasThemeMode
): string {
  const hasBackdrop = Boolean(fillColor) && fillColor !== 'none';
  if (!hasBackdrop) {
    return resolvedStroke !== 'none'
      ? resolvedStroke
      : theme === 'dark'
      ? '#F7F5F0'
      : '#171717';
  }
  return resolveContainerLabelColor(resolvedStroke, fillColor, 'solid', theme);
}
