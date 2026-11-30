import { CanvasElement, Point2D } from '../model/types.js';
import { distance, rotatePoint } from './point.js';
import { sampleLineOrArrowLocalPoints, samplePathWithTangents } from './arrow-path.js';

const DEFAULT_HIT_THRESHOLD = 8; // pixels

/**
 * Calculates distance from a point to a line segment [a, b]
 */
function distToSegment(p: Point2D, a: Point2D, b: Point2D): number {
  const l2 = (b.x - a.x) ** 2 + (b.y - a.y) ** 2;
  if (l2 === 0) return distance(p, a);

  // Consider the line extending the segment, parameterized as a + t (b - a).
  // We find projection of point p onto the line.
  // It falls where t = [(p-a) . (b-a)] / |b-a|^2
  let t = ((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y)) / l2;
  t = Math.max(0, Math.min(1, t));

  const projX = a.x + t * (b.x - a.x);
  const projY = a.y + t * (b.y - a.y);
  return distance(p, { x: projX, y: projY });
}

/**
 * Hit test a point against a CanvasElement in world coordinates
 */
export function hitTestElement(el: CanvasElement, queryPoint: Point2D, threshold: number = DEFAULT_HIT_THRESHOLD): boolean {
  const cx = el.x + el.width / 2;
  const cy = el.y + el.height / 2;
  const center: Point2D = { x: cx, y: cy };

  // Transform query point into element's local unrotated coordinate space
  const localP = rotatePoint(queryPoint, center, -el.rotation);
  const effectiveThreshold = threshold + (el.style.strokeWidth || 2) / 2;

  switch (el.type) {
    case 'rectangle': {
      const minX = el.x - effectiveThreshold;
      const maxX = el.x + el.width + effectiveThreshold;
      const minY = el.y - effectiveThreshold;
      const maxY = el.y + el.height + effectiveThreshold;

      if (localP.x < minX || localP.x > maxX || localP.y < minY || localP.y > maxY) {
        return false;
      }

      // If shape has fill, anywhere inside is a hit
      const hasFill = el.style.fillColor && el.style.fillColor !== 'none' && el.style.fillColor !== 'transparent';
      if (hasFill) {
        return true;
      }

      // If stroke only, hit test close to the 4 edges
      const nearLeft = Math.abs(localP.x - el.x) <= effectiveThreshold && localP.y >= el.y && localP.y <= el.y + el.height;
      const nearRight = Math.abs(localP.x - (el.x + el.width)) <= effectiveThreshold && localP.y >= el.y && localP.y <= el.y + el.height;
      const nearTop = Math.abs(localP.y - el.y) <= effectiveThreshold && localP.x >= el.x && localP.x <= el.x + el.width;
      const nearBottom = Math.abs(localP.y - (el.y + el.height)) <= effectiveThreshold && localP.x >= el.x && localP.x <= el.x + el.width;

      return nearLeft || nearRight || nearTop || nearBottom;
    }

    case 'ellipse': {
      const rx = el.width / 2;
      const ry = el.height / 2;
      if (rx <= 0 || ry <= 0) return false;

      const dx = localP.x - cx;
      const dy = localP.y - cy;
      const normDist = (dx * dx) / (rx * rx) + (dy * dy) / (ry * ry);

      const hasFill = el.style.fillColor && el.style.fillColor !== 'none' && el.style.fillColor !== 'transparent';
      if (hasFill) {
        return normDist <= 1.05; // Small tolerance
      }

      // Stroke only: boundary check
      const distFromPerimeter = Math.abs(Math.sqrt(normDist) - 1.0);
      const pixelTol = effectiveThreshold / Math.min(rx, ry);
      return distFromPerimeter <= pixelTol;
    }

    case 'line':
    case 'arrow': {
      if (!el.points || el.points.length < 2) {
        return false;
      }

      const sampled = sampleLineOrArrowLocalPoints(el, 24);
      for (let i = 0; i < sampled.length - 1; i++) {
        const p1: Point2D = { x: el.x + sampled[i].x, y: el.y + sampled[i].y };
        const p2: Point2D = { x: el.x + sampled[i + 1].x, y: el.y + sampled[i + 1].y };
        if (distToSegment(localP, p1, p2) <= effectiveThreshold) {
          return true;
        }
      }

      // Allow clicking/double-clicking directly on text hugging above the arrow shaft
      if (el.label && el.label.trim().length > 0) {
        const withTangents = samplePathWithTangents(el, 16);
        if (withTangents.length >= 2) {
          const totalLen = withTangents[withTangents.length - 1].len;
          const chordDx = el.points[el.points.length - 1].x - el.points[0].x;
          const chordDy = el.points[el.points.length - 1].y - el.points[0].y;
          const reverse = chordDx < -1e-3 || (Math.abs(chordDx) <= 1e-3 && chordDy > 1e-3);
          const normalSign = reverse ? 1 : -1;
          const offsetPx = 15 * normalSign;
          const halfSpan = Math.max(36, el.label.length * 4.5);
          const midLen = totalLen / 2;

          for (let i = 0; i < withTangents.length - 1; i++) {
            const s1 = withTangents[i];
            const s2 = withTangents[i + 1];
            if (s2.len < midLen - halfSpan || s1.len > midLen + halfSpan) continue;
            const n1 = { x: el.x + s1.x - s1.ty * offsetPx, y: el.y + s1.y + s1.tx * offsetPx };
            const n2 = { x: el.x + s2.x - s2.ty * offsetPx, y: el.y + s2.y + s2.tx * offsetPx };
            if (distToSegment(localP, n1, n2) <= effectiveThreshold + 10) {
              return true;
            }
          }
        }
      }
      return false;
    }

    case 'pen': {
      if (!el.points || el.points.length < 2) {
        if (el.points && el.points.length === 1) {
          const pt = { x: el.x + el.points[0].x, y: el.y + el.points[0].y };
          return distance(localP, pt) <= effectiveThreshold;
        }
        return false;
      }

      // Points are relative to (el.x, el.y)
      for (let i = 0; i < el.points.length - 1; i++) {
        const p1: Point2D = { x: el.x + el.points[i].x, y: el.y + el.points[i].y };
        const p2: Point2D = { x: el.x + el.points[i + 1].x, y: el.y + el.points[i + 1].y };
        if (distToSegment(localP, p1, p2) <= effectiveThreshold) {
          return true;
        }
      }
      return false;
    }

    case 'text': {
      return (
        localP.x >= el.x - effectiveThreshold &&
        localP.x <= el.x + el.width + effectiveThreshold &&
        localP.y >= el.y - effectiveThreshold &&
        localP.y <= el.y + el.height + effectiveThreshold
      );
    }
  }

  return false;
}
