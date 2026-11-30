import { CanvasDocument, CanvasElement, CanvasElementType } from './types.js';

export const CANVAS_SCHEMA_VERSION = 1;

export class CanvasValidationError extends Error {
  constructor(message: string, public readonly code: string) {
    super(`[ln(e) Canvas Schema Error] ${message}`);
    this.name = 'CanvasValidationError';
  }
}

const VALID_ELEMENT_TYPES: Set<CanvasElementType> = new Set([
  'rectangle',
  'ellipse',
  'line',
  'arrow',
  'pen',
  'text',
]);
const VALID_STROKE_STYLES = new Set(['solid', 'dashed', 'dotted']);

/**
 * Validates a single canvas element structure
 */
function validateElement(el: any, index: number): CanvasElement {
  if (!el || typeof el !== 'object') {
    throw new CanvasValidationError(`Element at index ${index} must be an object`, 'INVALID_ELEMENT');
  }

  if (typeof el.id !== 'string' || !el.id.trim()) {
    throw new CanvasValidationError(`Element at index ${index} is missing a valid id string`, 'INVALID_ELEMENT_ID');
  }

  if (!VALID_ELEMENT_TYPES.has(el.type)) {
    throw new CanvasValidationError(
      `Element '${el.id}' has unsupported type '${el.type}'`,
      'UNSUPPORTED_ELEMENT_TYPE'
    );
  }

  if (typeof el.x !== 'number' || isNaN(el.x) || typeof el.y !== 'number' || isNaN(el.y)) {
    throw new CanvasValidationError(`Element '${el.id}' has invalid (x, y) coordinates`, 'INVALID_COORDINATES');
  }

  if (typeof el.width !== 'number' || isNaN(el.width) || typeof el.height !== 'number' || isNaN(el.height)) {
    throw new CanvasValidationError(`Element '${el.id}' has invalid dimensions`, 'INVALID_DIMENSIONS');
  }

  if (typeof el.rotation !== 'number' || isNaN(el.rotation)) {
    el.rotation = 0;
  }

  if (typeof el.zIndex !== 'number' || isNaN(el.zIndex)) {
    el.zIndex = index;
  }

  el.isLocked = Boolean(el.isLocked);
  el.groupIds = Array.isArray(el.groupIds) ? el.groupIds : [];

  if (typeof el.wikilink !== 'string') {
    delete el.wikilink;
  }

  // Style validation
  if (!el.style || typeof el.style !== 'object') {
    throw new CanvasValidationError(`Element '${el.id}' missing style object`, 'MISSING_STYLE');
  }

  const s = el.style;
  if (typeof s.strokeColor !== 'string') s.strokeColor = '#171717';
  if (typeof s.fillColor !== 'string') s.fillColor = 'none';
  if (typeof s.strokeWidth !== 'number' || s.strokeWidth < 0) s.strokeWidth = 2;
  if (!VALID_STROKE_STYLES.has(s.strokeStyle)) s.strokeStyle = 'solid';
  if (s.fillStyle !== undefined && !['solid', 'hatch', 'stipple'].includes(s.fillStyle)) {
    s.fillStyle = 'solid';
  }
  if (s.roundness !== undefined && (typeof s.roundness !== 'number' || s.roundness < 0)) {
    delete s.roundness;
  }
  if (typeof s.opacity !== 'number' || s.opacity < 0 || s.opacity > 1) s.opacity = 1.0;

  // Type-specific validation
  if (el.type === 'rectangle' || el.type === 'ellipse') {
    if (el.label !== undefined && typeof el.label !== 'string') {
      el.label = String(el.label);
    }
    if (el.labelAlign !== undefined && !['center', 'top', 'bottom'].includes(el.labelAlign)) {
      el.labelAlign = 'center';
    }
    if (
      el.type === 'rectangle' &&
      el.cornerRadius !== undefined &&
      (typeof el.cornerRadius !== 'number' || !Number.isFinite(el.cornerRadius) || el.cornerRadius < 0)
    ) {
      delete el.cornerRadius;
    }
  }

  if (el.type === 'line' || el.type === 'arrow') {
    if (!Array.isArray(el.points) || el.points.length < 2) {
      throw new CanvasValidationError(`${el.type} element '${el.id}' must have at least 2 points`, 'INVALID_LINE_POINTS');
    }
    for (const pt of el.points) {
      if (!pt || typeof pt !== 'object' || typeof pt.x !== 'number' || typeof pt.y !== 'number' || !Number.isFinite(pt.x) || !Number.isFinite(pt.y)) {
        throw new CanvasValidationError(`${el.type} element '${el.id}' contains invalid point coordinates`, 'INVALID_LINE_POINTS');
      }
    }
    if (el.label !== undefined && typeof el.label !== 'string') {
      el.label = String(el.label);
    }
    if (el.curve !== undefined && (typeof el.curve !== 'number' || !Number.isFinite(el.curve))) {
      delete el.curve;
    }
    if (el.curved !== undefined && typeof el.curved !== 'boolean') {
      el.curved = Boolean(el.curved);
    }
    if (el.type === 'line' && el.arrowEnd !== undefined && typeof el.arrowEnd !== 'boolean') {
      el.arrowEnd = false;
    }
    if (el.type === 'arrow') {
      const validHeads = ['triangle', 'circle', 'bar', 'none'];
      if (!validHeads.includes(el.endArrowhead)) el.endArrowhead = 'triangle';
      if (el.startArrowhead !== undefined && !validHeads.includes(el.startArrowhead)) {
        el.startArrowhead = 'none';
      }
    }
  }

  if (el.type === 'pen') {
    if (!Array.isArray(el.points) || el.points.length < 1) {
      throw new CanvasValidationError(`Pen element '${el.id}' must have at least 1 point`, 'INVALID_PEN_POINTS');
    }
    for (const pt of el.points) {
      if (!pt || typeof pt !== 'object' || typeof pt.x !== 'number' || typeof pt.y !== 'number' || !Number.isFinite(pt.x) || !Number.isFinite(pt.y)) {
        throw new CanvasValidationError(`Pen element '${el.id}' contains invalid point coordinates`, 'INVALID_PEN_POINTS');
      }
    }
  }

  if (el.type === 'text') {
    if (typeof el.text !== 'string') el.text = '';
    if (typeof el.fontSize !== 'number' || el.fontSize <= 0) el.fontSize = 16;
    if (typeof el.fontFamily !== 'string') el.fontFamily = 'Manrope, system-ui, sans-serif';
    if (!['left', 'center', 'right'].includes(el.textAlign)) el.textAlign = 'left';
    if (typeof el.lineHeight !== 'number' || el.lineHeight <= 0) el.lineHeight = 1.4;
  }

  return el as CanvasElement;
}

