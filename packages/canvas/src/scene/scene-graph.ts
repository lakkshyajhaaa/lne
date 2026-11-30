import { Bounds2D, CanvasDocument, CanvasElement, Point2D } from '../model/types.js';
import { CANVAS_SCHEMA_VERSION, serializeCanvasDocument } from '../model/schema.js';
import { boundsFromElement, boundsIntersect } from '../geometry/bounds.js';
import { hitTestElement } from '../geometry/hit-test.js';

export class SceneGraph {
  private elementsById: Map<string, CanvasElement> = new Map();
  private sortedElements: CanvasElement[] = [];
  private isDirty: boolean = true;
  private documentMetadata = {
    title: 'Untitled Canvas',
    created: Date.now(),
    modified: Date.now(),
    generator: 'ln(e) Canvas',
  };

  constructor(initialElements?: CanvasElement[]) {
    if (initialElements) {
      for (const el of initialElements) {
        this.elementsById.set(el.id, el);
      }
      this.rebuildSortedList();
    }
  }

  public getDirty(): boolean {
    return this.isDirty;
  }

  public markDirty(): void {
    this.isDirty = true;
  }

  public clearDirty(): void {
    this.isDirty = false;
  }

  public getElement(id: string): CanvasElement | undefined {
    return this.elementsById.get(id);
  }

  public getAllElements(): CanvasElement[] {
    return this.sortedElements;
  }

  public addElement(element: CanvasElement): void {
    this.elementsById.set(element.id, element);
    this.rebuildSortedList();
    this.documentMetadata.modified = Date.now();
    this.markDirty();
  }

  public updateElement(id: string, updates: Partial<CanvasElement>): CanvasElement | undefined {
    const existing = this.elementsById.get(id);
    if (!existing) return undefined;

    const updated = {
      ...existing,
      ...updates,
      style: {
        ...existing.style,
        ...(updates.style || {}),
      },
    } as CanvasElement;

    this.elementsById.set(id, updated);
    this.rebuildSortedList();
    this.documentMetadata.modified = Date.now();
    this.markDirty();
    return updated;
  }

  public removeElement(id: string): boolean {
    const deleted = this.elementsById.delete(id);
    if (deleted) {
      this.rebuildSortedList();
      this.documentMetadata.modified = Date.now();
      this.markDirty();
    }
    return deleted;
  }

  public getNextZIndex(): number {
    if (this.sortedElements.length === 0) return 1;
    return this.sortedElements[this.sortedElements.length - 1].zIndex + 1;
  }

  /**
   * Returns all elements whose bounding box intersects the given bounds (viewport culling)
   */
  public getElementsInBounds(bounds: Bounds2D): CanvasElement[] {
    const result: CanvasElement[] = [];
    for (const el of this.sortedElements) {
      const elBounds = boundsFromElement(el);
      if (boundsIntersect(elBounds, bounds)) {
        result.push(el);
      }
    }
    return result;
  }

  /**
   * Returns all elements whose bounding box intersects the given bounds (marquee selection)
   */
  public getElementsIntersectingBounds(bounds: Bounds2D): CanvasElement[] {
    return this.getElementsInBounds(bounds);
  }

  /**
   * Layer Ordering: Bring selected elements to the very top
   */
  public bringToFront(ids: string[]): { id: string; before: number; after: number }[] {
    if (ids.length === 0 || this.sortedElements.length === 0) return [];
    const deltas: { id: string; before: number; after: number }[] = [];
    const maxZ = this.sortedElements[this.sortedElements.length - 1].zIndex;
    let nextZ = maxZ + 1;

    for (const id of ids) {
      const el = this.elementsById.get(id);
      if (el) {
        deltas.push({ id, before: el.zIndex, after: nextZ });
        el.zIndex = nextZ++;
      }
    }

    this.rebuildSortedList();
    this.markDirty();
    return deltas;
  }

