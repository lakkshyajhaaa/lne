import { ArrowElement, LineElement, Point2D } from '../model/types.js';
import { getCatmullRomPath } from './curves.js';

export type LinearElement = LineElement | ArrowElement;

export interface PathSample {
  x: number;
  y: number;
  len: number; // Cumulative arc length
  tx: number; // Unit tangent x
  ty: number; // Unit tangent y
}

/**
 * Returns the quadratic Bezier control point C such that the midpoint B(0.5)
 * equals chordMid + curve * unitLeftNormal.
 */
export function getQuadraticControlPoint(
  p0: Point2D,
  p1: Point2D,
  curve: number
): Point2D {
  const dx = p1.x - p0.x;
  const dy = p1.y - p0.y;
  const len = Math.hypot(dx, dy);
  const midX = (p0.x + p1.x) / 2;
  const midY = (p0.y + p1.y) / 2;
  if (len < 1e-6 || Math.abs(curve) < 1e-6) {
    return { x: midX, y: midY };
  }
  const nx = -dy / len;
  const ny = dx / len;
  return {
    x: midX + 2 * curve * nx,
    y: midY + 2 * curve * ny,
  };
}

/**
 * Converts a dragged midpoint control position (in the same coord space as p0, p1)
 * into a signed perpendicular sagitta curve offset with soft snap near 0.
 */
export function computeCurveFromControlPoint(
  p0: Point2D,
  p1: Point2D,
  dragPoint: Point2D,
  snapThreshold: number = 6
): number {
  const dx = p1.x - p0.x;
  const dy = p1.y - p0.y;
  const len = Math.hypot(dx, dy);
  if (len < 1e-6) return 0;
  const nx = -dy / len;
  const ny = dx / len;
  const midX = (p0.x + p1.x) / 2;
  const midY = (p0.y + p1.y) / 2;
  const sagitta = (dragPoint.x - midX) * nx + (dragPoint.y - midY) * ny;
  return Math.abs(sagitta) < snapThreshold ? 0 : Math.round(sagitta);
}

/**
 * Returns true if the line/arrow uses a curved quadratic or Catmull-Rom path.
 */
export function isCurvedPath(el: LinearElement): boolean {
  if (!el.points || el.points.length < 2) return false;
  if (el.points.length === 2) {
    return Math.abs(getEffectiveCurve(el)) > 1e-3;
  }
  return Boolean(el.curved);
}

/**
 * Returns effective sagitta curve for a 2-point arrow/line.
 * If `curved: true` without explicit `curve`, uses a sensible default arc proportional to length.
 */
export function getEffectiveCurve(el: LinearElement): number {
  if (typeof el.curve === 'number' && Number.isFinite(el.curve)) {
    return el.curve;
  }
  if (el.curved && el.points.length === 2) {
    const dx = el.points[1].x - el.points[0].x;
    const dy = el.points[1].y - el.points[0].y;
    const dist = Math.hypot(dx, dy);
    return Math.round(Math.max(24, Math.min(80, dist * 0.22)));
  }
  return 0;
}

/**
 * Evaluates Catmull-Rom spline points through control points (mirrors getCatmullRomPath).
 */
function sampleCatmullRom(points: Point2D[], samplesPerSeg: number): Point2D[] {
  if (points.length < 2) return [...points];
  const out: Point2D[] = [{ x: points[0].x, y: points[0].y }];
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i === 0 ? 0 : i - 1];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2 < points.length ? i + 2 : points.length - 1];

    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;

    for (let step = 1; step <= samplesPerSeg; step++) {
      const t = step / samplesPerSeg;
      const mt = 1 - t;
      const mt2 = mt * mt;
      const t2 = t * t;
      const x =
        mt2 * mt * p1.x +
        3 * mt2 * t * cp1x +
        3 * mt * t2 * cp2x +
        t2 * t * p2.x;
      const y =
        mt2 * mt * p1.y +
        3 * mt2 * t * cp1y +
        3 * mt * t2 * cp2y +
        t2 * t * p2.y;
      out.push({ x, y });
    }
  }
  return out;
}

/**
 * Samples local (element-relative) coordinates along a line or arrow path,
 * honoring quadratic curves and Catmull-Rom splines.
 */
export function sampleLineOrArrowLocalPoints(
  el: LinearElement,
  samplesPerSegment: number = 28
): Point2D[] {
  const pts = el.points || [];
  if (pts.length < 2) return [...pts];

  if (pts.length === 2) {
    const curve = getEffectiveCurve(el);
    if (Math.abs(curve) <= 1e-3) {
      return [pts[0], pts[1]];
    }
    const ctrl = getQuadraticControlPoint(pts[0], pts[1], curve);
    const out: Point2D[] = [];
    for (let i = 0; i <= samplesPerSegment; i++) {
      const t = i / samplesPerSegment;
      const mt = 1 - t;
      out.push({
        x: mt * mt * pts[0].x + 2 * mt * t * ctrl.x + t * t * pts[1].x,
        y: mt * mt * pts[0].y + 2 * mt * t * ctrl.y + t * t * pts[1].y,
      });
    }
    return out;
  }

  if (el.curved) {
    return sampleCatmullRom(pts, samplesPerSegment);
  }

  return [...pts];
}

