/**
 * Core type definitions for ln(e) Canvas
 */

export interface Point2D {
  x: number;
  y: number;
}

export interface Bounds2D {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  width: number;
  height: number;
}

export type CanvasElementType = 'rectangle' | 'ellipse' | 'line' | 'arrow' | 'pen' | 'text';

export type StrokeStyle = 'solid' | 'dashed' | 'dotted';

export type FillStyle = 'solid' | 'hatch' | 'stipple';

export type CanvasGridMode = 'dots' | 'grid' | 'clean';

export type ArrowheadType = 'none' | 'triangle' | 'circle' | 'bar';

export interface Binding {
  elementId: string;
  point?: Point2D;
  gap?: number;
}

export interface ElementStyle {
  strokeColor: string;
  fillColor: string;
  strokeWidth: number;
  strokeStyle: StrokeStyle;
  fillStyle?: FillStyle;
  opacity: number;
  roundness?: number;
}

export interface BaseCanvasElement {
  id: string;
  type: CanvasElementType;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number; // in radians
  zIndex: number;
  isLocked: boolean;
  groupIds: string[];
  style: ElementStyle;
  custom?: Record<string, unknown>;
  wikilink?: string;
}

export interface RectangleElement extends BaseCanvasElement {
  type: 'rectangle';
  cornerRadius?: number;
  label?: string;
  labelAlign?: 'center' | 'top' | 'bottom';
}

export interface EllipseElement extends BaseCanvasElement {
  type: 'ellipse';
  label?: string;
  labelAlign?: 'center' | 'top' | 'bottom';
}

export interface LineElement extends BaseCanvasElement {
  type: 'line';
  points: Point2D[]; // Relative to (x, y)
  startBinding?: Binding | null;
  endBinding?: Binding | null;
  arrowEnd?: boolean;
  curve?: number; // Signed perpendicular sagitta in px for quadratic arc
  curved?: boolean; // Smooth Catmull-Rom spline when 3+ points or curved arc
  label?: string;
}

export interface ArrowElement extends BaseCanvasElement {
  type: 'arrow';
  points: Point2D[]; // Relative to (x, y)
  startArrowhead?: ArrowheadType;
  endArrowhead?: ArrowheadType;
  startBinding?: Binding | null;
  endBinding?: Binding | null;
  curve?: number; // Signed perpendicular sagitta in px for quadratic arc
  curved?: boolean; // Smooth Catmull-Rom spline when 3+ points or curved arc
  label?: string;
}

export interface PenElement extends BaseCanvasElement {
  type: 'pen';
  points: Point2D[]; // Relative to (x, y)
  pressures?: number[];
}

export interface TextElement extends BaseCanvasElement {
  type: 'text';
  text: string;
  fontSize: number;
  fontFamily: string;
  textAlign: 'left' | 'center' | 'right';
  lineHeight: number;
}

export type CanvasElement =
  | RectangleElement
  | EllipseElement
  | LineElement
  | ArrowElement
  | PenElement
  | TextElement;

export interface CanvasDocumentMetadata {
  title: string;
  created: number;
  modified: number;
  generator?: string;
  author?: string;
}

/**
 * Canonical .lnecanvas document structure
 * Viewport state is strictly separated from document content
 */
export interface CanvasDocument {
  version: 1;
  metadata: CanvasDocumentMetadata;
  elements: CanvasElement[];
}

/**
 * Ephemeral viewport camera state, maintained separately from the document
 */
export interface ViewportState {
  panX: number;
  panY: number;
  zoom: number;
}

export type CanvasToolType =
  | 'select'
  | 'pan'
  | 'rectangle'
  | 'ellipse'
  | 'line'
  | 'arrow'
  | 'pen'
  | 'eraser'
  | 'laser'
  | 'text';

export type CanvasThemeMode = 'light' | 'dark';