  /**
   * Layer Ordering: Send selected elements to the very bottom
   */
  public sendToBack(ids: string[]): { id: string; before: number; after: number }[] {
    if (ids.length === 0 || this.sortedElements.length === 0) return [];
    const deltas: { id: string; before: number; after: number }[] = [];
    const minZ = this.sortedElements[0].zIndex;
    let nextZ = minZ - ids.length;

    for (const id of ids) {
      const el = this.elementsById.get(id);
      if (el) {
        deltas.push({ id, before: el.zIndex, after: nextZ });
        el.zIndex = nextZ++;
      }
    }

    this.rebuildSortedList();
    this.markDirty();
    return deltas;
  }

  /**
   * Layer Ordering: Move selected elements one step forward
   */
  public bringForward(ids: string[]): { id: string; before: number; after: number }[] {
    const idSet = new Set(ids);
    const deltas: { id: string; before: number; after: number }[] = [];

    for (let i = this.sortedElements.length - 2; i >= 0; i--) {
      const current = this.sortedElements[i];
      const above = this.sortedElements[i + 1];
      if (idSet.has(current.id) && !idSet.has(above.id)) {
        const tempZ = current.zIndex;
        deltas.push({ id: current.id, before: current.zIndex, after: above.zIndex });
        deltas.push({ id: above.id, before: above.zIndex, after: tempZ });

        current.zIndex = above.zIndex;
        above.zIndex = tempZ;
        this.sortedElements[i] = above;
        this.sortedElements[i + 1] = current;
      }
    }

    this.rebuildSortedList();
    this.markDirty();
    return deltas;
  }

  /**
   * Layer Ordering: Move selected elements one step backward
   */
  public sendBackward(ids: string[]): { id: string; before: number; after: number }[] {
    const idSet = new Set(ids);
    const deltas: { id: string; before: number; after: number }[] = [];

    for (let i = 1; i < this.sortedElements.length; i++) {
      const current = this.sortedElements[i];
      const below = this.sortedElements[i - 1];
      if (idSet.has(current.id) && !idSet.has(below.id)) {
        const tempZ = current.zIndex;
        deltas.push({ id: current.id, before: current.zIndex, after: below.zIndex });
        deltas.push({ id: below.id, before: below.zIndex, after: tempZ });

        current.zIndex = below.zIndex;
        below.zIndex = tempZ;
        this.sortedElements[i] = below;
        this.sortedElements[i - 1] = current;
      }
    }

    this.rebuildSortedList();
    this.markDirty();
    return deltas;
  }

