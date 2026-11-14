import { describe, it, expect } from 'vitest';
import {
  Camera,
  SceneGraph,
  validateCanvasDocument,
  serializeCanvasDocument,
  deserializeCanvasDocument,
  CanvasValidationError,
  CANVAS_SCHEMA_VERSION,
  distance,
  rotatePoint,
  boundsFromElement,
  hitTestElement,
  RectangleElement,
  EllipseElement,
  LineElement,
  TextElement,
  HistoryManager,
  AddElementsCommand,
  TransformElementsCommand,
  calculateSnapping,
  getHandleAtPoint,
  exportToSvg,
  getMimeTypeForFormat,
  exportToImageDataUrl,
  exportToPngDataUrl,
  exportToJpgDataUrl,
  exportToWebpDataUrl,
  createPdfFromJpeg,
  exportToPdf,
} from './index.js';

describe('@lne/canvas — Geometry and Coordinate Engine', () => {
  it('calculates Euclidean distance accurately', () => {
    expect(distance({ x: 0, y: 0 }, { x: 3, y: 4 })).toBe(5);
    expect(distance({ x: 10, y: 10 }, { x: 10, y: 10 })).toBe(0);
  });

  it('rotates 2D points accurately around a center pivot', () => {
    const center = { x: 100, y: 100 };
    const p = { x: 150, y: 100 };

    // 90 degrees clockwise (pi/2)
    const rotated90 = rotatePoint(p, center, Math.PI / 2);
    expect(Math.round(rotated90.x)).toBe(100);
    expect(Math.round(rotated90.y)).toBe(150);

    // 180 degrees (pi)
    const rotated180 = rotatePoint(p, center, Math.PI);
    expect(Math.round(rotated180.x)).toBe(50);
    expect(Math.round(rotated180.y)).toBe(100);
  });

  it('transforms screen to world and world to screen bidirectionally', () => {
    const camera = new Camera({ panX: 200, panY: -100, zoom: 1.5 });
    const originalWorld = { x: 120, y: 350 };

    const screenP = camera.worldToScreen(originalWorld);
    const convertedWorld = camera.screenToWorld(screenP);

    expect(Math.round(convertedWorld.x)).toBe(originalWorld.x);
    expect(Math.round(convertedWorld.y)).toBe(originalWorld.y);
  });

  it('zooms anchored around a cursor point while preserving the world anchor', () => {
    const camera = new Camera({ panX: 0, panY: 0, zoom: 1.0 });
    const cursorScreen = { x: 400, y: 300 };

    const worldBefore = camera.screenToWorld(cursorScreen);
    camera.zoomAt(cursorScreen, 2.0); // 2x zoom
    const worldAfter = camera.screenToWorld(cursorScreen);

    expect(camera.getZoom()).toBe(2.0);
    expect(Math.round(worldAfter.x)).toBe(Math.round(worldBefore.x));
    expect(Math.round(worldAfter.y)).toBe(Math.round(worldBefore.y));
  });

  it('calculates bounding boxes for unrotated and rotated rectangles', () => {
    const rect: RectangleElement = {
      id: 'rect_1',
      type: 'rectangle',
      x: 100,
      y: 100,
      width: 200,
      height: 100,
      rotation: 0,
      zIndex: 1,
      isLocked: false,
      groupIds: [],
      style: {
        strokeColor: '#171717',
        fillColor: '#F5ECCC',
        strokeWidth: 2,
        strokeStyle: 'solid',
        opacity: 1,
      },
    };

    const unrotatedBounds = boundsFromElement(rect);
    expect(unrotatedBounds.minX).toBe(100);
    expect(unrotatedBounds.minY).toBe(100);
    expect(unrotatedBounds.width).toBe(200);
    expect(unrotatedBounds.height).toBe(100);

    // Rotate 90 degrees -> width and height swap
    rect.rotation = Math.PI / 2;
    const rotatedBounds = boundsFromElement(rect);
    expect(Math.round(rotatedBounds.width)).toBe(100);
    expect(Math.round(rotatedBounds.height)).toBe(200);
  });
});