/**
 * Computes arc-length parameterized samples with unit tangents in local coordinates.
 */
export function samplePathWithTangents(
  el: LinearElement,
  samplesPerSegment: number = 32
): PathSample[] {
  const raw = sampleLineOrArrowLocalPoints(el, samplesPerSegment);
  if (raw.length === 0) return [];
  if (raw.length === 1) {
    return [{ x: raw[0].x, y: raw[0].y, len: 0, tx: 1, ty: 0 }];
  }

  const samples: PathSample[] = [];
  let accum = 0;

  for (let i = 0; i < raw.length; i++) {
    const curr = raw[i];
    if (i > 0) {
      accum += Math.hypot(curr.x - raw[i - 1].x, curr.y - raw[i - 1].y);
    }
    const prev = raw[Math.max(0, i - 1)];
    const next = raw[Math.min(raw.length - 1, i + 1)];
    const dx = next.x - prev.x;
    const dy = next.y - prev.y;
    const dLen = Math.hypot(dx, dy);
    const tx = dLen > 1e-6 ? dx / dLen : 1;
    const ty = dLen > 1e-6 ? dy / dLen : 0;

    samples.push({ x: curr.x, y: curr.y, len: accum, tx, ty });
  }

  return samples;
}

/**
 * Evaluates point and unit tangent along a PathSample array at arc length `s`.
 * Extrapolates smoothly along end tangents when labels exceed curve length.
 */
export function evaluatePathAtArcLength(
  samples: PathSample[],
  s: number
): { x: number; y: number; tx: number; ty: number } {
  if (samples.length === 0) return { x: 0, y: 0, tx: 1, ty: 0 };
  if (samples.length === 1) return samples[0];

  const first = samples[0];
  if (s <= 0) {
    return {
      x: first.x + s * first.tx,
      y: first.y + s * first.ty,
      tx: first.tx,
      ty: first.ty,
    };
  }

  const last = samples[samples.length - 1];
  if (s >= last.len) {
    const extra = s - last.len;
    return {
      x: last.x + extra * last.tx,
      y: last.y + extra * last.ty,
      tx: last.tx,
      ty: last.ty,
    };
  }

  // Binary search for segment containing s
  let lo = 0;
  let hi = samples.length - 2;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (samples[mid].len <= s && s <= samples[mid + 1].len) {
      lo = mid;
      break;
    } else if (samples[mid].len < s) {
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }

  const a = samples[Math.min(lo, samples.length - 2)];
  const b = samples[Math.min(lo + 1, samples.length - 1)];
  const segLen = Math.max(1e-6, b.len - a.len);
  const ratio = (s - a.len) / segLen;
  const txRaw = a.tx + (b.tx - a.tx) * ratio;
  const tyRaw = a.ty + (b.ty - a.ty) * ratio;
  const tNorm = Math.hypot(txRaw, tyRaw) || 1;

  return {
    x: a.x + (b.x - a.x) * ratio,
    y: a.y + (b.y - a.y) * ratio,
    tx: txRaw / tNorm,
    ty: tyRaw / tNorm,
  };
}

/**
 * Returns world coordinates of the curve's visual midpoint apex (used for handles & text editor anchor).
 */
export function getLineOrArrowCurveApexWorld(el: LinearElement): Point2D {
  const pts = el.points || [];
  if (pts.length === 0) return { x: el.x, y: el.y };
  if (pts.length === 1) return { x: el.x + pts[0].x, y: el.y + pts[0].y };

  let localMid: Point2D;
  if (pts.length === 2) {
    const curve = getEffectiveCurve(el);
    if (Math.abs(curve) <= 1e-3) {
      localMid = {
        x: (pts[0].x + pts[1].x) / 2,
        y: (pts[0].y + pts[1].y) / 2,
      };
    } else {
      const ctrl = getQuadraticControlPoint(pts[0], pts[1], curve);
      localMid = {
        x: 0.25 * pts[0].x + 0.5 * ctrl.x + 0.25 * pts[1].x,
        y: 0.25 * pts[0].y + 0.5 * ctrl.y + 0.25 * pts[1].y,
      };
    }
  } else {
    const samples = samplePathWithTangents(el, 24);
    const total = samples.length > 0 ? samples[samples.length - 1].len : 0;
    const mid = evaluatePathAtArcLength(samples, total / 2);
    localMid = { x: mid.x, y: mid.y };
  }

  return localPointToWorld(el, localMid);
}

