import { Bounds2D, Point2D } from '../model/types.js';

export interface SnapGuide {
  type: 'x' | 'y';
  value: number; // World coordinate of the alignment line
}

export interface SnapResult {
  delta: Point2D;
  guides: SnapGuide[];
}

/**
 * Calculates smart snapping delta and visual guidelines against reference bounding boxes
 */
export function calculateSnapping(
  draggingBounds: Bounds2D,
  referenceBounds: Bounds2D[],
  threshold: number = 8
): SnapResult {
  let snapDeltaX = 0;
  let snapDeltaY = 0;
  let minDiffX = threshold + 1;
  let minDiffY = threshold + 1;
  const guides: SnapGuide[] = [];

  const dragCenterX = (draggingBounds.minX + draggingBounds.maxX) / 2;
  const dragCenterY = (draggingBounds.minY + draggingBounds.maxY) / 2;

  const dragXPoints = [draggingBounds.minX, dragCenterX, draggingBounds.maxX];
  const dragYPoints = [draggingBounds.minY, dragCenterY, draggingBounds.maxY];

  for (const ref of referenceBounds) {
    const refCenterX = (ref.minX + ref.maxX) / 2;
    const refCenterY = (ref.minY + ref.maxY) / 2;

    const refXPoints = [ref.minX, refCenterX, ref.maxX];
    const refYPoints = [ref.minY, refCenterY, ref.maxY];

    // Check X alignments
    for (const dx of dragXPoints) {
      for (const rx of refXPoints) {
        const diff = Math.abs(dx - rx);
        if (diff <= threshold && diff < minDiffX) {
          minDiffX = diff;
          snapDeltaX = rx - dx;
          guides.push({ type: 'x', value: rx });
        }
      }
    }

    // Check Y alignments
    for (const dy of dragYPoints) {
      for (const ry of refYPoints) {
        const diff = Math.abs(dy - ry);
        if (diff <= threshold && diff < minDiffY) {
          minDiffY = diff;
          snapDeltaY = ry - dy;
          guides.push({ type: 'y', value: ry });
        }
      }
    }
  }

  return {
    delta: { x: snapDeltaX, y: snapDeltaY },
    guides: guides.slice(-4), // keep the closest guides
  };
}