describe('@lne/canvas — Hit Testing Engine', () => {
  const baseStyle = {
    strokeColor: '#171717',
    fillColor: '#F5ECCC',
    strokeWidth: 2,
    strokeStyle: 'solid' as const,
    opacity: 1,
  };

  it('detects hits on filled rectangles', () => {
    const rect: RectangleElement = {
      id: 'rect_hit',
      type: 'rectangle',
      x: 100,
      y: 100,
      width: 100,
      height: 100,
      rotation: 0,
      zIndex: 1,
      isLocked: false,
      groupIds: [],
      style: baseStyle,
    };

    expect(hitTestElement(rect, { x: 150, y: 150 })).toBe(true);
    expect(hitTestElement(rect, { x: 50, y: 50 })).toBe(false);
  });

  it('detects hits on ellipses accurately', () => {
    const ellipse: EllipseElement = {
      id: 'ellipse_hit',
      type: 'ellipse',
      x: 200,
      y: 200,
      width: 100,
      height: 100,
      rotation: 0,
      zIndex: 1,
      isLocked: false,
      groupIds: [],
      style: baseStyle,
    };

    // Center is (250, 250)
    expect(hitTestElement(ellipse, { x: 250, y: 250 })).toBe(true);
    // Corner outside circle radius
    expect(hitTestElement(ellipse, { x: 202, y: 202 })).toBe(false);
  });

  it('detects hits on lines along segments with threshold', () => {
    const line: LineElement = {
      id: 'line_hit',
      type: 'line',
      x: 0,
      y: 0,
      width: 100,
      height: 100,
      rotation: 0,
      zIndex: 1,
      isLocked: false,
      groupIds: [],
      style: { ...baseStyle, fillColor: 'none' },
      points: [
        { x: 0, y: 0 },
        { x: 100, y: 100 },
      ],
    };

    expect(hitTestElement(line, { x: 50, y: 50 })).toBe(true);
    expect(hitTestElement(line, { x: 50, y: 80 })).toBe(false);
  });
});

describe('@lne/canvas — Document Model and Schema Validation', () => {
  it('validates and round-trips a canonical document', () => {
    const rawDoc = {
      version: CANVAS_SCHEMA_VERSION,
      metadata: {
        title: 'System Architecture',
        created: 1700000000000,
        modified: 1700000001000,
        generator: 'ln(e) Canvas',
      },
      elements: [
        {
          id: 'node_1',
          type: 'rectangle',
          x: 40,
          y: 60,
          width: 160,
          height: 80,
          rotation: 0,
          zIndex: 1,
          isLocked: false,
          groupIds: [],
          style: {
            strokeColor: '#171717',
            fillColor: '#F5ECCC',
            strokeWidth: 2,
            strokeStyle: 'solid',
            opacity: 1,
          },
        },
      ],
    };

    const validated = validateCanvasDocument(rawDoc);
    expect(validated.version).toBe(1);
    expect(validated.elements).toHaveLength(1);
    expect(validated.elements[0].id).toBe('node_1');

    const serialized = serializeCanvasDocument(validated);
    const deserialized = deserializeCanvasDocument(serialized);
    expect(deserialized.elements[0].width).toBe(160);
  });

  it('rejects unsupported future schema versions with descriptive error', () => {
    const futureDoc = {
      version: 99,
      metadata: { title: 'Future Document' },
      elements: [],
    };

    expect(() => validateCanvasDocument(futureDoc)).toThrowError(CanvasValidationError);
    expect(() => validateCanvasDocument(futureDoc)).toThrowError(/not supported by this engine/);
  });

  it('rejects malformed elements without valid ID or coordinates', () => {
    const invalidDoc = {
      version: 1,
      elements: [{ type: 'rectangle', x: 'invalid', y: 10 }],
    };

    expect(() => validateCanvasDocument(invalidDoc)).toThrowError(CanvasValidationError);
  });
});

