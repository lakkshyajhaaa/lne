import { Bounds2D, CanvasElement, CanvasGridMode, CanvasThemeMode, Point2D } from '../model/types.js';
import { Camera } from '../viewport/camera.js';
import { SceneGraph } from '../scene/scene-graph.js';
import { boundsFromElement, combineBounds, createBounds } from '../geometry/bounds.js';
import { drawSmoothPath } from '../geometry/curves.js';
import { getBoundingBoxHandles, getRotationHandlePoint } from '../geometry/handles.js';
import { SnapGuide } from '../geometry/snapping.js';

export interface LaserPoint {
  x: number;
  y: number;
  time: number;
}

export interface RenderOverlayState {
  selectedElementIds: Set<string>;
  hoveredElementId: string | null;
  inProgressElement: CanvasElement | null;
  marqueeBox?: Bounds2D | null;
  snapGuides?: SnapGuide[];
  laserTrail?: LaserPoint[];
  rotationAngleDeg?: number | null;
}

export class CanvasRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private camera: Camera;
  private scene: SceneGraph;
  private theme: CanvasThemeMode = 'light';
  private gridMode: CanvasGridMode = 'dots';
  private dprOverride?: number;
  private backgroundColorOverride?: string;
  private transparentBackground: boolean = false;

  private overlayState: RenderOverlayState = {
    selectedElementIds: new Set(),
    hoveredElementId: null,
    inProgressElement: null,
    marqueeBox: null,
    snapGuides: [],
    laserTrail: [],
    rotationAngleDeg: null,
  };

  private animationFrameId: number | null = null;
  private isDestroyed: boolean = false;
  private width: number = 800;
  private height: number = 600;

  constructor(canvas: HTMLCanvasElement, camera: Camera, scene: SceneGraph, theme: CanvasThemeMode = 'light') {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Canvas 2D context is not available');
    }
    this.ctx = context;
    this.camera = camera;
    this.scene = scene;
    this.theme = theme;

    this.camera.onChange(() => {
      this.scene.markDirty();
    });

    this.startLoop();
  }

  public setTheme(theme: CanvasThemeMode): void {
    this.theme = theme;
    this.scene.markDirty();
  }

  public setGridMode(mode: CanvasGridMode): void {
    this.gridMode = mode;
    this.scene.markDirty();
  }

  public getGridMode(): CanvasGridMode {
    return this.gridMode;
  }

  public setDpr(dpr: number): void {
    this.dprOverride = dpr;
    this.scene.markDirty();
  }

  public setBackgroundColor(color?: string): void {
    this.backgroundColorOverride = color;
    this.scene.markDirty();
  }

  public setTransparentBackground(transparent: boolean): void {
    this.transparentBackground = transparent;
    this.scene.markDirty();
  }

  public resize(width: number, height: number): void {
    if (this.width === width && this.height === height) return;
    this.width = Math.max(1, width);
    this.height = Math.max(1, height);

    const dpr = this.dprOverride ?? (typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1);
    this.canvas.width = Math.round(this.width * dpr);
    this.canvas.height = Math.round(this.height * dpr);
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;

    this.scene.markDirty();
  }

  public setOverlayState(state: Partial<RenderOverlayState>): void {
    this.overlayState = { ...this.overlayState, ...state };
    this.scene.markDirty();
  }

  public renderNow(): void {
    this.renderFrame();
  }

  public destroy(): void {
    this.isDestroyed = true;
    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
  }

  private startLoop(): void {
    const loop = () => {
      if (this.isDestroyed) return;

      // When laser pointer trail is decaying, keep requesting frames
      const hasLaser = this.overlayState.laserTrail && this.overlayState.laserTrail.length > 0;

      if (this.scene.getDirty() || hasLaser) {
        this.renderFrame();
        this.scene.clearDirty();
      }

      this.animationFrameId = requestAnimationFrame(loop);
    };

    this.animationFrameId = requestAnimationFrame(loop);
  }

  private renderFrame(): void {
    const ctx = this.ctx;
    const dpr = this.dprOverride ?? (typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1);

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // 1. Render Background & Grid
    this.renderBackground(ctx);

    // 2. Apply Camera Viewport Transform for Scene Elements
    ctx.save();
    const zoom = this.camera.getZoom();
    const pan = this.camera.getPan();

    ctx.scale(zoom, zoom);
    ctx.translate(pan.x, pan.y);

    const visibleBounds = this.camera.getVisibleWorldBounds(this.width, this.height);
    const visibleElements = this.scene.getElementsInBounds(visibleBounds);

    for (const el of visibleElements) {
      this.renderElement(ctx, el);
    }

    if (this.overlayState.inProgressElement) {
      this.renderElement(ctx, this.overlayState.inProgressElement);
    }

    ctx.restore();

    // 3. Render Interaction Overlays & Laser Trail
    this.renderOverlays(ctx);
  }

  /**
   * Layer 0: Background Surface (Dot Grid, Blueprint Grid, or Clean Paper)
   */
  private renderBackground(ctx: CanvasRenderingContext2D): void {
    if (this.transparentBackground) return;

    const isDark = this.theme === 'dark';
    ctx.fillStyle = this.backgroundColorOverride ?? (isDark ? '#1A1A18' : '#F7F5F0');
    ctx.fillRect(0, 0, this.width, this.height);

    if (this.gridMode === 'clean') return;

    const zoom = this.camera.getZoom();
    const pan = this.camera.getPan();
    const rawStep = 28;
    const gridSpacing = rawStep * zoom;

    if (gridSpacing < 8) return;

    if (this.gridMode === 'dots') {
      const dotColor = isDark ? 'rgba(245, 236, 204, 0.12)' : 'rgba(23, 23, 23, 0.12)';
      ctx.fillStyle = dotColor;

      const startX = ((pan.x * zoom) % gridSpacing + gridSpacing) % gridSpacing;
      const startY = ((pan.y * zoom) % gridSpacing + gridSpacing) % gridSpacing;
      const dotRadius = Math.max(1, Math.min(2.5, 1.2 * Math.sqrt(zoom)));

      ctx.beginPath();
      for (let x = startX; x < this.width; x += gridSpacing) {
        for (let y = startY; y < this.height; y += gridSpacing) {
          ctx.moveTo(x + dotRadius, y);
          ctx.arc(x, y, dotRadius, 0, Math.PI * 2);
        }
      }
      ctx.fill();
    } else if (this.gridMode === 'grid') {
      // Modernist Blueprint Grid
      const lineColor = isDark ? 'rgba(255, 255, 255, 0.05)' : 'rgba(23, 23, 23, 0.06)';
      ctx.strokeStyle = lineColor;
      ctx.lineWidth = 1;

      const startX = ((pan.x * zoom) % gridSpacing + gridSpacing) % gridSpacing;
      const startY = ((pan.y * zoom) % gridSpacing + gridSpacing) % gridSpacing;

      ctx.beginPath();
      for (let x = startX; x < this.width; x += gridSpacing) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, this.height);
      }
      for (let y = startY; y < this.height; y += gridSpacing) {
        ctx.moveTo(0, y);
        ctx.lineTo(this.width, y);
      }
      ctx.stroke();
    }
  }

  /**
   * Applies precision architectural fills (cross-hatch or stipple)
   */
  private applyArchitecturalFill(
    ctx: CanvasRenderingContext2D,
    el: CanvasElement,
    halfW: number,
    halfH: number
  ): void {
    const fillStyle = el.style.fillStyle || 'solid';
    const fillColor = el.style.fillColor;

    if (!fillColor || fillColor === 'none') return;

    if (fillStyle === 'solid') {
      ctx.fill();
      return;
    }

    ctx.save();
    ctx.clip();

    if (fillStyle === 'hatch') {
      // 45-degree technical architectural cross-hatch
      ctx.strokeStyle = fillColor === '#252522' || fillColor === '#171717' ? (this.theme === 'dark' ? '#F7F5F0' : '#171717') : fillColor;
      ctx.lineWidth = 1;
      ctx.setLineDash([]);
      const step = 8;
      const span = halfW + halfH + 20;

      ctx.beginPath();
      for (let x = -span; x < span; x += step) {
        ctx.moveTo(x - span, -span);
        ctx.lineTo(x + span, span);
      }
      ctx.stroke();
    } else if (fillStyle === 'stipple') {
      // Modernist pointillist stipple fill
      ctx.fillStyle = fillColor === '#252522' || fillColor === '#171717' ? (this.theme === 'dark' ? '#F7F5F0' : '#171717') : fillColor;
      const step = 8;
      const radius = 1;

      ctx.beginPath();
      for (let x = -halfW; x <= halfW; x += step) {
        for (let y = -halfH; y <= halfH; y += step) {
          ctx.moveTo(x + radius, y);
          ctx.arc(x, y, radius, 0, Math.PI * 2);
        }
      }
      ctx.fill();
    }

    ctx.restore();
  }

  /**
   * Layer 1: Vector Scene Element Primitive Rendering
   */
  private renderElement(ctx: CanvasRenderingContext2D, el: CanvasElement): void {
    ctx.save();

    ctx.globalAlpha = Math.max(0, Math.min(1, el.style.opacity ?? 1));

    const cx = el.x + el.width / 2;
    const cy = el.y + el.height / 2;

    ctx.translate(cx, cy);
    if (Math.abs(el.rotation) > 1e-6) {
      ctx.rotate(el.rotation);
    }

    const strokeWidth = el.style.strokeWidth || 2;
    ctx.lineWidth = strokeWidth;
    ctx.strokeStyle = el.style.strokeColor || '#171717';
    ctx.fillStyle = el.style.fillColor || 'none';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (el.style.strokeStyle === 'dashed') {
      ctx.setLineDash([8, 6]);
    } else if (el.style.strokeStyle === 'dotted') {
      ctx.setLineDash([3, 5]);
    } else {
      ctx.setLineDash([]);
    }

    const halfW = el.width / 2;
    const halfH = el.height / 2;

    switch (el.type) {
      case 'rectangle': {
        const roundness = el.cornerRadius ?? el.style.roundness ?? 12;
        const clampedRadius = Math.min(roundness, halfW, halfH);

        ctx.beginPath();
        if (typeof ctx.roundRect === 'function') {
          ctx.roundRect(-halfW, -halfH, el.width, el.height, clampedRadius);
        } else {
          ctx.rect(-halfW, -halfH, el.width, el.height);
        }

        this.applyArchitecturalFill(ctx, el, halfW, halfH);

        if (el.style.strokeColor && el.style.strokeColor !== 'none' && strokeWidth > 0) {
          ctx.stroke();
        }

        // Render Container Bound Text / Math Label
        const rectEl = el as any;
        if (rectEl.label) {
          ctx.save();
          const fontSize = 15;
          ctx.font = `600 ${fontSize}px Manrope, system-ui, sans-serif`;
          ctx.fillStyle = el.style.strokeColor || (this.theme === 'dark' ? '#F7F5F0' : '#171717');
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(rectEl.label, 0, 0);
          ctx.restore();
        }
        break;
      }

      case 'ellipse': {
        ctx.beginPath();
        ctx.ellipse(0, 0, Math.max(0.1, halfW), Math.max(0.1, halfH), 0, 0, Math.PI * 2);

        this.applyArchitecturalFill(ctx, el, halfW, halfH);

        if (el.style.strokeColor && el.style.strokeColor !== 'none' && strokeWidth > 0) {
          ctx.stroke();
        }

        // Render Container Bound Text / Math Label
        const ellipseEl = el as any;
        if (ellipseEl.label) {
          ctx.save();
          const fontSize = 15;
          ctx.font = `600 ${fontSize}px Manrope, system-ui, sans-serif`;
          ctx.fillStyle = el.style.strokeColor || (this.theme === 'dark' ? '#F7F5F0' : '#171717');
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(ellipseEl.label, 0, 0);
          ctx.restore();
        }
        break;
      }

      case 'line':
      case 'arrow': {
        const lineEl = el as any;
        if (lineEl.points && lineEl.points.length >= 2) {
          ctx.beginPath();
          const first = lineEl.points[0];
          ctx.moveTo(first.x - halfW, first.y - halfH);

          for (let i = 1; i < lineEl.points.length; i++) {
            const p = lineEl.points[i];
            ctx.lineTo(p.x - halfW, p.y - halfH);
          }

          if (el.style.strokeColor && el.style.strokeColor !== 'none' && strokeWidth > 0) {
            ctx.stroke();
          }

          const hasArrow = el.type === 'arrow' || Boolean(lineEl.arrowEnd);
          if (hasArrow && lineEl.points.length >= 2) {
            const pLast = lineEl.points[lineEl.points.length - 1];
            const pPrev = lineEl.points[lineEl.points.length - 2];
            const angle = Math.atan2(pLast.y - pPrev.y, pLast.x - pPrev.x);
            const headLength = Math.max(12, strokeWidth * 4);

            ctx.save();
            ctx.fillStyle = el.style.strokeColor || '#171717';
            ctx.translate(pLast.x - halfW, pLast.y - halfH);
            ctx.rotate(angle);

            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(-headLength, -headLength * 0.4);
            ctx.lineTo(-headLength * 0.7, 0);
            ctx.lineTo(-headLength, headLength * 0.4);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
          }
        }
        break;
      }

      case 'pen': {
        const penEl = el as any;
        if (penEl.points && penEl.points.length >= 1) {
          ctx.beginPath();
          const translatedPoints = penEl.points.map((p: Point2D) => ({
            x: p.x - halfW,
            y: p.y - halfH,
          }));

          drawSmoothPath(ctx, translatedPoints);
          if (el.style.strokeColor && el.style.strokeColor !== 'none' && strokeWidth > 0) {
            ctx.stroke();
          }
        }
        break;
      }

      case 'text': {
        const fontSize = el.fontSize || 16;
        const fontFamily = el.fontFamily || 'Manrope, system-ui, sans-serif';
        ctx.font = `600 ${fontSize}px ${fontFamily}`;
        ctx.fillStyle = el.style.strokeColor || (this.theme === 'dark' ? '#F7F5F0' : '#171717');
        ctx.textAlign = el.textAlign || 'left';
        ctx.textBaseline = 'top';

        const textX = el.textAlign === 'center' ? 0 : el.textAlign === 'right' ? halfW : -halfW;
        const lines = el.text.split('\n');
        const lineHeight = fontSize * (el.lineHeight || 1.4);

        for (let i = 0; i < lines.length; i++) {
          ctx.fillText(lines[i], textX, -halfH + i * lineHeight);
        }
        break;
      }
    }

    // Locked Badge indicator
    if (el.isLocked) {
      ctx.save();
      ctx.fillStyle = '#171717';
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(halfW - 8, -halfH + 8, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Wikilink indicator badge
    if (el.wikilink) {
      ctx.save();
      ctx.fillStyle = '#FF5B18';
      ctx.beginPath();
      ctx.arc(halfW - 6, -halfH + 6, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
  }

  /**
   * Layer 3: Interaction Overlay, Selection Bounds, Rotation Stem & Handles
   */
  private renderOverlays(ctx: CanvasRenderingContext2D): void {
    const isDark = this.theme === 'dark';
    const accentColor = isDark ? '#FFCA08' : '#FF5B18';

    // 1. Render Smart Snapping Guidelines
    if (this.overlayState.snapGuides && this.overlayState.snapGuides.length > 0) {
      ctx.save();
      ctx.strokeStyle = '#FF5B18';
      ctx.lineWidth = 1;
      ctx.setLineDash([2, 2]);

      for (const guide of this.overlayState.snapGuides) {
        if (guide.type === 'x') {
          const screen = this.camera.worldToScreen({ x: guide.value, y: 0 });
          ctx.beginPath();
          ctx.moveTo(screen.x, 0);
          ctx.lineTo(screen.x, this.height);
          ctx.stroke();
        } else {
          const screen = this.camera.worldToScreen({ x: 0, y: guide.value });
          ctx.beginPath();
          ctx.moveTo(0, screen.y);
          ctx.lineTo(this.width, screen.y);
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    // 2. Render Marquee Selection Box
    if (this.overlayState.marqueeBox) {
      const box = this.overlayState.marqueeBox;
      const topLeft = this.camera.worldToScreen({ x: box.minX, y: box.minY });
      const bottomRight = this.camera.worldToScreen({ x: box.maxX, y: box.maxY });
      const w = bottomRight.x - topLeft.x;
      const h = bottomRight.y - topLeft.y;

      ctx.save();
      ctx.fillStyle = isDark ? 'rgba(255, 202, 8, 0.08)' : 'rgba(255, 91, 24, 0.08)';
      ctx.strokeStyle = accentColor;
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);

      ctx.fillRect(topLeft.x, topLeft.y, w, h);
      ctx.strokeRect(topLeft.x, topLeft.y, w, h);
      ctx.restore();
    }

    // 3. Render Selection Bounding Box, 8 Handles & Orbital Rotation Handle
    const selectedElements: CanvasElement[] = [];
    for (const id of this.overlayState.selectedElementIds) {
      const el = this.scene.getElement(id);
      if (el) selectedElements.push(el);
    }

    if (selectedElements.length > 0) {
      const worldBounds = combineBounds(selectedElements.map(boundsFromElement));
      const topLeft = this.camera.worldToScreen({ x: worldBounds.minX, y: worldBounds.minY });
      const bottomRight = this.camera.worldToScreen({ x: worldBounds.maxX, y: worldBounds.maxY });

      const w = bottomRight.x - topLeft.x;
      const h = bottomRight.y - topLeft.y;

      const screenBounds = createBounds(topLeft.x - 4, topLeft.y - 4, topLeft.x + w + 4, topLeft.y + h + 4);

      ctx.save();
      ctx.strokeStyle = accentColor;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 4]);
      ctx.strokeRect(screenBounds.minX, screenBounds.minY, screenBounds.width, screenBounds.height);

      // Rotation stem line & handle
      const rotHandle = getRotationHandlePoint(screenBounds, 24);
      const midX = (screenBounds.minX + screenBounds.maxX) / 2;

      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.moveTo(midX, screenBounds.minY);
      ctx.lineTo(rotHandle.x, rotHandle.y);
      ctx.stroke();

      // Circular Rotation Handle
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(rotHandle.x, rotHandle.y, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Live Angle Readout Pill if rotating
      if (typeof this.overlayState.rotationAngleDeg === 'number') {
        const degText = `${this.overlayState.rotationAngleDeg.toFixed(1)}°`;
        ctx.font = 'bold 11px JetBrains Mono, monospace';
        const textMetrics = ctx.measureText(degText);
        const pillW = textMetrics.width + 12;
        const pillH = 20;

        ctx.fillStyle = '#171717';
        if (typeof ctx.roundRect === 'function') {
          ctx.beginPath();
          ctx.roundRect(rotHandle.x - pillW / 2, rotHandle.y - 28, pillW, pillH, 10);
          ctx.fill();
        } else {
          ctx.fillRect(rotHandle.x - pillW / 2, rotHandle.y - 28, pillW, pillH);
        }

        ctx.fillStyle = '#FFFFFF';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(degText, rotHandle.x, rotHandle.y - 18);
      }

      // 8 Handles
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = accentColor;
      ctx.lineWidth = 1.5;

      const handleSize = 7;
      const handles = getBoundingBoxHandles(screenBounds);

      for (const hInfo of handles) {
        ctx.fillRect(hInfo.x - handleSize / 2, hInfo.y - handleSize / 2, handleSize, handleSize);
        ctx.strokeRect(hInfo.x - handleSize / 2, hInfo.y - handleSize / 2, handleSize, handleSize);
      }

      ctx.restore();
    }

    // 4. Render Transient Laser Pointer Trail
    const now = Date.now();
    if (this.overlayState.laserTrail && this.overlayState.laserTrail.length > 1) {
      const trail = this.overlayState.laserTrail.filter((pt) => now - pt.time < 1200);
      this.overlayState.laserTrail = trail;

      if (trail.length > 1) {
        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        for (let i = 1; i < trail.length; i++) {
          const p1 = this.camera.worldToScreen(trail[i - 1]);
          const p2 = this.camera.worldToScreen(trail[i]);
          const age = now - trail[i].time;
          const life = Math.max(0, 1 - age / 1200);

          ctx.strokeStyle = `rgba(255, 91, 24, ${life * 0.9})`;
          ctx.lineWidth = Math.max(1, 4 * life);
          ctx.beginPath();
          ctx.moveTo(p1.x, p1.y);
          ctx.lineTo(p2.x, p2.y);
          ctx.stroke();
        }

        // Luminous glowing tip
        const last = this.camera.worldToScreen(trail[trail.length - 1]);
        ctx.fillStyle = '#FF5B18';
        ctx.shadowColor = '#FF5B18';
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(last.x, last.y, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  }
}
