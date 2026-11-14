import { CanvasDocument, CanvasGridMode, CanvasThemeMode } from '../model/types.js';
import { boundsFromElement, combineBounds } from '../geometry/bounds.js';
import { SceneGraph } from '../scene/scene-graph.js';
import { Camera } from '../viewport/camera.js';
import { CanvasRenderer } from '../render/renderer.js';

export type ImageExportFormat = 'png' | 'jpeg' | 'jpg' | 'webp';

export interface ImageExportOptions {
  format?: ImageExportFormat;
  quality?: number; // 0.0 to 1.0 (for jpeg and webp, default 0.95)
  scale?: number; // 1, 2, 3 (default 2)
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

export interface PngExportOptions extends ImageExportOptions {}

/**
 * Maps format string to canonical MIME type
 */
export function getMimeTypeForFormat(format: ImageExportFormat = 'png'): string {
  switch (format) {
    case 'jpeg':
    case 'jpg':
      return 'image/jpeg';
    case 'webp':
      return 'image/webp';
    case 'png':
    default:
      return 'image/png';
  }
}

/**
 * Renders document to an Image Data URL (PNG, JPEG, WebP) using an offscreen canvas
 * with high-fidelity WYSIWYG support (theme, grid surface, and viewport framing)
 */
export async function exportToImageDataUrl(
  doc: CanvasDocument,
  options: ImageExportOptions = {}
): Promise<string> {
  const format = options.format ?? 'png';
  const scale = options.scale ?? 2;
  const padding = options.padding ?? 40;
  const quality = options.quality ?? 0.95;
  const theme = options.theme ?? 'light';
  const isDark = theme === 'dark';
  const gridMode = options.gridMode ?? 'dots';

  // For JPEG, transparency is not supported by the format. Default to theme background.
  const isJpeg = format === 'jpeg' || format === 'jpg';
  let background = options.background ?? (isDark ? '#1A1A18' : '#F7F5F0');
  if (isJpeg && background === 'transparent') {
    background = isDark ? '#1A1A18' : '#FFFFFF';
  }

  if (typeof document === 'undefined') {
    return '';
  }

  const camera = new Camera();
  let width: number;
  let height: number;

  if (options.view === 'viewport') {
    width = Math.max(100, Math.ceil(options.viewportWidth || 1200));
    height = Math.max(100, Math.ceil(options.viewportHeight || 800));
    const pan = options.cameraPan || { x: 0, y: 0 };
    const zoom = options.cameraZoom ?? 1;
    camera.setPan(pan.x, pan.y);
    camera.setZoom(zoom);
  } else {
    const allBounds = doc.elements.map(boundsFromElement);
    const bbox = combineBounds(allBounds);

    width = Math.max(100, Math.ceil(bbox.width + padding * 2));
    height = Math.max(100, Math.ceil(bbox.height + padding * 2));

    // Camera setup to center content with padding
    camera.setPan(-(bbox.minX - padding), -(bbox.minY - padding));
    camera.setZoom(1);
  }

  const offscreen = document.createElement('canvas');
  const scene = new SceneGraph(doc.elements);
  const renderer = new CanvasRenderer(offscreen, camera, scene, theme);

  renderer.setDpr(scale);
  renderer.setGridMode(gridMode);
  if (background === 'transparent') {
    renderer.setTransparentBackground(true);
  } else {
    renderer.setBackgroundColor(background);
  }

  renderer.resize(width, height);
  renderer.renderNow();

  const mimeType = getMimeTypeForFormat(format);
  const dataUrl = offscreen.toDataURL(mimeType, quality);
  renderer.destroy();

  return dataUrl;
}

export async function exportToPngDataUrl(
  doc: CanvasDocument,
  options: PngExportOptions = {}
): Promise<string> {
  return exportToImageDataUrl(doc, { ...options, format: 'png' });
}

export async function exportToJpgDataUrl(
  doc: CanvasDocument,
  options: ImageExportOptions = {}
): Promise<string> {
  return exportToImageDataUrl(doc, { ...options, format: 'jpeg' });
}

export async function exportToWebpDataUrl(
  doc: CanvasDocument,
  options: ImageExportOptions = {}
): Promise<string> {
  return exportToImageDataUrl(doc, { ...options, format: 'webp' });
}