describe('@lne/canvas — Scene Graph Operations', () => {
  it('manages elements, z-indexes, and hit testing order', () => {
    const scene = new SceneGraph();

    scene.addElement({
      id: 'bg_rect',
      type: 'rectangle',
      x: 0,
      y: 0,
      width: 500,
      height: 500,
      rotation: 0,
      zIndex: 1,
      isLocked: false,
      groupIds: [],
      style: { strokeColor: '#000', fillColor: '#fff', strokeWidth: 1, strokeStyle: 'solid', opacity: 1 },
    });

    scene.addElement({
      id: 'fg_button',
      type: 'rectangle',
      x: 50,
      y: 50,
      width: 100,
      height: 40,
      rotation: 0,
      zIndex: 2,
      isLocked: false,
      groupIds: [],
      style: { strokeColor: '#000', fillColor: '#FF5B18', strokeWidth: 2, strokeStyle: 'solid', opacity: 1 },
    });

    expect(scene.getAllElements()).toHaveLength(2);

    // Hit testing at (60, 60) should return fg_button (zIndex 2) before bg_rect (zIndex 1)
    const hit = scene.hitTest({ x: 60, y: 60 });
    expect(hit?.id).toBe('fg_button');

    // Updating element
    scene.updateElement('fg_button', { width: 120 });
    expect(scene.getElement('fg_button')?.width).toBe(120);

    // Removing element
    scene.removeElement('fg_button');
    expect(scene.getAllElements()).toHaveLength(1);
    expect(scene.hitTest({ x: 60, y: 60 })?.id).toBe('bg_rect');
  });

  it('performs layer ordering (bring to front, send to back, bring forward, send backward)', () => {
    const scene = new SceneGraph();
    scene.addElement({
      id: 'a',
      type: 'rectangle',
      x: 0,
      y: 0,
      width: 10,
      height: 10,
      rotation: 0,
      zIndex: 1,
      isLocked: false,
      groupIds: [],
      style: { strokeColor: '#000', fillColor: 'none', strokeWidth: 1, strokeStyle: 'solid', opacity: 1 },
    });
    scene.addElement({
      id: 'b',
      type: 'rectangle',
      x: 0,
      y: 0,
      width: 10,
      height: 10,
      rotation: 0,
      zIndex: 2,
      isLocked: false,
      groupIds: [],
      style: { strokeColor: '#000', fillColor: 'none', strokeWidth: 1, strokeStyle: 'solid', opacity: 1 },
    });
    scene.addElement({
      id: 'c',
      type: 'rectangle',
      x: 0,
      y: 0,
      width: 10,
      height: 10,
      rotation: 0,
      zIndex: 3,
      isLocked: false,
      groupIds: [],
      style: { strokeColor: '#000', fillColor: 'none', strokeWidth: 1, strokeStyle: 'solid', opacity: 1 },
    });

    // Bring 'a' to front -> should have zIndex > 'c'
    scene.bringToFront(['a']);
    let order = scene.getAllElements().map((e) => e.id);
    expect(order).toEqual(['b', 'c', 'a']);

    // Send 'a' to back -> should have zIndex < 'b'
    scene.sendToBack(['a']);
    order = scene.getAllElements().map((e) => e.id);
    expect(order).toEqual(['a', 'b', 'c']);

    // Bring 'a' forward one step -> should swap with 'b'
    scene.bringForward(['a']);
    order = scene.getAllElements().map((e) => e.id);
    expect(order).toEqual(['b', 'a', 'c']);

    // Send 'a' backward one step -> should swap with 'b'
    scene.sendBackward(['a']);
    order = scene.getAllElements().map((e) => e.id);
    expect(order).toEqual(['a', 'b', 'c']);
  });

  it('handles grouping and ungrouping of elements', () => {
    const scene = new SceneGraph();
    const el1 = {
      id: 'g1',
      type: 'rectangle' as const,
      x: 0,
      y: 0,
      width: 10,
      height: 10,
      rotation: 0,
      zIndex: 1,
      isLocked: false,
      groupIds: [],
      style: { strokeColor: '#000', fillColor: 'none', strokeWidth: 1, strokeStyle: 'solid' as const, opacity: 1 },
    };
    const el2 = {
      id: 'g2',
      type: 'rectangle' as const,
      x: 20,
      y: 0,
      width: 10,
      height: 10,
      rotation: 0,
      zIndex: 2,
      isLocked: false,
      groupIds: [],
      style: { strokeColor: '#000', fillColor: 'none', strokeWidth: 1, strokeStyle: 'solid' as const, opacity: 1 },
    };
    scene.addElement(el1);
    scene.addElement(el2);

    const groupId = scene.groupElements(['g1', 'g2']);
    expect(scene.getElement('g1')?.groupIds).toContain(groupId);
    expect(scene.getElement('g2')?.groupIds).toContain(groupId);

    scene.ungroupElements(['g1', 'g2']);
    expect(scene.getElement('g1')?.groupIds).not.toContain(groupId);
  });
});

describe('@lne/canvas — History and Command Engine', () => {
  it('executes and undoes/redoes AddElementsCommand and TransformElementsCommand', () => {
    const scene = new SceneGraph();
    const history = new HistoryManager(scene);

    const el = {
      id: 'test_el',
      type: 'rectangle' as const,
      x: 10,
      y: 10,
      width: 50,
      height: 50,
      rotation: 0,
      zIndex: 1,
      isLocked: false,
      groupIds: [],
      style: { strokeColor: '#000', fillColor: 'none', strokeWidth: 1, strokeStyle: 'solid' as const, opacity: 1 },
    };

    history.execute(new AddElementsCommand([el]));
    expect(scene.getElement('test_el')).toBeDefined();
    expect(history.canUndo()).toBe(true);
    expect(history.canRedo()).toBe(false);

    history.undo();
    expect(scene.getElement('test_el')).toBeUndefined();
    expect(history.canUndo()).toBe(false);
    expect(history.canRedo()).toBe(true);

    history.redo();
    expect(scene.getElement('test_el')).toBeDefined();

    // Transform command
    const transformCmd = new TransformElementsCommand([
      {
        id: 'test_el',
        before: { x: 10, y: 10, width: 50, height: 50, rotation: 0 },
        after: { x: 100, y: 200, width: 80, height: 80, rotation: 0 },
      },
    ]);
    history.execute(transformCmd);
    expect(scene.getElement('test_el')?.x).toBe(100);

    history.undo();
    expect(scene.getElement('test_el')?.x).toBe(10);

    history.redo();
    expect(scene.getElement('test_el')?.x).toBe(100);
  });
});

