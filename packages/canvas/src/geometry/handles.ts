import { Bounds2D, Point2D } from '../model/types.js';

export type ResizeHandle = 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w';
export type TransformHandle = ResizeHandle | 'rotate';

export interface HandleInfo {
  handle: ResizeHandle;
  x: number;
  y: number;
}

/**
 * Returns the 8 resize handle coordinates for screen-space bounds
 */
export function getBoundingBoxHandles(screenBounds: Bounds2D): HandleInfo[] {
  const { minX, minY, maxX, maxY } = screenBounds;
  const midX = (minX + maxX) / 2;
  const midY = (minY + maxY) / 2;

  return [
    { handle: 'nw', x: minX, y: minY },
    { handle: 'n', x: midX, y: minY },
    { handle: 'ne', x: maxX, y: minY },
    { handle: 'e', x: maxX, y: midY },
    { handle: 'se', x: maxX, y: maxY },
    { handle: 's', x: midX, y: maxY },
    { handle: 'sw', x: minX, y: maxY },
    { handle: 'w', x: minX, y: midY },
  ];
}

/**
 * Returns the position of the orbital rotation handle above the bounding box
 */
export function getRotationHandlePoint(screenBounds: Bounds2D, offset: number = 24): Point2D {
  const midX = (screenBounds.minX + screenBounds.maxX) / 2;
  return {
    x: midX,
    y: screenBounds.minY - offset,
  };
}

/**
 * Hit tests a point against the 8 handles with a given tolerance radius
 */
export function getHandleAtPoint(
  point: Point2D,
  screenBounds: Bounds2D,
  tolerance: number = 8
): TransformHandle | null {
  // Check rotation handle first
  const rotPoint = getRotationHandlePoint(screenBounds);
  const rotDistSq = (point.x - rotPoint.x) ** 2 + (point.y - rotPoint.y) ** 2;
  if (rotDistSq <= (tolerance + 2) ** 2) {
    return 'rotate';
  }

  // Check 8 resize handles
  const handles = getBoundingBoxHandles(screenBounds);
  const tolSq = tolerance * tolerance;

  for (const h of handles) {
    const dx = point.x - h.x;
    const dy = point.y - h.y;
    if (dx * dx + dy * dy <= tolSq) {
      return h.handle;
    }
  }

  return null;
}

/**
 * CSS cursor style for a given handle
 */
export function getHandleCursor(handle: TransformHandle): string {
  switch (handle) {
    case 'rotate':
      return 'grab';
    case 'nw':
    case 'se':
      return 'nwse-resize';
    case 'ne':
    case 'sw':
      return 'nesw-resize';
    case 'n':
    case 's':
      return 'ns-resize';
    case 'e':
    case 'w':
      return 'ew-resize';
  }
}
