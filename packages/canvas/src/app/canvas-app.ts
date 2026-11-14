import {
  CanvasDocument,
  CanvasElement,
  CanvasGridMode,
  CanvasThemeMode,
  CanvasToolType,
  ElementStyle,
  Point2D,
  RectangleElement,
  EllipseElement,
  LineElement,
  ArrowElement,
  PenElement,
  TextElement,
  Bounds2D,
} from '../model/types.js';
import { Camera } from '../viewport/camera.js';
import { SceneGraph } from '../scene/scene-graph.js';
import { CanvasRenderer, LaserPoint } from '../render/renderer.js';
import { HistoryManager } from '../history/history-manager.js';
import {
  AddElementsCommand,
  DeleteElementsCommand,
  TransformElementsCommand,
  StyleElementsCommand,
  ZIndexCommand,
  TransformDelta,
  StyleDelta,
} from '../history/commands.js';
import { boundsFromElement, combineBounds, createBounds } from '../geometry/bounds.js';
import { getHandleAtPoint, getHandleCursor, TransformHandle } from '../geometry/handles.js';
import { calculateSnapping } from '../geometry/snapping.js';
import { exportToSvg, SvgExportOptions } from '../export/svg-export.js';
import {
  exportToPngDataUrl,
  PngExportOptions,
  exportToImageDataUrl,
  exportToJpgDataUrl,
  exportToWebpDataUrl,
  ImageExportOptions,
} from '../export/png-export.js';
import { exportToPdf } from '../export/pdf-export.js';

export interface CanvasAppOptions {
  theme?: CanvasThemeMode;
  initialDocument?: CanvasDocument;
  onDocumentChange?: (doc: CanvasDocument) => void;
  onSelectionChange?: (selectedIds: string[]) => void;
  onHistoryChange?: (state: { canUndo: boolean; canRedo: boolean }) => void;
  onWikilinkClick?: (targetNote: string) => void;
  onTextEditRequest?: (req: {
    element: TextElement;
    screenX: number;
    screenY: number;
    finish: (newText: string) => void;
  }) => void;
  onContainerLabelEditRequest?: (req: {
    element: RectangleElement | EllipseElement;
    screenX: number;
    screenY: number;
    finish: (newLabel: string) => void;
  }) => void;
}

export class CanvasApp {
  private container: HTMLElement;
  private canvas: HTMLCanvasElement;
  private camera: Camera;
  private scene: SceneGraph;
  private renderer: CanvasRenderer;
  private history: HistoryManager;

  private activeTool: CanvasToolType = 'select';
  private selectedIds: Set<string> = new Set();
  private hoveredId: string | null = null;
  private activeHandle: TransformHandle | null = null;

  private isSpacePanning: boolean = false;
  private isPointerDown: boolean = false;
  private isMarqueeSelecting: boolean = false;
  private isResizing: boolean = false;
  private isRotating: boolean = false;
  private rotationCenter: Point2D = { x: 0, y: 0 };
  private initialRotationMap: Map<string, number> = new Map();

  private dragStartScreen: Point2D = { x: 0, y: 0 };
  private dragStartWorld: Point2D = { x: 0, y: 0 };
  private inProgressElement: CanvasElement | null = null;
  private marqueeBox: Bounds2D | null = null;
  private laserTrail: LaserPoint[] = [];

  // Track original geometry of selected elements during drag/resize/rotation
  private dragElementOrigins: Map<string, { x: number; y: number; width: number; height: number; rotation: number }> =
    new Map();

  // Internal clipboard buffer for copy/paste
  private internalClipboard: CanvasElement[] = [];

  private resizeObserver: ResizeObserver | null = null;
  private options: CanvasAppOptions;
  private currentTheme: CanvasThemeMode;

  constructor(container: HTMLElement, options: CanvasAppOptions = {}) {
    this.container = container;
    this.options = options;

    this.canvas = document.createElement('canvas');
    this.canvas.style.display = 'block';
    this.canvas.style.width = '100%';
    this.canvas.style.height = '100%';
    this.canvas.style.touchAction = 'none';
    this.container.appendChild(this.canvas);

    this.camera = new Camera();
    this.currentTheme = options.theme || 'light';
    this.scene = new SceneGraph(options.initialDocument?.elements);
    this.renderer = new CanvasRenderer(this.canvas, this.camera, this.scene, this.currentTheme);
    this.history = new HistoryManager(this.scene);

    if (options.onHistoryChange) {
      this.history.subscribe(options.onHistoryChange);
    }

    this.bindEvents();
    this.setupResizeObserver();
  }

  public getCamera(): Camera {
    return this.camera;
  }

  public getScene(): SceneGraph {
    return this.scene;
  }

  public getHistory(): HistoryManager {
    return this.history;
  }

  public getTool(): CanvasToolType {
    return this.activeTool;
  }

  public setTool(tool: CanvasToolType): void {
    this.activeTool = tool;
    this.activeHandle = null;
    this.isResizing = false;
    this.isRotating = false;
    this.isMarqueeSelecting = false;
    this.inProgressElement = null;
    this.marqueeBox = null;
    this.renderer.setOverlayState({ inProgressElement: null, marqueeBox: null, snapGuides: [], rotationAngleDeg: null });
    this.updateCursor();
  }

  public setTheme(theme: CanvasThemeMode): void {
    this.currentTheme = theme;
    this.options.theme = theme;
    this.renderer.setTheme(theme);
  }

  public getTheme(): CanvasThemeMode {
    return this.currentTheme;
  }

  public setGridMode(mode: CanvasGridMode): void {
    this.renderer.setGridMode(mode);
  }

  public getGridMode(): CanvasGridMode {
    return this.renderer.getGridMode();
  }

  public getSelectedIds(): string[] {
    return Array.from(this.selectedIds);
  }