  /**
   * Group elements together under a shared group ID
   */
  public groupElements(ids: string[]): string {
    const groupId = `grp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    for (const id of ids) {
      const el = this.elementsById.get(id);
      if (el) {
        el.groupIds = [...(el.groupIds || []), groupId];
      }
    }
    this.markDirty();
    return groupId;
  }

  /**
   * Ungroup elements by removing their outermost group ID
   */
  public ungroupElements(ids: string[]): void {
    for (const id of ids) {
      const el = this.elementsById.get(id);
      if (el && el.groupIds && el.groupIds.length > 0) {
        el.groupIds = el.groupIds.slice(0, -1);
      }
    }
    this.markDirty();
  }

  /**
   * Computes perimeter anchor point on `target` along the ray toward `towardWorldPoint`,
   * preserving a clean gap so arrows attach neatly to shape edges rather than overlapping labels.
   */
  public getShapeAnchorPoint(
    target: CanvasElement,
    towardWorldPoint: { x: number; y: number },
    gap: number = 4
  ): { x: number; y: number } {
    const cx = target.x + target.width / 2;
    const cy = target.y + target.height / 2;
    const dx = towardWorldPoint.x - cx;
    const dy = towardWorldPoint.y - cy;
    const len = Math.hypot(dx, dy);
    if (len < 1e-3) {
      return { x: cx, y: cy };
    }

    const ux = dx / len;
    const uy = dy / len;
    const halfW = Math.max(1, target.width / 2) + gap;
    const halfH = Math.max(1, target.height / 2) + gap;

    if (target.type === 'ellipse') {
      const denom = Math.hypot(ux / halfW, uy / halfH) || 1;
      const t = 1 / denom;
      return { x: cx + ux * t, y: cy + uy * t };
    }

    const tx = Math.abs(ux) > 1e-6 ? halfW / Math.abs(ux) : Infinity;
    const ty = Math.abs(uy) > 1e-6 ? halfH / Math.abs(uy) : Infinity;
    const t = Math.min(tx, ty);
    return { x: cx + ux * t, y: cy + uy * t };
  }

  /**
   * Arrow auto-binding updater: when elements move, updates bound arrows
   */
  public updateArrowBindings(movedElementIds: string[]): void {
    const movedSet = new Set(movedElementIds);

    for (const el of this.sortedElements) {
      if (el.type === 'line' || el.type === 'arrow') {
        let changed = false;
        const line = el as any;
        if (!line.points || line.points.length < 2) continue;

        if (line.startBinding && movedSet.has(line.startBinding.elementId)) {
          const target = this.elementsById.get(line.startBinding.elementId);
          if (target) {
            const pNext = line.points[1];
            const toward = { x: line.x + pNext.x, y: line.y + pNext.y };
            const anchor = this.getShapeAnchorPoint(target, toward, line.startBinding.gap ?? 4);
            line.points[0] = { x: anchor.x - line.x, y: anchor.y - line.y };
            changed = true;
          }
        }

        if (line.endBinding && movedSet.has(line.endBinding.elementId)) {
          const target = this.elementsById.get(line.endBinding.elementId);
          if (target) {
            const lastIdx = line.points.length - 1;
            const pPrev = line.points[lastIdx - 1];
            const toward = { x: line.x + pPrev.x, y: line.y + pPrev.y };
            const anchor = this.getShapeAnchorPoint(target, toward, line.endBinding.gap ?? 4);
            line.points[lastIdx] = { x: anchor.x - line.x, y: anchor.y - line.y };
            changed = true;
          }
        }

        if (changed) {
          this.markDirty();
        }
      }
    }
  }


  /**
   * Hit tests a world coordinate point against all elements in reverse z-index order
   * (topmost visible element is hit first)
   */
  public hitTest(worldPoint: Point2D, threshold: number = 8): CanvasElement | null {
    // Reverse order for front-to-back hit testing
    for (let i = this.sortedElements.length - 1; i >= 0; i--) {
      const el = this.sortedElements[i];
      if (hitTestElement(el, worldPoint, threshold)) {
        return el;
      }
    }
    return null;
  }

  public loadDocument(doc: CanvasDocument): void {
    this.elementsById.clear();
    this.documentMetadata = {
      title: doc.metadata.title || 'Untitled Canvas',
      created: doc.metadata.created || Date.now(),
      modified: doc.metadata.modified || Date.now(),
      generator: doc.metadata.generator || 'ln(e) Canvas',
    };

    for (const el of doc.elements) {
      this.elementsById.set(el.id, el);
    }

    this.rebuildSortedList();
    this.markDirty();
  }

  public toDocument(title?: string): CanvasDocument {
    return {
      version: CANVAS_SCHEMA_VERSION,
      metadata: {
        title: title || this.documentMetadata.title,
        created: this.documentMetadata.created,
        modified: Date.now(),
        generator: 'ln(e) Canvas',
      },
      elements: [...this.sortedElements],
    };
  }

  public serialize(title?: string): string {
    return serializeCanvasDocument(this.toDocument(title));
  }

  public clear(): void {
    this.elementsById.clear();
    this.sortedElements = [];
    this.documentMetadata.modified = Date.now();
    this.markDirty();
  }

  private rebuildSortedList(): void {
    this.sortedElements = Array.from(this.elementsById.values()).sort((a, b) => {
      if (a.zIndex !== b.zIndex) return a.zIndex - b.zIndex;
      return a.id.localeCompare(b.id);
    });
  }
}