describe('@lne/canvas — Smart Snapping and Handles', () => {
  it('calculates alignment snapping delta and guides within threshold', () => {
    const dragging = { minX: 102, minY: 50, maxX: 202, maxY: 150, width: 100, height: 100 };
    const reference = [{ minX: 100, minY: 200, maxX: 300, maxY: 400, width: 200, height: 200 }];

    const snap = calculateSnapping(dragging, reference, 8);
    // minX is 102, reference minX is 100 -> deltaX should be -2
    expect(snap.delta.x).toBe(-2);
    expect(snap.guides.some((g) => g.type === 'x' && g.value === 100)).toBe(true);
  });

  it('detects 8-way resize handles and cursor styles', () => {
    const bounds = { minX: 100, minY: 100, maxX: 300, maxY: 300, width: 200, height: 200 };

    expect(getHandleAtPoint({ x: 100, y: 100 }, bounds)).toBe('nw');
    expect(getHandleAtPoint({ x: 300, y: 300 }, bounds)).toBe('se');
    expect(getHandleAtPoint({ x: 200, y: 100 }, bounds)).toBe('n');
    expect(getHandleAtPoint({ x: 50, y: 50 }, bounds)).toBeNull();
  });
});

describe('@lne/canvas — SVG Vector Export', () => {
  it('generates a clean standalone SVG document with shapes and styles', () => {
    const doc = {
      version: 1 as const,
      metadata: { title: 'Export Test', created: 1000, modified: 1000 },
      elements: [
        {
          id: 'rect_svg',
          type: 'rectangle' as const,
          x: 50,
          y: 50,
          width: 100,
          height: 60,
          rotation: 0,
          zIndex: 1,
          isLocked: false,
          groupIds: [],
          style: { strokeColor: '#171717', fillColor: '#FFCA08', strokeWidth: 2, strokeStyle: 'solid' as const, opacity: 1 },
        },
        {
          id: 'text_svg',
          type: 'text' as const,
          x: 60,
          y: 65,
          width: 80,
          height: 30,
          rotation: 0,
          zIndex: 2,
          isLocked: false,
          groupIds: [],
          style: { strokeColor: '#171717', fillColor: 'none', strokeWidth: 1, strokeStyle: 'solid' as const, opacity: 1 },
          text: 'Hello ln(e)',
          fontSize: 16,
          fontFamily: 'Manrope',
          textAlign: 'left' as const,
          lineHeight: 1.4,
        },
      ],
    };

    const svg = exportToSvg(doc, { background: '#F7F5F0' });
    expect(svg).toContain('<svg xmlns="http://www.w3.org/2000/svg"');
    expect(svg).toContain('<rect');
    expect(svg).toContain('fill="#FFCA08"');
    expect(svg).toContain('<text');
    expect(svg).toContain('Hello ln(e)');
  });

  it('maps export formats to proper MIME types', () => {
    expect(getMimeTypeForFormat('png')).toBe('image/png');
    expect(getMimeTypeForFormat('jpeg')).toBe('image/jpeg');
    expect(getMimeTypeForFormat('jpg')).toBe('image/jpeg');
    expect(getMimeTypeForFormat('webp')).toBe('image/webp');
  });

  it('safely handles raster export functions without document in headless environment', async () => {
    const doc = {
      version: 1 as const,
      metadata: { title: 'Headless Export Test', created: 1000, modified: 1000 },
      elements: [],
    };

    // In Node.js without browser DOM, returns empty string gracefully
    expect(await exportToImageDataUrl(doc, { format: 'png' })).toBe('');
    expect(await exportToPngDataUrl(doc)).toBe('');
    expect(await exportToJpgDataUrl(doc)).toBe('');
    expect(await exportToWebpDataUrl(doc)).toBe('');
    expect(await exportToPdf(doc)).toEqual(new Uint8Array(0));
  });

  it('generates a valid binary PDF 1.4 document from JPEG data', () => {
    // Minimal valid JPEG header (SOI + SOF0 100x100 + EOI)
    const mockJpeg = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAAZABkBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=';
    const pdfBytes = createPdfFromJpeg(mockJpeg, 'Test Diagram');

    expect(pdfBytes.length).toBeGreaterThan(100);
    const pdfString = new TextDecoder().decode(pdfBytes);
    expect(pdfString).toContain('%PDF-1.4');
    expect(pdfString).toContain('/Type /Catalog');
    expect(pdfString).toContain('/Type /Pages');
    expect(pdfString).toContain('/Type /Page');
    expect(pdfString).toContain('/Filter /DCTDecode');
    expect(pdfString).toContain('xref');
    expect(pdfString).toContain('%%EOF');
  });

  it('exports SVG with WYSIWYG dark theme and dot/grid patterns', () => {
    const doc = {
      version: 1 as const,
      metadata: { title: 'WYSIWYG SVG Export', created: 1000, modified: 1000 },
      elements: [
        {
          id: 'rect_dark',
          type: 'rectangle' as const,
          x: 10,
          y: 10,
          width: 100,
          height: 60,
          rotation: 0,
          zIndex: 1,
          isLocked: false,
          groupIds: [],
          style: { strokeColor: '#F7F5F0', fillColor: '#252522', strokeWidth: 2, strokeStyle: 'solid' as const, opacity: 1 },
        },
      ],
    };

    // Dark theme with dots
    const darkSvg = exportToSvg(doc, { theme: 'dark', gridMode: 'dots' });
    expect(darkSvg).toContain('fill="#1A1A18"');
    expect(darkSvg).toContain('id="lne-dot-grid"');
    expect(darkSvg).toContain('marker id="arrowhead"');
    expect(darkSvg).toContain('fill="#F7F5F0"'); // dark mode arrowhead

    // Dark theme with line grid
    const gridSvg = exportToSvg(doc, { theme: 'dark', gridMode: 'grid' });
    expect(gridSvg).toContain('id="lne-line-grid"');

    // Viewport mode
    const viewportSvg = exportToSvg(doc, {
      view: 'viewport',
      viewportWidth: 1200,
      viewportHeight: 800,
      cameraPan: { x: 50, y: 50 },
      cameraZoom: 2,
    });
    expect(viewportSvg).toContain('viewBox="-50 -50 600 400"');
  });
});

