import { Bounds2D, CanvasElement, Point2D } from '../model/types.js';
import { rotatePoint } from './point.js';
import { isCurvedPath, sampleLineOrArrowLocalPoints } from './arrow-path.js';

export function createBounds(minX: number, minY: number, maxX: number, maxY: number): Bounds2D {
  return {
    minX,
    minY,
    maxX,
    maxY,
    width: Math.max(0, maxX - minX),
    height: Math.max(0, maxY - minY),
  };
}

/**
 * Computes Axis-Aligned Bounding Box (AABB) for an element,
 * properly accounting for rotation.
 */
export function boundsFromElement(el: CanvasElement): Bounds2D {
  const cx = el.x + el.width / 2;
  const cy = el.y + el.height / 2;
  const center: Point2D = { x: cx, y: cy };

  if (el.type === 'line' || el.type === 'arrow') {
    const pts = isCurvedPath(el) ? sampleLineOrArrowLocalPoints(el, 24) : el.points;
    if (pts && pts.length > 0) {
      let minX = Infinity;
      let minY = Infinity;
      let maxX = -Infinity;
      let maxY = -Infinity;
      for (const p of pts) {
        const worldPt =
          Math.abs(el.rotation) < 1e-6
            ? { x: el.x + p.x, y: el.y + p.y }
            : rotatePoint({ x: el.x + p.x, y: el.y + p.y }, center, el.rotation);
        if (worldPt.x < minX) minX = worldPt.x;
        if (worldPt.y < minY) minY = worldPt.y;
        if (worldPt.x > maxX) maxX = worldPt.x;
        if (worldPt.y > maxY) maxY = worldPt.y;
      }
      const base = createBounds(minX, minY, maxX, maxY);
      return el.label ? expandBounds(base, 22) : base;
    }
  }

  if (Math.abs(el.rotation) < 1e-6) {
    return createBounds(el.x, el.y, el.x + el.width, el.y + el.height);
  }

  // Corners of unrotated rectangle
  const corners: Point2D[] = [
    { x: el.x, y: el.y },
    { x: el.x + el.width, y: el.y },
    { x: el.x + el.width, y: el.y + el.height },
    { x: el.x, y: el.y + el.height },
  ];

  // Rotate each corner around element center
  const rotated = corners.map((p) => rotatePoint(p, center, el.rotation));

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (const p of rotated) {
    if (p.x < minX) minX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.x > maxX) maxX = p.x;
    if (p.y > maxY) maxY = p.y;
  }

  return createBounds(minX, minY, maxX, maxY);
}

export function boundsIntersect(b1: Bounds2D, b2: Bounds2D): boolean {
  return !(b1.maxX < b2.minX || b1.minX > b2.maxX || b1.maxY < b2.minY || b1.minY > b2.maxY);
}

export function pointInBounds(p: Point2D, b: Bounds2D): boolean {
  return p.x >= b.minX && p.x <= b.maxX && p.y >= b.minY && p.y <= b.maxY;
}

export function expandBounds(b: Bounds2D, margin: number): Bounds2D {
  return createBounds(b.minX - margin, b.minY - margin, b.maxX + margin, b.maxY + margin);
}

/**
 * Computes union of multiple bounding boxes
 */
export function combineBounds(boundsList: Bounds2D[]): Bounds2D {
  if (boundsList.length === 0) {
    return createBounds(0, 0, 0, 0);
  }

  let minX = boundsList[0].minX;
  let minY = boundsList[0].minY;
  let maxX = boundsList[0].maxX;
  let maxY = boundsList[0].maxY;

  for (let i = 1; i < boundsList.length; i++) {
    const b = boundsList[i];
    if (b.minX < minX) minX = b.minX;
    if (b.minY < minY) minY = b.minY;
    if (b.maxX > maxX) maxX = b.maxX;
    if (b.maxY > maxY) maxY = b.maxY;
  }

  return createBounds(minX, minY, maxX, maxY);
}

