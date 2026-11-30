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
import { boundsFromElement, combineBounds, createBounds, expandBounds, pointInBounds } from '../geometry/bounds.js';
import { hitTestElement } from '../geometry/hit-test.js';
import { getHandleAtPoint, getHandleCursor, TransformHandle } from '../geometry/handles.js';
import {
  computeCurveFromControlPoint,
  getLineOrArrowCurveApexWorld,
  LinearElement,
  localPointToWorld,
  worldPointToLocal,
} from '../geometry/arrow-path.js';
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
  onToolChange?: (tool: CanvasToolType) => void;
  onHistoryChange?: (state: { canUndo: boolean; canRedo: boolean }) => void;
  onWikilinkClick?: (targetNote: string) => void;
  onTextEditRequest?: (req: {
    element: TextElement;
    screenX: number;
    screenY: number;
    finish: (newText: string) => void;
  }) => void;
  onContainerLabelEditRequest?: (req: {
    element: RectangleElement | EllipseElement | LineElement | ArrowElement;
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
  private textArrowMode: boolean = false;
  private pendingTextAction: (() => void) | null = null;
  private selectedIds: Set<string> = new Set();
  private hoveredId: string | null = null;
  private activeHandle: TransformHandle | null = null;
  private activeLinearHandle: 'line-start' | 'line-curve' | 'line-end' | null = null;
  private linearDragOrigin: {
    id: string;
    x: number;
    y: number;
    width: number;
    height: number;
    rotation: number;
    points: Point2D[];
    curve?: number;
    curved?: boolean;
  } | null = null;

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
    if (tool !== 'text') {
      this.textArrowMode = false;
    }
    this.activeHandle = null;
    this.isResizing = false;
    this.isRotating = false;
    this.isMarqueeSelecting = false;
    this.inProgressElement = null;
    this.marqueeBox = null;
    this.renderer.setOverlayState({ inProgressElement: null, marqueeBox: null, snapGuides: [], rotationAngleDeg: null });
    this.updateCursor();
    this.options.onToolChange?.(tool);
  }

  public setTextArrowMode(enabled: boolean): void {
    this.textArrowMode = enabled;
    if (enabled && this.activeTool !== 'text') {
      this.setTool('text');
    }
  }

  public isTextArrowMode(): boolean {
    return this.textArrowMode;
  }

  public startWriteOnArrow(): boolean {
    const selectedLinear = this.getSelectedElements().find(
      (el): el is LinearElement => (el.type === 'arrow' || el.type === 'line') && !el.isLocked
    );
    if (selectedLinear) {
      const apexScreen = this.camera.worldToScreen(getLineOrArrowCurveApexWorld(selectedLinear));
      this.setTool('select');
      this.openLabelEditorForElement(selectedLinear, apexScreen);
      return true;
    }

    this.textArrowMode = true;
    this.setTool('text');
    return false;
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

  public setDocument(doc: CanvasDocument): void {
    this.scene.loadDocument(doc);
    let selectionChanged = false;
    for (const id of Array.from(this.selectedIds)) {
      if (!this.scene.getElement(id)) {
        this.selectedIds.delete(id);
        selectionChanged = true;
      }
    }
    if (selectionChanged) {
      this.renderer.setOverlayState({ selectedElementIds: this.selectedIds });
      this.options.onSelectionChange?.(this.getSelectedIds());
    }
    this.renderer.renderNow();
  }

  // --- Zoom Navigation ---

  public zoomToFit(maxZoom: number = 2.0): void {
    const all = this.scene.getAllElements();
    if (all.length === 0) {
      this.camera.reset();
      return;
    }

    const bbox = combineBounds(all.map(boundsFromElement));
    const pad = 48;
    const viewW = this.canvas.clientWidth || 800;
    const viewH = this.canvas.clientHeight || 600;

    const scaleX = (viewW - pad * 2) / Math.max(10, bbox.width);
    const scaleY = (viewH - pad * 2) / Math.max(10, bbox.height);
    const zoom = Math.max(0.2, Math.min(maxZoom, Math.min(scaleX, scaleY)));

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

  public getSelectedElements(): CanvasElement[] {
    return this.getSelectedIds()
      .map((id) => this.scene.getElement(id))
      .filter(Boolean) as CanvasElement[];
  }

  public setSelectedArrowCurve(curve: number): void {
    const deltas: TransformDelta[] = [];
    for (const el of this.getSelectedElements()) {
      if ((el.type === 'arrow' || el.type === 'line') && !el.isLocked) {
        const before = {
          x: el.x,
          y: el.y,
          width: el.width,
          height: el.height,
          rotation: el.rotation,
          curve: el.curve,
          curved: el.curved,
        };
        const after = {
          ...before,
          curve,
          curved: Math.abs(curve) > 1e-3,
        };
        deltas.push({ id: el.id, before, after });
      }
    }

    if (deltas.length > 0) {
      this.history.execute(new TransformElementsCommand(deltas));
      this.notifyDocChange();
    }
  }

  public setSelectedArrowCurved(curved: boolean): void {
    const deltas: TransformDelta[] = [];
    for (const el of this.getSelectedElements()) {
      if ((el.type === 'arrow' || el.type === 'line') && !el.isLocked) {
        const before = {
          x: el.x,
          y: el.y,
          width: el.width,
          height: el.height,
          rotation: el.rotation,
          curve: el.curve,
          curved: el.curved,
        };
        let nextCurve = el.curve ?? 0;
        if (curved && el.points.length === 2 && Math.abs(nextCurve) <= 1e-3) {
          const dx = el.points[1].x - el.points[0].x;
          const dy = el.points[1].y - el.points[0].y;
          const dist = Math.hypot(dx, dy);
          nextCurve = -Math.round(Math.max(24, Math.min(72, dist * 0.2)));
        } else if (!curved) {
          nextCurve = 0;
        }
        const after = {
          ...before,
          curve: nextCurve,
          curved,
        };
        deltas.push({ id: el.id, before, after });
      }
    }

    if (deltas.length > 0) {
      this.history.execute(new TransformElementsCommand(deltas));
      this.notifyDocChange();
    }
  }

  public editSelectedLabel(): void {
    const selected = this.getSelectedElements();
    if (selected.length !== 1) return;
    const el = selected[0];
    if (el.type === 'rectangle' || el.type === 'ellipse') {
      const center = this.camera.worldToScreen({ x: el.x + el.width / 2, y: el.y + el.height / 2 });
      this.openLabelEditorForElement(el, center);
    } else if (el.type === 'arrow' || el.type === 'line') {
      const apexScreen = this.camera.worldToScreen(getLineOrArrowCurveApexWorld(el));
      this.openLabelEditorForElement(el, apexScreen);
    } else if (el.type === 'text') {
      const topLeftScreen = this.camera.worldToScreen({ x: el.x, y: el.y });
      this.options.onTextEditRequest?.({
        element: el,
        screenX: topLeftScreen.x,
        screenY: topLeftScreen.y,
        finish: (updatedText: string) => {
          this.scene.updateElement(el.id, { text: updatedText });
          this.notifyDocChange();
        },
      });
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

  private getLinearHandleAtPoint(
    screenP: Point2D,
    tolerance: number = 10
  ): { element: LinearElement; handle: 'line-start' | 'line-curve' | 'line-end' } | null {
    if (this.selectedIds.size !== 1) return null;
    const [onlyId] = Array.from(this.selectedIds);
    const el = this.scene.getElement(onlyId);
    if (!el || el.isLocked || (el.type !== 'arrow' && el.type !== 'line') || el.points.length < 2) {
      return null;
    }

    const pCurve = this.camera.worldToScreen(getLineOrArrowCurveApexWorld(el));
    if (Math.hypot(screenP.x - pCurve.x, screenP.y - pCurve.y) <= tolerance + 2) {
      return { element: el, handle: 'line-curve' };
    }

    const pStart = this.camera.worldToScreen(localPointToWorld(el, el.points[0]));
    if (Math.hypot(screenP.x - pStart.x, screenP.y - pStart.y) <= tolerance) {
      return { element: el, handle: 'line-start' };
    }

    const pEnd = this.camera.worldToScreen(localPointToWorld(el, el.points[el.points.length - 1]));
    if (Math.hypot(screenP.x - pEnd.x, screenP.y - pEnd.y) <= tolerance) {
      return { element: el, handle: 'line-end' };
    }

    return null;
  }

  private openLabelEditorForElement(
    targetEl: RectangleElement | EllipseElement | LineElement | ArrowElement,
    anchorScreen: Point2D
  ): void {
    if (!this.options.onContainerLabelEditRequest) return;
    const previousLabel = targetEl.label || '';
    this.options.onContainerLabelEditRequest({
      element: targetEl,
      screenX: anchorScreen.x - 90,
      screenY: anchorScreen.y - 24,
      finish: (newLabel: string) => {
        if (newLabel !== previousLabel) {
          this.history.execute(
            new TransformElementsCommand([
              {
                id: targetEl.id,
                before: {
                  x: targetEl.x,
                  y: targetEl.y,
                  width: targetEl.width,
                  height: targetEl.height,
                  rotation: targetEl.rotation,
                  label: previousLabel,
                },
                after: {
                  x: targetEl.x,
                  y: targetEl.y,
                  width: targetEl.width,
                  height: targetEl.height,
                  rotation: targetEl.rotation,
                  label: newLabel,
                },
              },
            ])
          );
          this.notifyDocChange();
        }
      },
    });
  }

  private onDoubleClick = (e: MouseEvent): void => {
    const screenP = this.getCanvasPoint(e);
    const worldP = this.camera.screenToWorld(screenP);
    const hit = this.scene.hitTest(worldP);
    if (!hit) return;

    if (hit.type === 'rectangle' || hit.type === 'ellipse') {
      this.openLabelEditorForElement(hit, screenP);
    } else if (hit.type === 'arrow' || hit.type === 'line') {
      const apexScreen = this.camera.worldToScreen(getLineOrArrowCurveApexWorld(hit));
      this.openLabelEditorForElement(hit, apexScreen);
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
      const linearHit = this.getLinearHandleAtPoint(screenP, 10);
      if (linearHit) {
        const { element: linEl, handle } = linearHit;
        this.activeLinearHandle = handle;
        this.linearDragOrigin = {
          id: linEl.id,
          x: linEl.x,
          y: linEl.y,
          width: linEl.width,
          height: linEl.height,
          rotation: linEl.rotation,
          points: linEl.points.map((p) => ({ x: p.x, y: p.y })),
          curve: linEl.curve,
          curved: linEl.curved,
        };
        return;
      }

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
          const singleSelected =
            this.selectedIds.size === 1
              ? this.scene.getElement(Array.from(this.selectedIds)[0])
              : null;
          const isLinearOnly =
            singleSelected &&
            (singleSelected.type === 'arrow' || singleSelected.type === 'line');

          if (!isLinearOnly) {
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

    // Text tool: defer opening the HTML textarea until pointerup finishes so canvas click doesn't steal focus
    if (this.activeTool === 'text') {
      const linearHit = this.findLinearAtWorldPoint(worldP, 12);
      if (linearHit) {
        this.pendingTextAction = () => {
          this.selectElement(linearHit.id);
          const apexScreen = this.camera.worldToScreen(getLineOrArrowCurveApexWorld(linearHit));
          this.setTool('select');
          this.openLabelEditorForElement(linearHit, apexScreen);
        };
        return;
      }

      if (this.textArrowMode) {
        // Explicit "Write on arrow" mode awaits clicking an arrow/line
        return;
      }

      const hit = this.scene.hitTest(worldP);
      if (hit && (hit.type === 'rectangle' || hit.type === 'ellipse')) {
        this.pendingTextAction = () => {
          this.selectElement(hit.id);
          this.setTool('select');
          this.openLabelEditorForElement(hit, screenP);
        };
        return;
      }

      if (hit && hit.type === 'text') {
        this.pendingTextAction = () => {
          this.selectElement(hit.id);
          this.setTool('select');
          this.options.onTextEditRequest?.({
            element: hit,
            screenX: screenP.x,
            screenY: screenP.y,
            finish: (updatedText: string) => {
              if (updatedText !== hit.text) {
                this.history.execute(
                  new TransformElementsCommand([
                    {
                      id: hit.id,
                      before: { ...hit } as any,
                      after: { ...hit, text: updatedText } as any,
                    },
                  ])
                );
                this.notifyDocChange();
              }
            },
          });
        };
        return;
      }

      this.pendingTextAction = () => {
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
          text: '',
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
              if (!updatedText.trim()) {
                const live = this.scene.getElement(id);
                if (live) {
                  this.history.execute(new DeleteElementsCommand([live]));
                  this.selectedIds.delete(id);
                  this.renderer.setOverlayState({ selectedElementIds: this.selectedIds });
                  this.options.onSelectionChange?.(this.getSelectedIds());
                  this.notifyDocChange();
                }
                return;
              }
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
      };
      return;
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

      // Interactive Linear Connector Endpoints & Curve Bend Dragging
      if (this.activeLinearHandle && this.linearDragOrigin) {
        const origin = this.linearDragOrigin;
        const currentEl = this.scene.getElement(origin.id) as LinearElement | undefined;
        if (!currentEl) return;

        if (this.activeLinearHandle === 'line-curve') {
          if (origin.points.length === 2) {
            const localDrag = worldPointToLocal(currentEl, worldP);
            const newCurve = computeCurveFromControlPoint(origin.points[0], origin.points[1], localDrag, 6);
            this.scene.updateElement(origin.id, {
              curve: newCurve,
              curved: Math.abs(newCurve) > 0,
            } as any);
          } else if (origin.points.length >= 3) {
            const dxW = worldP.x - this.dragStartWorld.x;
            const dyW = worldP.y - this.dragStartWorld.y;
            const midIdx = Math.floor(origin.points.length / 2);
            const updatedPoints = origin.points.map((p, idx) =>
              idx === midIdx ? { x: p.x + dxW, y: p.y + dyW } : { x: p.x, y: p.y }
            );
            this.scene.updateElement(origin.id, {
              points: updatedPoints,
              curved: true,
            } as any);
          }
          return;
        }

        // Moving start or end handle
        if (Math.abs(origin.rotation) < 1e-6) {
          const worldPts = origin.points.map((p) => ({ x: origin.x + p.x, y: origin.y + p.y }));
          const targetIdx = this.activeLinearHandle === 'line-start' ? 0 : worldPts.length - 1;
          worldPts[targetIdx] = { x: Math.round(worldP.x), y: Math.round(worldP.y) };

          let minX = Infinity;
          let minY = Infinity;
          let maxX = -Infinity;
          let maxY = -Infinity;
          for (const wp of worldPts) {
            if (wp.x < minX) minX = wp.x;
            if (wp.y < minY) minY = wp.y;
            if (wp.x > maxX) maxX = wp.x;
            if (wp.y > maxY) maxY = wp.y;
          }

          const relPts = worldPts.map((wp) => ({ x: wp.x - minX, y: wp.y - minY }));
          const hoveredShape = this.findBindableShapeAtPoint(worldP, origin.id, 14);
          this.renderer.setOverlayState({ hoveredElementId: hoveredShape?.id ?? null });
          this.scene.updateElement(origin.id, {
            x: minX,
            y: minY,
            width: Math.max(0, maxX - minX),
            height: Math.max(0, maxY - minY),
            points: relPts,
          } as any);
        } else {
          const localPt = worldPointToLocal(currentEl, worldP);
          const updatedPts = origin.points.map((p, idx) =>
            (this.activeLinearHandle === 'line-start' && idx === 0) ||
            (this.activeLinearHandle === 'line-end' && idx === origin.points.length - 1)
              ? { x: Math.round(localPt.x), y: Math.round(localPt.y) }
              : { x: p.x, y: p.y }
          );
          this.scene.updateElement(origin.id, { points: updatedPts } as any);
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
        const linearHit = this.getLinearHandleAtPoint(screenP, 10);
        if (linearHit) {
          this.canvas.style.cursor = linearHit.handle === 'line-curve' ? 'grab' : 'crosshair';
          return;
        }

        const selScreenBounds = this.getSelectionScreenBounds();
        if (selScreenBounds) {
          const handle = getHandleAtPoint(screenP, selScreenBounds, 8);
          if (handle === 'rotate') {
            this.canvas.style.cursor = getHandleCursor(handle);
            return;
          }
          const singleSelected =
            this.selectedIds.size === 1
              ? this.scene.getElement(Array.from(this.selectedIds)[0])
              : null;
          const isLinearOnly =
            singleSelected &&
            (singleSelected.type === 'arrow' || singleSelected.type === 'line');
          if (handle && !isLinearOnly) {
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
      } else if (this.activeTool === 'text') {
        const linearHit = this.findLinearAtWorldPoint(worldP, 12);
        const newHoverId = linearHit ? linearHit.id : null;
        if (newHoverId !== this.hoveredId) {
          this.hoveredId = newHoverId;
          this.renderer.setOverlayState({ hoveredElementId: this.hoveredId });
        }
        this.canvas.style.cursor = linearHit ? 'pointer' : 'text';
      }
    }
  };

  private findBindableShapeAtPoint(
    worldP: Point2D,
    ignoreId?: string,
    threshold: number = 14
  ): RectangleElement | EllipseElement | null {
    const all = this.scene.getAllElements();
    let best: RectangleElement | EllipseElement | null = null;
    let bestArea = Infinity;

    for (let i = all.length - 1; i >= 0; i--) {
      const el = all[i];
      if (el.id === ignoreId) continue;
      if ((el.type === 'rectangle' || el.type === 'ellipse') && pointInBounds(worldP, expandBounds(boundsFromElement(el), threshold))) {
        const area = Math.max(1, el.width * el.height);
        if (area < bestArea) {
          best = el;
          bestArea = area;
        }
      }
    }
    return best;
  }

  private applyLinearEndpointBindings(
    el: LinearElement,
    checkStart: boolean,
    checkEnd: boolean
  ): void {
    if (!el.points || el.points.length < 2) return;
    const worldPts = el.points.map((p) => ({ x: el.x + p.x, y: el.y + p.y }));
    const lastIdx = worldPts.length - 1;

    if (checkStart) {
      const targetStart = this.findBindableShapeAtPoint(worldPts[0], el.id, 14);
      if (targetStart) {
        el.startBinding = { elementId: targetStart.id, gap: 4 };
        worldPts[0] = this.scene.getShapeAnchorPoint(targetStart, worldPts[1], 4);
      } else {
        el.startBinding = null;
      }
    }

    if (checkEnd) {
      const targetEnd = this.findBindableShapeAtPoint(worldPts[lastIdx], el.id, 14);
      if (targetEnd) {
        el.endBinding = { elementId: targetEnd.id, gap: 4 };
        worldPts[lastIdx] = this.scene.getShapeAnchorPoint(targetEnd, worldPts[lastIdx - 1], 4);
      } else {
        el.endBinding = null;
      }
    }

    if (Math.abs(el.rotation) < 1e-6) {
      let minX = Infinity;
      let minY = Infinity;
      let maxX = -Infinity;
      let maxY = -Infinity;
      for (const wp of worldPts) {
        if (wp.x < minX) minX = wp.x;
        if (wp.y < minY) minY = wp.y;
        if (wp.x > maxX) maxX = wp.x;
        if (wp.y > maxY) maxY = wp.y;
      }
      el.x = Math.round(minX);
      el.y = Math.round(minY);
      el.width = Math.max(0, Math.round(maxX - minX));
      el.height = Math.max(0, Math.round(maxY - minY));
      el.points = worldPts.map((wp) => ({
        x: Math.round(wp.x - el.x),
        y: Math.round(wp.y - el.y),
      }));
    }
  }

  private findLinearAtWorldPoint(worldP: Point2D, threshold: number = 12): LinearElement | null {
    const all = this.scene.getAllElements();
    for (let i = all.length - 1; i >= 0; i--) {
      const el = all[i];
      if ((el.type === 'arrow' || el.type === 'line') && hitTestElement(el, worldP, threshold)) {
        return el;
      }
    }
    return null;
  }

  private onPointerUp = (): void => {
    if (!this.isPointerDown) return;
    this.isPointerDown = false;
    this.renderer.setOverlayState({ snapGuides: [], rotationAngleDeg: null });

    if (this.pendingTextAction) {
      const action = this.pendingTextAction;
      this.pendingTextAction = null;
      requestAnimationFrame(() => action());
      return;
    }

    // Commit Linear Handle Edit (Curve / Endpoints) to History
    if (this.activeLinearHandle && this.linearDragOrigin) {
      const origin = this.linearDragOrigin;
      const el = this.scene.getElement(origin.id) as LinearElement | undefined;
      if (el) {
        if (this.activeLinearHandle === 'line-start' || this.activeLinearHandle === 'line-end') {
          this.applyLinearEndpointBindings(el, this.activeLinearHandle === 'line-start', this.activeLinearHandle === 'line-end');
        }
        this.renderer.setOverlayState({ hoveredElementId: null });

        const changed =
          el.x !== origin.x ||
          el.y !== origin.y ||
          el.width !== origin.width ||
          el.height !== origin.height ||
          el.curve !== origin.curve ||
          el.curved !== origin.curved ||
          JSON.stringify(el.points) !== JSON.stringify(origin.points);

        if (changed) {
          this.history.record(
            new TransformElementsCommand([
              {
                id: origin.id,
                before: {
                  x: origin.x,
                  y: origin.y,
                  width: origin.width,
                  height: origin.height,
                  rotation: origin.rotation,
                  points: origin.points.map((p) => ({ x: p.x, y: p.y })),
                  curve: origin.curve,
                  curved: origin.curved,
                },
                after: {
                  x: el.x,
                  y: el.y,
                  width: el.width,
                  height: el.height,
                  rotation: el.rotation,
                  points: el.points.map((p) => ({ x: p.x, y: p.y })),
                  curve: el.curve,
                  curved: el.curved,
                },
              },
            ])
          );
          this.notifyDocChange();
        }
      }
      this.activeLinearHandle = null;
      this.linearDragOrigin = null;
    }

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
        if (this.inProgressElement.type === 'arrow' || this.inProgressElement.type === 'line') {
          this.applyLinearEndpointBindings(this.inProgressElement, true, true);
        }
        this.history.execute(new AddElementsCommand([this.inProgressElement]));
        this.selectElement(this.inProgressElement.id);
        this.notifyDocChange();
      }
      this.inProgressElement = null;
      this.renderer.setOverlayState({ inProgressElement: null, hoveredElementId: null });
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

  private isEditingText(activeEl: Element | null): boolean {
    if (!activeEl) return false;
    if (activeEl.tagName === 'INPUT' || activeEl.tagName === 'TEXTAREA' || activeEl.tagName === 'SELECT') {
      return true;
    }
    const htmlEl = activeEl as HTMLElement;
    return Boolean(htmlEl.isContentEditable || activeEl.closest?.('[contenteditable="true"]'));
  }

  private onKeyDown = (e: KeyboardEvent): void => {
    if (this.isEditingText(document.activeElement)) {
      return;
    }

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
      e.preventDefault();
      this.copySelected();
      return;
    }

    // Paste: Mod+V
    if (isMod && e.key.toLowerCase() === 'v') {
      e.preventDefault();
      this.pasteFromClipboard();
      return;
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
      e.preventDefault();
      this.selectAll();
      return;
    }

    // Delete / Backspace
    if (e.key === 'Delete' || e.key === 'Backspace') {
      e.preventDefault();
      this.deleteSelected();
      return;
    }

    // Spacebar Panning toggle
    if (e.code === 'Space' && !this.isSpacePanning) {
      e.preventDefault();
      this.isSpacePanning = true;
      this.canvas.style.cursor = 'grab';
    }

    // Quick tool hotkeys
    if (!isMod) {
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
