import { Bounds2D, Point2D, ViewportState } from '../model/types.js';
import { createBounds } from '../geometry/bounds.js';

export const MIN_ZOOM = 0.1;
export const MAX_ZOOM = 10.0;

export class Camera {
  private panX: number = 0;
  private panY: number = 0;
  private zoom: number = 1.0;
  private listeners: Set<(state: ViewportState) => void> = new Set();

  constructor(initialState?: Partial<ViewportState>) {
    if (initialState) {
      if (typeof initialState.panX === 'number') this.panX = initialState.panX;
      if (typeof initialState.panY === 'number') this.panY = initialState.panY;
      if (typeof initialState.zoom === 'number') this.zoom = this.clampZoom(initialState.zoom);
    }
  }

  public getState(): ViewportState {
    return {
      panX: this.panX,
      panY: this.panY,
      zoom: this.zoom,
    };
  }

  public setState(state: Partial<ViewportState>): void {
    let changed = false;
    if (typeof state.panX === 'number' && state.panX !== this.panX) {
      this.panX = state.panX;
      changed = true;
    }
    if (typeof state.panY === 'number' && state.panY !== this.panY) {
      this.panY = state.panY;
      changed = true;
    }
    if (typeof state.zoom === 'number') {
      const clamped = this.clampZoom(state.zoom);
      if (clamped !== this.zoom) {
        this.zoom = clamped;
        changed = true;
      }
    }
    if (changed) {
      this.notify();
    }
  }

  public getZoom(): number {
    return this.zoom;
  }

  public setZoom(zoom: number): void {
    this.setState({ zoom });
  }

  public getPan(): Point2D {
    return { x: this.panX, y: this.panY };
  }

  public setPan(x: number, y: number): void {
    this.setState({ panX: x, panY: y });
  }

  /**
   * Transforms Screen Coordinates (CSS pixels) to World Coordinates (Document space)
   */
  public screenToWorld(screenP: Point2D): Point2D {
    return {
      x: screenP.x / this.zoom - this.panX,
      y: screenP.y / this.zoom - this.panY,
    };
  }

  /**
   * Transforms World Coordinates to Screen Coordinates
   */
  public worldToScreen(worldP: Point2D): Point2D {
    return {
      x: (worldP.x + this.panX) * this.zoom,
      y: (worldP.y + this.panY) * this.zoom,
    };
  }

  /**
   * Pans the camera by screen pixel deltas
   */
  public panByScreenDelta(dxScreen: number, dyScreen: number): void {
    if (dxScreen === 0 && dyScreen === 0) return;
    this.panX += dxScreen / this.zoom;
    this.panY += dyScreen / this.zoom;
    this.notify();
  }

  /**
   * Zooms in or out anchored around a specific screen point (cursor-centered zoom)
   */
  public zoomAt(screenAnchor: Point2D, factor: number): void {
    const oldZoom = this.zoom;
    const newZoom = this.clampZoom(oldZoom * factor);
    if (newZoom === oldZoom) return;

    // The world point under the cursor before zoom
    const worldAnchor = this.screenToWorld(screenAnchor);

    this.zoom = newZoom;
    // Adjust pan so the world point remains under the screen anchor
    this.panX = screenAnchor.x / newZoom - worldAnchor.x;
    this.panY = screenAnchor.y / newZoom - worldAnchor.y;

    this.notify();
  }

  /**
   * Resets camera to origin at 1.0 zoom
   */
  public reset(centerX: number = 0, centerY: number = 0): void {
    this.zoom = 1.0;
    this.panX = centerX;
    this.panY = centerY;
    this.notify();
  }

  /**
   * Calculates visible world AABB for viewport culling
   */
  public getVisibleWorldBounds(screenWidth: number, screenHeight: number): Bounds2D {
    const topLeft = this.screenToWorld({ x: 0, y: 0 });
    const bottomRight = this.screenToWorld({ x: screenWidth, y: screenHeight });

    return createBounds(topLeft.x, topLeft.y, bottomRight.x, bottomRight.y);
  }

  public onChange(listener: (state: ViewportState) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private clampZoom(z: number): number {
    return Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, z));
  }

  private notify(): void {
    const state = this.getState();
    for (const listener of this.listeners) {
      listener(state);
    }
  }
}