/**
 * Validates a parsed canvas document object
 */
export function validateCanvasDocument(data: any): CanvasDocument {
  if (!data || typeof data !== 'object') {
    throw new CanvasValidationError('Document must be a JSON object', 'INVALID_JSON_OBJECT');
  }

  // Version verification
  if (typeof data.version !== 'number') {
    throw new CanvasValidationError('Document is missing a version number', 'MISSING_VERSION');
  }

  if (data.version !== CANVAS_SCHEMA_VERSION) {
    if (data.version > CANVAS_SCHEMA_VERSION) {
      throw new CanvasValidationError(
        `Document schema version ${data.version} is not supported by this engine (current version is ${CANVAS_SCHEMA_VERSION}). Please upgrade ln(e).`,
        'UNSUPPORTED_FUTURE_VERSION'
      );
    }
    throw new CanvasValidationError(`Unknown schema version ${data.version}`, 'UNKNOWN_VERSION');
  }

  // Metadata verification
  if (!data.metadata || typeof data.metadata !== 'object') {
    data.metadata = {
      title: 'Untitled Canvas',
      created: Date.now(),
      modified: Date.now(),
      generator: 'ln(e) Canvas',
    };
  } else {
    data.metadata.title = typeof data.metadata.title === 'string' ? data.metadata.title : 'Untitled Canvas';
    data.metadata.created = typeof data.metadata.created === 'number' ? data.metadata.created : Date.now();
    data.metadata.modified = typeof data.metadata.modified === 'number' ? data.metadata.modified : Date.now();
  }

  // Elements verification
  if (!Array.isArray(data.elements)) {
    throw new CanvasValidationError('Document "elements" must be an array', 'INVALID_ELEMENTS_ARRAY');
  }

  const validatedElements = data.elements.map((el: any, idx: number) => validateElement(el, idx));

  return {
    version: CANVAS_SCHEMA_VERSION,
    metadata: data.metadata,
    elements: validatedElements,
  };
}

/**
 * Deterministic JSON serialization with sorted keys and elements sorted by z-index
 */
export function serializeCanvasDocument(doc: CanvasDocument): string {
  // Sort elements deterministically by zIndex and then id
  const sortedElements = [...doc.elements].sort((a, b) => {
    if (a.zIndex !== b.zIndex) return a.zIndex - b.zIndex;
    return a.id.localeCompare(b.id);
  });

  const canonicalDoc = {
    version: doc.version,
    metadata: {
      title: doc.metadata.title,
      created: doc.metadata.created,
      modified: doc.metadata.modified,
      generator: doc.metadata.generator || 'ln(e) Canvas',
      author: doc.metadata.author,
    },
    elements: sortedElements,
  };

  return JSON.stringify(canonicalDoc, null, 2);
}

/**
 * Deserializes and validates a JSON string into a CanvasDocument
 */
export function deserializeCanvasDocument(jsonString: string): CanvasDocument {
  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonString);
  } catch (err: any) {
    throw new CanvasValidationError(`Failed to parse JSON: ${err.message}`, 'JSON_PARSE_ERROR');
  }

  return validateCanvasDocument(parsed);
}

/**
 * Creates a blank, valid CanvasDocument instance
 */
export function createEmptyCanvasDocument(title: string = 'Untitled Canvas'): CanvasDocument {
  const now = Date.now();
  return {
    version: CANVAS_SCHEMA_VERSION,
    metadata: {
      title,
      created: now,
      modified: now,
      generator: 'ln(e) Canvas',
    },
    elements: [],
  };
}