/**
 * Converts an element-relative local point `(px, py)` (relative to `el.x, el.y`)
 * into world coordinates accounting for `el.rotation` around the element's nominal center.
 */
export function localPointToWorld(el: LinearElement, localPt: Point2D): Point2D {
  const absX = el.x + localPt.x;
  const absY = el.y + localPt.y;
  if (Math.abs(el.rotation) < 1e-6) {
    return { x: absX, y: absY };
  }
  const cx = el.x + el.width / 2;
  const cy = el.y + el.height / 2;
  const cos = Math.cos(el.rotation);
  const sin = Math.sin(el.rotation);
  const dx = absX - cx;
  const dy = absY - cy;
  return {
    x: cx + dx * cos - dy * sin,
    y: cy + dx * sin + dy * cos,
  };
}

/**
 * Inverse of `localPointToWorld`: converts world coordinates to element-relative `(px, py)`.
 */
export function worldPointToLocal(el: LinearElement, worldPt: Point2D): Point2D {
  if (Math.abs(el.rotation) < 1e-6) {
    return { x: worldPt.x - el.x, y: worldPt.y - el.y };
  }
  const cx = el.x + el.width / 2;
  const cy = el.y + el.height / 2;
  const cos = Math.cos(-el.rotation);
  const sin = Math.sin(-el.rotation);
  const dx = worldPt.x - cx;
  const dy = worldPt.y - cy;
  return {
    x: cx + dx * cos - dy * sin - el.x,
    y: cy + dx * sin + dy * cos - el.y,
  };
}

/**
 * Exact tangent angles (in local coordinates) pointing outward at start and into end.
 */
export function getLineOrArrowEndTangents(el: LinearElement): {
  startAngle: number;
  endAngle: number;
} {
  const pts = el.points || [];
  if (pts.length < 2) return { startAngle: 0, endAngle: 0 };

  if (pts.length === 2) {
    const curve = getEffectiveCurve(el);
    if (Math.abs(curve) > 1e-3) {
      const ctrl = getQuadraticControlPoint(pts[0], pts[1], curve);
      return {
        startAngle: Math.atan2(pts[0].y - ctrl.y, pts[0].x - ctrl.x),
        endAngle: Math.atan2(pts[1].y - ctrl.y, pts[1].x - ctrl.x),
      };
    }
    return {
      startAngle: Math.atan2(pts[0].y - pts[1].y, pts[0].x - pts[1].x),
      endAngle: Math.atan2(pts[1].y - pts[0].y, pts[1].x - pts[0].x),
    };
  }

  if (el.curved) {
    const samples = sampleCatmullRom(pts, 16);
    const p0 = samples[0];
    const p1 = samples[1];
    const pPrev = samples[samples.length - 2];
    const pLast = samples[samples.length - 1];
    return {
      startAngle: Math.atan2(p0.y - p1.y, p0.x - p1.x),
      endAngle: Math.atan2(pLast.y - pPrev.y, pLast.x - pPrev.x),
    };
  }

  const p0 = pts[0];
  const p1 = pts[1];
  const pPrev = pts[pts.length - 2];
  const pLast = pts[pts.length - 1];
  return {
    startAngle: Math.atan2(p0.y - p1.y, p0.x - p1.x),
    endAngle: Math.atan2(pLast.y - pPrev.y, pLast.x - pPrev.x),
  };
}

/**
 * Generates SVG `<path d="...">` string in absolute document coordinates (before rotation transform).
 */
export function buildArrowSvgPathData(
  el: LinearElement,
  reverse: boolean = false
): string {
  const pts = el.points || [];
  if (pts.length < 2) return '';

  const absPts = (reverse ? [...pts].reverse() : pts).map((p) => ({
    x: el.x + p.x,
    y: el.y + p.y,
  }));

  if (absPts.length === 2) {
    const curve = getEffectiveCurve(el);
    if (Math.abs(curve) > 1e-3) {
      // Note: reversing p0/p1 negates left-normal, so invert signed curve to keep identical world control point
      const signedCurve = reverse ? -curve : curve;
      const ctrl = getQuadraticControlPoint(absPts[0], absPts[1], signedCurve);
      return `M ${absPts[0].x.toFixed(2)} ${absPts[0].y.toFixed(2)} Q ${ctrl.x.toFixed(2)} ${ctrl.y.toFixed(2)}, ${absPts[1].x.toFixed(2)} ${absPts[1].y.toFixed(2)}`;
    }
    return `M ${absPts[0].x.toFixed(2)} ${absPts[0].y.toFixed(2)} L ${absPts[1].x.toFixed(2)} ${absPts[1].y.toFixed(2)}`;
  }

  if (el.curved) {
    return getCatmullRomPath(absPts, false);
  }

  return absPts
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(2)} ${p.y.toFixed(2)}`)
    .join(' ');
}