  public selectElement(id: string | null): void {
    this.selectedIds.clear();
    if (id) {
      this.selectedIds.add(id);
    }
    this.renderer.setOverlayState({ selectedElementIds: this.selectedIds });
    this.options.onSelectionChange?.(this.getSelectedIds());
  }

  public selectAll(): void {
    this.selectedIds.clear();
    for (const el of this.scene.getAllElements()) {
      if (!el.isLocked) {
        this.selectedIds.add(el.id);
      }
    }
    this.renderer.setOverlayState({ selectedElementIds: this.selectedIds });
    this.options.onSelectionChange?.(this.getSelectedIds());
  }

  public deleteSelected(): void {
    if (this.selectedIds.size === 0) return;
    const elementsToDelete: CanvasElement[] = [];
    for (const id of this.selectedIds) {
      const el = this.scene.getElement(id);
      if (el && !el.isLocked) elementsToDelete.push(el);
    }

    if (elementsToDelete.length > 0) {
      const cmd = new DeleteElementsCommand(elementsToDelete);
      this.history.execute(cmd);
      for (const el of elementsToDelete) {
        this.selectedIds.delete(el.id);
      }
      this.renderer.setOverlayState({ selectedElementIds: this.selectedIds });
      this.options.onSelectionChange?.(this.getSelectedIds());
      this.notifyDocChange();
    }
  }