describe('@lne/canvas — Differentiated Features (Rotation, Container Labels, Fills & Lock)', () => {
  it('calculates orbital rotation handle above bounding box and hit tests it', () => {
    const bounds = { minX: 100, minY: 100, maxX: 300, maxY: 300, width: 200, height: 200 };
    // Top-center is at x=200, y=100. Offset by 24 -> y=76
    expect(getHandleAtPoint({ x: 200, y: 76 }, bounds)).toBe('rotate');
  });

  it('supports container bound labels and architectural fill styles on rectangles and ellipses', () => {
    const doc = {
      version: 1 as const,
      metadata: { title: 'Differentiated Features', created: 1000, modified: 1000 },
      elements: [
        {
          id: 'rect_hatch',
          type: 'rectangle' as const,
          x: 20,
          y: 20,
          width: 140,
          height: 80,
          rotation: 0,
          zIndex: 1,
          isLocked: false,
          groupIds: [],
          style: {
            strokeColor: '#171717',
            fillColor: '#F5ECCC',
            fillStyle: 'hatch' as const,
            strokeWidth: 2,
            strokeStyle: 'solid' as const,
            opacity: 1,
          },
          label: 'Backend Gateway',
        },
        {
          id: 'ellipse_stipple',
          type: 'ellipse' as const,
          x: 200,
          y: 20,
          width: 120,
          height: 80,
          rotation: 0,
          zIndex: 2,
          isLocked: true,
          groupIds: [],
          style: {
            strokeColor: '#171717',
            fillColor: '#B6DD91',
            fillStyle: 'stipple' as const,
            strokeWidth: 2,
            strokeStyle: 'solid' as const,
            opacity: 1,
          },
          label: 'Redis Cache',
        },
      ],
    };

    const validated = validateCanvasDocument(doc);
    expect((validated.elements[0] as any).label).toBe('Backend Gateway');
    expect((validated.elements[1] as any).isLocked).toBe(true);
    expect(validated.elements[0].style.fillStyle).toBe('hatch');
    expect(validated.elements[1].style.fillStyle).toBe('stipple');
  });
});