  public duplicateSelected(): void {
    if (this.selectedIds.size === 0) return;
    const clones: CanvasElement[] = [];
    const newSelectedIds: string[] = [];

    for (const id of this.selectedIds) {
      const el = this.scene.getElement(id);
      if (el) {
        const freshId = `el_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
        const clone = JSON.parse(JSON.stringify(el)) as CanvasElement;
        clone.id = freshId;
        clone.x += 24;
        clone.y += 24;
        clone.zIndex = this.scene.getNextZIndex();
        clones.push(clone);
        newSelectedIds.push(freshId);
      }
    }

    if (clones.length > 0) {
      this.history.execute(new AddElementsCommand(clones));
      this.selectedIds.clear();
      for (const id of newSelectedIds) {
        this.selectedIds.add(id);
      }
      this.renderer.setOverlayState({ selectedElementIds: this.selectedIds });
      this.options.onSelectionChange?.(this.getSelectedIds());
      this.notifyDocChange();
    }
  }

  public toggleLockSelected(): void {
    if (this.selectedIds.size === 0) return;
    for (const id of this.selectedIds) {
      const el = this.scene.getElement(id);
      if (el) {
        this.scene.updateElement(id, { isLocked: !el.isLocked });
      }
    }
    this.notifyDocChange();
  }

  public undo(): void {
    if (this.history.canUndo()) {
      this.history.undo();
      this.notifyDocChange();
    }
  }

  public redo(): void {
    if (this.history.canRedo()) {
      this.history.redo();
      this.notifyDocChange();
    }
  }

  // --- Zoom Navigation ---

  public zoomToFit(): void {
    const all = this.scene.getAllElements();
    if (all.length === 0) {
      this.camera.reset();
      return;
    }

    const bbox = combineBounds(all.map(boundsFromElement));
    const pad = 64;
    const viewW = this.canvas.clientWidth || 800;
    const viewH = this.canvas.clientHeight || 600;

    const scaleX = (viewW - pad * 2) / Math.max(10, bbox.width);
    const scaleY = (viewH - pad * 2) / Math.max(10, bbox.height);
    const zoom = Math.max(0.2, Math.min(2.0, Math.min(scaleX, scaleY)));

    const centerX = bbox.minX + bbox.width / 2;
    const centerY = bbox.minY + bbox.height / 2;

    this.camera.setState({
      zoom,
      panX: viewW / (2 * zoom) - centerX,
      panY: viewH / (2 * zoom) - centerY,
    });
  }

  public zoomToSelection(): void {
    if (this.selectedIds.size === 0) return;
    const selected = Array.from(this.selectedIds)
      .map((id) => this.scene.getElement(id))
      .filter(Boolean) as CanvasElement[];

    if (selected.length === 0) return;

    const bbox = combineBounds(selected.map(boundsFromElement));
    const pad = 64;
    const viewW = this.canvas.clientWidth || 800;
    const viewH = this.canvas.clientHeight || 600;

    const scaleX = (viewW - pad * 2) / Math.max(10, bbox.width);
    const scaleY = (viewH - pad * 2) / Math.max(10, bbox.height);
    const zoom = Math.max(0.2, Math.min(2.0, Math.min(scaleX, scaleY)));

    const centerX = bbox.minX + bbox.width / 2;
    const centerY = bbox.minY + bbox.height / 2;

    this.camera.setState({
      zoom,
      panX: viewW / (2 * zoom) - centerX,
      panY: viewH / (2 * zoom) - centerY,
    });
  }

  // --- Clipboard Integration ---

  public copySelected(): void {
    if (this.selectedIds.size === 0) return;
    const elementsToCopy: CanvasElement[] = [];
    for (const id of this.selectedIds) {
      const el = this.scene.getElement(id);
      if (el) elementsToCopy.push(JSON.parse(JSON.stringify(el)));
    }
    this.internalClipboard = elementsToCopy;

    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(JSON.stringify(elementsToCopy, null, 2)).catch(() => {});
    }
  }

  public async pasteFromClipboard(): Promise<void> {
    let elementsToPaste = this.internalClipboard;

    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      try {
        const text = await navigator.clipboard.readText();
        const parsed = JSON.parse(text);
        if (Array.isArray(parsed) && parsed.length > 0 && parsed[0].id) {
          elementsToPaste = parsed;
        }
      } catch {
        // Fall back to internal clipboard
      }
    }

    if (!elementsToPaste || elementsToPaste.length === 0) return;

    const clones: CanvasElement[] = [];
    const newSelectedIds: string[] = [];

    for (const el of elementsToPaste) {
      const freshId = `el_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const clone = JSON.parse(JSON.stringify(el)) as CanvasElement;
      clone.id = freshId;
      clone.x += 24;
      clone.y += 24;
      clone.zIndex = this.scene.getNextZIndex();
      clones.push(clone);
      newSelectedIds.push(freshId);
    }

    this.history.execute(new AddElementsCommand(clones));
    this.selectedIds.clear();
    for (const id of newSelectedIds) {
      this.selectedIds.add(id);
    }
    this.renderer.setOverlayState({ selectedElementIds: this.selectedIds });
    this.options.onSelectionChange?.(this.getSelectedIds());
    this.notifyDocChange();
  }

  // --- Layer Ordering ---

  public bringToFront(): void {
    const ids = this.getSelectedIds();
    if (ids.length === 0) return;
    const deltas = this.scene.bringToFront(ids);
    if (deltas.length > 0) {
      this.history.record(new ZIndexCommand(deltas));
      this.notifyDocChange();
    }
  }

  public sendToBack(): void {
    const ids = this.getSelectedIds();
    if (ids.length === 0) return;
    const deltas = this.scene.sendToBack(ids);
    if (deltas.length > 0) {
      this.history.record(new ZIndexCommand(deltas));
      this.notifyDocChange();
    }
  }

  public bringForward(): void {
    const ids = this.getSelectedIds();
    if (ids.length === 0) return;
    const deltas = this.scene.bringForward(ids);
    if (deltas.length > 0) {
      this.history.record(new ZIndexCommand(deltas));
      this.notifyDocChange();
    }
  }

  public sendBackward(): void {
    const ids = this.getSelectedIds();
    if (ids.length === 0) return;
    const deltas = this.scene.sendBackward(ids);
    if (deltas.length > 0) {
      this.history.record(new ZIndexCommand(deltas));
      this.notifyDocChange();
    }
  }

  // --- Grouping ---

  public groupSelected(): void {
    const ids = this.getSelectedIds();
    if (ids.length < 2) return;
    this.scene.groupElements(ids);
    this.notifyDocChange();
  }

  public ungroupSelected(): void {
    const ids = this.getSelectedIds();
    if (ids.length === 0) return;
    this.scene.ungroupElements(ids);
    this.notifyDocChange();
  }

  // --- Styling ---

  public updateSelectedStyle(styleUpdates: Partial<ElementStyle>): void {
    const ids = this.getSelectedIds();
    if (ids.length === 0) return;

    const deltas: StyleDelta[] = [];
    for (const id of ids) {
      const el = this.scene.getElement(id);
      if (el) {
        const oldStyle = { ...el.style };
        const newStyle = { ...el.style, ...styleUpdates };
        deltas.push({ id, before: oldStyle, after: newStyle });
      }
    }

    if (deltas.length > 0) {
      const cmd = new StyleElementsCommand(deltas);
      this.history.execute(cmd);
      this.notifyDocChange();
    }
  }

  // --- Exporting ---

  private getWysiwygImageDefaults(options?: ImageExportOptions): ImageExportOptions {
    const defaults: ImageExportOptions = {
      theme: this.getTheme(),
      gridMode: this.renderer.getGridMode(),
      scale: 2,
    };
    if (options?.view === 'viewport') {
      defaults.viewportWidth = this.canvas.clientWidth || 1200;
      defaults.viewportHeight = this.canvas.clientHeight || 800;
      defaults.cameraPan = this.camera.getPan();
      defaults.cameraZoom = this.camera.getZoom();
    }
    return { ...defaults, ...options };
  }

  private getWysiwygSvgDefaults(options?: SvgExportOptions): SvgExportOptions {
    const defaults: SvgExportOptions = {
      theme: this.getTheme(),
      gridMode: this.renderer.getGridMode(),
    };
    if (options?.view === 'viewport') {
      defaults.viewportWidth = this.canvas.clientWidth || 1200;
      defaults.viewportHeight = this.canvas.clientHeight || 800;
      defaults.cameraPan = this.camera.getPan();
      defaults.cameraZoom = this.camera.getZoom();
    }
    return { ...defaults, ...options };
  }

  public exportSvg(options?: SvgExportOptions): string {
    const doc = this.scene.toDocument();
    return exportToSvg(doc, this.getWysiwygSvgDefaults(options));
  }

  public async exportPng(options?: PngExportOptions): Promise<string> {
    const doc = this.scene.toDocument();
    return exportToPngDataUrl(doc, this.getWysiwygImageDefaults(options));
  }

  public async exportJpg(options?: ImageExportOptions): Promise<string> {
    const doc = this.scene.toDocument();
    return exportToJpgDataUrl(doc, this.getWysiwygImageDefaults(options));
  }

  public async exportWebp(options?: ImageExportOptions): Promise<string> {
    const doc = this.scene.toDocument();
    return exportToWebpDataUrl(doc, this.getWysiwygImageDefaults(options));
  }

  public async exportImage(options?: ImageExportOptions): Promise<string> {
    const doc = this.scene.toDocument();
    return exportToImageDataUrl(doc, this.getWysiwygImageDefaults(options));
  }

  public async exportPdf(options?: ImageExportOptions): Promise<Uint8Array> {
    const doc = this.scene.toDocument();
    return exportToPdf(doc, this.getWysiwygImageDefaults(options));
  }

  public zoomIn(): void {
    const centerScreen = { x: this.canvas.clientWidth / 2, y: this.canvas.clientHeight / 2 };
    this.camera.zoomAt(centerScreen, 1.25);
  }

  public zoomOut(): void {
    const centerScreen = { x: this.canvas.clientWidth / 2, y: this.canvas.clientHeight / 2 };
    this.camera.zoomAt(centerScreen, 0.8);
  }

  public resetZoom(): void {
    this.camera.reset();
  }

  public destroy(): void {
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = null;
    }
    this.unbindEvents();
    this.renderer.destroy();
    if (this.canvas.parentElement) {
      this.canvas.parentElement.removeChild(this.canvas);
    }
  }

  // --- Internal Pointer & Keyboard Event Handlers ---

  private bindEvents(): void {
    this.canvas.addEventListener('pointerdown', this.onPointerDown);
    this.canvas.addEventListener('dblclick', this.onDoubleClick);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    this.canvas.addEventListener('wheel', this.onWheel, { passive: false });
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
  }

  private unbindEvents(): void {
    this.canvas.removeEventListener('pointerdown', this.onPointerDown);
    this.canvas.removeEventListener('dblclick', this.onDoubleClick);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    this.canvas.removeEventListener('wheel', this.onWheel);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
  }

  private setupResizeObserver(): void {
    const updateSize = () => {
      const rect = this.container.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        this.renderer.resize(rect.width, rect.height);
      }
    };
    updateSize();
    this.resizeObserver = new ResizeObserver(updateSize);
    this.resizeObserver.observe(this.container);
  }

  private getCanvasPoint(e: PointerEvent | MouseEvent): Point2D {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  }

  private getSelectionScreenBounds(): Bounds2D | null {
    if (this.selectedIds.size === 0) return null;
    const selectedElements: CanvasElement[] = [];
    for (const id of this.selectedIds) {
      const el = this.scene.getElement(id);
      if (el) selectedElements.push(el);
    }
    if (selectedElements.length === 0) return null;

    const worldBounds = combineBounds(selectedElements.map(boundsFromElement));
    const topLeft = this.camera.worldToScreen({ x: worldBounds.minX, y: worldBounds.minY });
    const bottomRight = this.camera.worldToScreen({ x: worldBounds.maxX, y: worldBounds.maxY });
    return createBounds(topLeft.x - 4, topLeft.y - 4, bottomRight.x + 4, bottomRight.y + 4);
  }

  private onDoubleClick = (e: MouseEvent): void => {
    const screenP = this.getCanvasPoint(e);
    const worldP = this.camera.screenToWorld(screenP);
    const hit = this.scene.hitTest(worldP);
    if (!hit) return;

    if (hit.type === 'rectangle' || hit.type === 'ellipse') {
      const containerEl = hit as RectangleElement | EllipseElement;
      if (this.options.onContainerLabelEditRequest) {
        this.options.onContainerLabelEditRequest({
          element: containerEl,
          screenX: screenP.x - 80,
          screenY: screenP.y - 18,
          finish: (newLabel: string) => {
            this.scene.updateElement(containerEl.id, { label: newLabel } as any);
            this.notifyDocChange();
          },
        });
      }
    } else if (hit.type === 'text') {
      const textEl = hit as TextElement;
      if (this.options.onTextEditRequest) {
        this.options.onTextEditRequest({
          element: textEl,
          screenX: screenP.x,
          screenY: screenP.y,
          finish: (updatedText: string) => {
            this.scene.updateElement(textEl.id, { text: updatedText });
            this.notifyDocChange();
          },
        });
      }
    }
  };

  private onPointerDown = (e: PointerEvent): void => {
    if (e.button !== 0 && e.button !== 1) return;

    this.isPointerDown = true;
    const screenP = this.getCanvasPoint(e);
    const worldP = this.camera.screenToWorld(screenP);
    this.dragStartScreen = screenP;
    this.dragStartWorld = worldP;

    // Laser pointer tool
    if (this.activeTool === 'laser') {
      this.laserTrail = [{ x: worldP.x, y: worldP.y, time: Date.now() }];
      this.renderer.setOverlayState({ laserTrail: this.laserTrail });
      return;
    }

    // Pan via Middle Click or Spacebar
    if (e.button === 1 || this.isSpacePanning || this.activeTool === 'pan') {
      this.canvas.style.cursor = 'grabbing';
      return;
    }

    // Eraser tool
    if (this.activeTool === 'eraser') {
      const hit = this.scene.hitTest(worldP);
      if (hit && !hit.isLocked) {
        this.history.execute(new DeleteElementsCommand([hit]));
        this.selectedIds.delete(hit.id);
        this.renderer.setOverlayState({ selectedElementIds: this.selectedIds });
        this.notifyDocChange();
      }
      return;
    }

    // Select mode
    if (this.activeTool === 'select') {
      const selScreenBounds = this.getSelectionScreenBounds();
      if (selScreenBounds) {
        const handle = getHandleAtPoint(screenP, selScreenBounds, 8);
        if (handle === 'rotate') {
          // Enter Rotation Mode
          this.activeHandle = 'rotate';
          this.isRotating = true;
          const selected = Array.from(this.selectedIds)
            .map((id) => this.scene.getElement(id))
            .filter(Boolean) as CanvasElement[];
          const worldB = combineBounds(selected.map(boundsFromElement));
          this.rotationCenter = { x: worldB.minX + worldB.width / 2, y: worldB.minY + worldB.height / 2 };

          this.initialRotationMap.clear();
          this.dragElementOrigins.clear();
          for (const el of selected) {
            this.initialRotationMap.set(el.id, el.rotation);
            this.dragElementOrigins.set(el.id, { x: el.x, y: el.y, width: el.width, height: el.height, rotation: el.rotation });
          }
          return;
        } else if (handle) {
          // Enter 8-Way Resize Mode
          this.activeHandle = handle;
          this.isResizing = true;
          this.dragElementOrigins.clear();
          for (const id of this.selectedIds) {
            const el = this.scene.getElement(id);
            if (el && !el.isLocked) {
              this.dragElementOrigins.set(id, { x: el.x, y: el.y, width: el.width, height: el.height, rotation: el.rotation });
            }
          }
          return;
        }
      }

      // Check hit element
      const hit = this.scene.hitTest(worldP);
      if (hit) {
        if (hit.wikilink && e.altKey) {
          this.options.onWikilinkClick?.(hit.wikilink);
          return;
        }

        // Alt-Drag Duplicate feature: duplicate instantly on drag start
        if (e.altKey && !hit.isLocked) {
          if (!this.selectedIds.has(hit.id)) {
            this.selectedIds.clear();
            this.selectedIds.add(hit.id);
          }
          this.duplicateSelected();
        } else if (!this.selectedIds.has(hit.id)) {
          if (!e.shiftKey) this.selectedIds.clear();
          this.selectedIds.add(hit.id);
        }

        this.dragElementOrigins.clear();
        for (const id of this.selectedIds) {
          const el = this.scene.getElement(id);
          if (el && !el.isLocked) {
            this.dragElementOrigins.set(id, { x: el.x, y: el.y, width: el.width, height: el.height, rotation: el.rotation });
          }
        }
      } else {
        // Start Marquee Selection
        if (!e.shiftKey) {
          this.selectedIds.clear();
        }
        this.isMarqueeSelecting = true;
        this.marqueeBox = createBounds(worldP.x, worldP.y, worldP.x, worldP.y);
        this.renderer.setOverlayState({ marqueeBox: this.marqueeBox });
      }

      this.renderer.setOverlayState({ selectedElementIds: this.selectedIds });
      this.options.onSelectionChange?.(this.getSelectedIds());
      return;
    }

    // Creating shapes & lines
    if (['rectangle', 'ellipse', 'line', 'arrow', 'pen'].includes(this.activeTool)) {
      const id = `el_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const baseStyle: ElementStyle = {
        strokeColor: this.options.theme === 'dark' ? '#F7F5F0' : '#171717',
        fillColor: this.options.theme === 'dark' ? '#252522' : '#F5ECCC',
        strokeWidth: 2,
        strokeStyle: 'solid',
        fillStyle: 'solid',
        opacity: 1.0,
      };

      if (this.activeTool === 'rectangle') {
        this.inProgressElement = {
          id,
          type: 'rectangle',
          x: worldP.x,
          y: worldP.y,
          width: 1,
          height: 1,
          rotation: 0,
          zIndex: this.scene.getNextZIndex(),
          isLocked: false,
          groupIds: [],
          style: { ...baseStyle, roundness: 12 },
        } as RectangleElement;
      } else if (this.activeTool === 'ellipse') {
        this.inProgressElement = {
          id,
          type: 'ellipse',
          x: worldP.x,
          y: worldP.y,
          width: 1,
          height: 1,
          rotation: 0,
          zIndex: this.scene.getNextZIndex(),
          isLocked: false,
          groupIds: [],
          style: baseStyle,
        } as EllipseElement;
      } else if (this.activeTool === 'line') {
        this.inProgressElement = {
          id,
          type: 'line',
          x: worldP.x,
          y: worldP.y,
          width: 1,
          height: 1,
          rotation: 0,
          zIndex: this.scene.getNextZIndex(),
          isLocked: false,
          groupIds: [],
          style: { ...baseStyle, fillColor: 'none' },
          points: [
            { x: 0, y: 0 },
            { x: 1, y: 1 },
          ],
        } as LineElement;
      } else if (this.activeTool === 'arrow') {
        this.inProgressElement = {
          id,
          type: 'arrow',
          x: worldP.x,
          y: worldP.y,
          width: 1,
          height: 1,
          rotation: 0,
          zIndex: this.scene.getNextZIndex(),
          isLocked: false,
          groupIds: [],
          style: { ...baseStyle, fillColor: 'none' },
          points: [
            { x: 0, y: 0 },
            { x: 1, y: 1 },
          ],
          endArrowhead: 'triangle',
        } as ArrowElement;
      } else if (this.activeTool === 'pen') {
        this.inProgressElement = {
          id,
          type: 'pen',
          x: worldP.x,
          y: worldP.y,
          width: 1,
          height: 1,
          rotation: 0,
          zIndex: this.scene.getNextZIndex(),
          isLocked: false,
          groupIds: [],
          style: { ...baseStyle, fillColor: 'none' },
          points: [{ x: 0, y: 0 }],
        } as PenElement;
      }

      this.renderer.setOverlayState({ inProgressElement: this.inProgressElement });
      return;
    }

    // Text tool
    if (this.activeTool === 'text') {
      const id = `el_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const newTextEl: TextElement = {
        id,
        type: 'text',
        x: worldP.x,
        y: worldP.y,
        width: 160,
        height: 36,
        rotation: 0,
        zIndex: this.scene.getNextZIndex(),
        isLocked: false,
        groupIds: [],
        style: {
          strokeColor: this.options.theme === 'dark' ? '#F7F5F0' : '#171717',
          fillColor: 'none',
          strokeWidth: 0,
          strokeStyle: 'solid',
          opacity: 1.0,
        },
        text: 'Type text here...',
        fontSize: 18,
        fontFamily: 'Manrope, system-ui, sans-serif',
        textAlign: 'left',
        lineHeight: 1.4,
      };

      this.history.execute(new AddElementsCommand([newTextEl]));
      this.selectElement(id);
      this.notifyDocChange();
      this.setTool('select');

      if (this.options.onTextEditRequest) {
        this.options.onTextEditRequest({
          element: newTextEl,
          screenX: screenP.x,
          screenY: screenP.y,
          finish: (updatedText: string) => {
            if (updatedText !== newTextEl.text) {
              const cmd = new TransformElementsCommand([
                {
                  id,
                  before: { ...newTextEl } as any,
                  after: { ...newTextEl, text: updatedText } as any,
                },
              ]);
              this.history.execute(cmd);
              this.notifyDocChange();
            }
          },
        });
      }
    }
  };

  private onPointerMove = (e: PointerEvent): void => {
    const screenP = this.getCanvasPoint(e);
    const worldP = this.camera.screenToWorld(screenP);

    if (this.isPointerDown) {
      const dxScreen = screenP.x - this.dragStartScreen.x;
      const dyScreen = screenP.y - this.dragStartScreen.y;

      // Laser pointer
      if (this.activeTool === 'laser') {
        this.laserTrail.push({ x: worldP.x, y: worldP.y, time: Date.now() });
        this.renderer.setOverlayState({ laserTrail: this.laserTrail });
        return;
      }

      // Panning active
      if (this.isSpacePanning || this.activeTool === 'pan' || e.buttons === 4) {
        this.camera.panByScreenDelta(dxScreen, dyScreen);
        this.dragStartScreen = screenP;
        return;
      }

      // Eraser drag
      if (this.activeTool === 'eraser') {
        const hit = this.scene.hitTest(worldP);
        if (hit && !hit.isLocked) {
          this.history.execute(new DeleteElementsCommand([hit]));
          this.selectedIds.delete(hit.id);
          this.renderer.setOverlayState({ selectedElementIds: this.selectedIds });
          this.notifyDocChange();
        }
        return;
      }

      // Interactive Rotation Handle Dragging
      if (this.isRotating && this.activeHandle === 'rotate') {
        const angle = Math.atan2(worldP.y - this.rotationCenter.y, worldP.x - this.rotationCenter.x) + Math.PI / 2;
        let deg = ((angle * 180) / Math.PI) % 360;
        if (deg < 0) deg += 360;

        // Shift or magnetic detents at 0, 45, 90, 180, 270
        let finalAngle = angle;
        const detents = [0, 45, 90, 135, 180, 225, 270, 315, 360];
        for (const d of detents) {
          if (Math.abs(deg - d) < 4 || (e.shiftKey && Math.abs(deg - d) < 10)) {
            deg = d === 360 ? 0 : d;
            finalAngle = (deg * Math.PI) / 180;
            break;
          }
        }

        this.renderer.setOverlayState({ rotationAngleDeg: deg });

        for (const [id] of this.dragElementOrigins) {
          this.scene.updateElement(id, { rotation: finalAngle });
        }
        return;
      }

      // Marquee selection active
      if (this.isMarqueeSelecting) {
        const minX = Math.min(this.dragStartWorld.x, worldP.x);
        const minY = Math.min(this.dragStartWorld.y, worldP.y);
        const maxX = Math.max(this.dragStartWorld.x, worldP.x);
        const maxY = Math.max(this.dragStartWorld.y, worldP.y);

        this.marqueeBox = createBounds(minX, minY, maxX, maxY);
        this.renderer.setOverlayState({ marqueeBox: this.marqueeBox });

        const intersecting = this.scene.getElementsIntersectingBounds(this.marqueeBox);
        this.selectedIds.clear();
        for (const el of intersecting) {
          if (!el.isLocked) {
            this.selectedIds.add(el.id);
          }
        }
        this.renderer.setOverlayState({ selectedElementIds: this.selectedIds });
        this.options.onSelectionChange?.(this.getSelectedIds());
        return;
      }

      // Resizing elements via 8 handles
      if (this.isResizing && this.activeHandle && this.dragElementOrigins.size > 0) {
        const dxWorld = worldP.x - this.dragStartWorld.x;
        const dyWorld = worldP.y - this.dragStartWorld.y;

        for (const [id, origin] of this.dragElementOrigins) {
          let newX = origin.x;
          let newY = origin.y;
          let newW = origin.width;
          let newH = origin.height;

          if (this.activeHandle.includes('e')) newW = Math.max(10, origin.width + dxWorld);
          if (this.activeHandle.includes('s')) newH = Math.max(10, origin.height + dyWorld);
          if (this.activeHandle.includes('w')) {
            const potentialW = origin.width - dxWorld;
            if (potentialW > 10) {
              newW = potentialW;
              newX = origin.x + dxWorld;
            }
          }
          if (this.activeHandle.includes('n')) {
            const potentialH = origin.height - dyWorld;
            if (potentialH > 10) {
              newH = potentialH;
              newY = origin.y + dyWorld;
            }
          }

          if (e.shiftKey) {
            const maxDim = Math.max(newW, newH);
            newW = maxDim;
            newH = maxDim;
          }

          this.scene.updateElement(id, { x: newX, y: newY, width: newW, height: newH });
        }
        return;
      }

      // Dragging selected elements in Select mode
      if (this.activeTool === 'select' && this.dragElementOrigins.size > 0) {
        let dxWorld = worldP.x - this.dragStartWorld.x;
        let dyWorld = worldP.y - this.dragStartWorld.y;

        // Snapping calculations against other unlocked elements
        const otherBounds: Bounds2D[] = [];
        for (const el of this.scene.getAllElements()) {
          if (!this.selectedIds.has(el.id)) {
            otherBounds.push(boundsFromElement(el));
          }
        }

        const selectedElements = Array.from(this.selectedIds)
          .map((id) => this.scene.getElement(id))
          .filter(Boolean) as CanvasElement[];

        if (selectedElements.length > 0 && otherBounds.length > 0) {
          const currentBounds = combineBounds(selectedElements.map(boundsFromElement));
          const testBounds = createBounds(
            currentBounds.minX + dxWorld,
            currentBounds.minY + dyWorld,
            currentBounds.maxX + dxWorld,
            currentBounds.maxY + dyWorld
          );

          const snap = calculateSnapping(testBounds, otherBounds, 8);
          dxWorld += snap.delta.x;
          dyWorld += snap.delta.y;
          this.renderer.setOverlayState({ snapGuides: snap.guides });
        } else {
          this.renderer.setOverlayState({ snapGuides: [] });
        }

        for (const [id, origin] of this.dragElementOrigins) {
          this.scene.updateElement(id, {
            x: Math.round(origin.x + dxWorld),
            y: Math.round(origin.y + dyWorld),
          });
        }

        this.scene.updateArrowBindings(Array.from(this.selectedIds));
        return;
      }

      // Sizing in-progress shapes
      if (this.inProgressElement) {
        let dx = worldP.x - this.dragStartWorld.x;
        let dy = worldP.y - this.dragStartWorld.y;

        if (e.shiftKey) {
          if (this.inProgressElement.type === 'rectangle' || this.inProgressElement.type === 'ellipse') {
            const side = Math.max(Math.abs(dx), Math.abs(dy));
            dx = dx >= 0 ? side : -side;
            dy = dy >= 0 ? side : -side;
          }
        }

        const minX = Math.min(this.dragStartWorld.x, this.dragStartWorld.x + dx);
        const minY = Math.min(this.dragStartWorld.y, this.dragStartWorld.y + dy);
        const width = Math.max(2, Math.abs(dx));
        const height = Math.max(2, Math.abs(dy));

        if (this.inProgressElement.type === 'rectangle' || this.inProgressElement.type === 'ellipse') {
          this.inProgressElement.x = minX;
          this.inProgressElement.y = minY;
          this.inProgressElement.width = width;
          this.inProgressElement.height = height;
        } else if (this.inProgressElement.type === 'line' || this.inProgressElement.type === 'arrow') {
          this.inProgressElement.x = this.dragStartWorld.x;
          this.inProgressElement.y = this.dragStartWorld.y;
          this.inProgressElement.width = Math.abs(dx);
          this.inProgressElement.height = Math.abs(dy);
          this.inProgressElement.points = [
            { x: 0, y: 0 },
            { x: dx, y: dy },
          ];
        } else if (this.inProgressElement.type === 'pen') {
          const pen = this.inProgressElement as PenElement;
          pen.points.push({
            x: worldP.x - this.dragStartWorld.x,
            y: worldP.y - this.dragStartWorld.y,
          });
        }

        this.renderer.setOverlayState({ inProgressElement: this.inProgressElement });
      }
    } else {
      // Hover hit testing and cursor updates
      if (this.activeTool === 'select') {
        const selScreenBounds = this.getSelectionScreenBounds();
        if (selScreenBounds) {
          const handle = getHandleAtPoint(screenP, selScreenBounds, 8);
          if (handle) {
            this.canvas.style.cursor = getHandleCursor(handle);
            return;
          }
        }

        const hit = this.scene.hitTest(worldP);
        const newHoverId = hit ? hit.id : null;
        if (newHoverId !== this.hoveredId) {
          this.hoveredId = newHoverId;
          this.renderer.setOverlayState({ hoveredElementId: this.hoveredId });
          this.canvas.style.cursor = this.hoveredId ? 'move' : 'default';
        }
      }
    }
  };

  private onPointerUp = (): void => {
    if (!this.isPointerDown) return;
    this.isPointerDown = false;
    this.renderer.setOverlayState({ snapGuides: [], rotationAngleDeg: null });

    // Commit Rotation to History
    if (this.isRotating) {
      const deltas: TransformDelta[] = [];
      for (const [id, origin] of this.dragElementOrigins) {
        const el = this.scene.getElement(id);
        if (el && el.rotation !== origin.rotation) {
          deltas.push({
            id,
            before: { x: origin.x, y: origin.y, width: origin.width, height: origin.height, rotation: origin.rotation },
            after: { x: el.x, y: el.y, width: el.width, height: el.height, rotation: el.rotation },
          });
        }
      }
      if (deltas.length > 0) {
        this.history.record(new TransformElementsCommand(deltas));
        this.notifyDocChange();
      }
      this.isRotating = false;
      this.activeHandle = null;
    }

    // Commit Drag Move to History
    if (this.activeTool === 'select' && this.dragElementOrigins.size > 0 && !this.isResizing && !this.isRotating) {
      const deltas: TransformDelta[] = [];
      for (const [id, origin] of this.dragElementOrigins) {
        const el = this.scene.getElement(id);
        if (el && (el.x !== origin.x || el.y !== origin.y)) {
          deltas.push({
            id,
            before: { x: origin.x, y: origin.y, width: origin.width, height: origin.height, rotation: el.rotation },
            after: { x: el.x, y: el.y, width: el.width, height: el.height, rotation: el.rotation },
          });
        }
      }
      if (deltas.length > 0) {
        this.history.record(new TransformElementsCommand(deltas));
        this.notifyDocChange();
      }
    }

    // Commit Resize to History
    if (this.isResizing && this.dragElementOrigins.size > 0) {
      const deltas: TransformDelta[] = [];
      for (const [id, origin] of this.dragElementOrigins) {
        const el = this.scene.getElement(id);
        if (el && (el.width !== origin.width || el.height !== origin.height || el.x !== origin.x || el.y !== origin.y)) {
          deltas.push({
            id,
            before: { x: origin.x, y: origin.y, width: origin.width, height: origin.height, rotation: origin.rotation },
            after: { x: el.x, y: el.y, width: el.width, height: el.height, rotation: el.rotation },
          });
        }
      }
      if (deltas.length > 0) {
        this.history.record(new TransformElementsCommand(deltas));
        this.notifyDocChange();
      }
      this.isResizing = false;
      this.activeHandle = null;
    }

    // End Marquee selection
    if (this.isMarqueeSelecting) {
      this.isMarqueeSelecting = false;
      this.marqueeBox = null;
      this.renderer.setOverlayState({ marqueeBox: null });
    }

    this.dragElementOrigins.clear();

    // Commit in-progress drawn shape to scene and history
    if (this.inProgressElement) {
      const validSize =
        this.inProgressElement.type === 'pen'
          ? (this.inProgressElement as PenElement).points.length > 1
          : this.inProgressElement.width > 5 || this.inProgressElement.height > 5;

      if (validSize) {
        this.history.execute(new AddElementsCommand([this.inProgressElement]));
        this.selectElement(this.inProgressElement.id);
        this.notifyDocChange();
      }
      this.inProgressElement = null;
      this.renderer.setOverlayState({ inProgressElement: null });
      this.setTool('select');
    }

    this.updateCursor();
  };

  private onWheel = (e: WheelEvent): void => {
    e.preventDefault();
    const screenP = {
      x: e.clientX - this.canvas.getBoundingClientRect().left,
      y: e.clientY - this.canvas.getBoundingClientRect().top,
    };

    if (e.ctrlKey || e.metaKey) {
      const factor = e.deltaY < 0 ? 1.08 : 0.92;
      this.camera.zoomAt(screenP, factor);
    } else {
      this.camera.panByScreenDelta(-e.deltaX, -e.deltaY);
    }
  };

  private onKeyDown = (e: KeyboardEvent): void => {
    const isMod = e.ctrlKey || e.metaKey;

    // Undo: Mod+Z
    if (isMod && e.key.toLowerCase() === 'z' && !e.shiftKey) {
      e.preventDefault();
      this.undo();
      return;
    }

    // Redo: Mod+Shift+Z or Mod+Y
    if ((isMod && e.key.toLowerCase() === 'z' && e.shiftKey) || (isMod && e.key.toLowerCase() === 'y')) {
      e.preventDefault();
      this.redo();
      return;
    }

    // Duplicate: Mod+D
    if (isMod && e.key.toLowerCase() === 'd') {
      e.preventDefault();
      this.duplicateSelected();
      return;
    }

    // Copy: Mod+C
    if (isMod && e.key.toLowerCase() === 'c') {
      const activeEl = document.activeElement;
      if (activeEl?.tagName !== 'INPUT' && activeEl?.tagName !== 'TEXTAREA') {
        e.preventDefault();
        this.copySelected();
        return;
      }
    }

    // Paste: Mod+V
    if (isMod && e.key.toLowerCase() === 'v') {
      const activeEl = document.activeElement;
      if (activeEl?.tagName !== 'INPUT' && activeEl?.tagName !== 'TEXTAREA') {
        e.preventDefault();
        this.pasteFromClipboard();
        return;
      }
    }

    // Lock/Unlock: Mod+Shift+L
    if (isMod && e.shiftKey && e.key.toLowerCase() === 'l') {
      e.preventDefault();
      this.toggleLockSelected();
      return;
    }

    // Zoom to Fit: Shift+1
    if (e.shiftKey && e.key === '!') {
      e.preventDefault();
      this.zoomToFit();
      return;
    }

    // Zoom to Selection: Shift+2
    if (e.shiftKey && e.key === '@') {
      e.preventDefault();
      this.zoomToSelection();
      return;
    }

    // Select All: Mod+A
    if (isMod && e.key.toLowerCase() === 'a') {
      const activeEl = document.activeElement;
      if (activeEl?.tagName !== 'INPUT' && activeEl?.tagName !== 'TEXTAREA') {
        e.preventDefault();
        this.selectAll();
        return;
      }
    }

    // Delete / Backspace
    if (e.key === 'Delete' || e.key === 'Backspace') {
      const activeEl = document.activeElement;
      if (activeEl?.tagName !== 'INPUT' && activeEl?.tagName !== 'TEXTAREA') {
        e.preventDefault();
        this.deleteSelected();
        return;
      }
    }

    // Spacebar Panning toggle
    if (e.code === 'Space' && !this.isSpacePanning) {
      const activeEl = document.activeElement;
      if (activeEl?.tagName !== 'INPUT' && activeEl?.tagName !== 'TEXTAREA') {
        e.preventDefault();
        this.isSpacePanning = true;
        this.canvas.style.cursor = 'grab';
      }
    }

    // Quick tool hotkeys
    if (!isMod && document.activeElement?.tagName !== 'INPUT' && document.activeElement?.tagName !== 'TEXTAREA') {
      if (e.key === 'v' || e.key === 'V') this.setTool('select');
      if (e.key === 'h' || e.key === 'H') this.setTool('pan');
      if (e.key === 'r' || e.key === 'R') this.setTool('rectangle');
      if (e.key === 'o' || e.key === 'O') this.setTool('ellipse');
      if (e.key === 'l' || e.key === 'L') this.setTool('line');
      if (e.key === 'a' || e.key === 'A') this.setTool('arrow');
      if (e.key === 'p' || e.key === 'P') this.setTool('pen');
      if (e.key === 'k' || e.key === 'K') this.setTool('laser');
      if (e.key === 'e' || e.key === 'E') this.setTool('eraser');
      if (e.key === 't' || e.key === 'T') this.setTool('text');
    }
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    if (e.code === 'Space') {
      this.isSpacePanning = false;
      this.updateCursor();
    }
  };

  private updateCursor(): void {
    if (this.activeTool === 'pan' || this.isSpacePanning) {
      this.canvas.style.cursor = 'grab';
    } else if (this.activeTool === 'select') {
      this.canvas.style.cursor = this.hoveredId ? 'move' : 'default';
    } else if (this.activeTool === 'laser') {
      this.canvas.style.cursor = 'crosshair';
    } else if (this.activeTool === 'eraser') {
      this.canvas.style.cursor = 'crosshair';
    } else if (this.activeTool === 'text') {
      this.canvas.style.cursor = 'text';
    } else {
      this.canvas.style.cursor = 'crosshair';
    }
  }

  private notifyDocChange(): void {
    const doc = this.scene.toDocument();
    this.options.onDocumentChange?.(doc);
  }
}
