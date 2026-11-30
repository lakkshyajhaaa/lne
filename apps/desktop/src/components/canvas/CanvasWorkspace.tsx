import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  MousePointer,
  Hand,
  Square,
  Circle,
  Minus,
  ArrowRight,
  Pencil,
  Type,
  Eraser,
  Trash2,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  PenTool,
  Undo2,
  Redo2,
  Download,
  Layers,
  ChevronUp,
  ChevronDown,
  Palette,
  Copy,
  Lock,
  Grid,
  Maximize2,
  Zap,
  ClipboardCopy,
  FileText,
  AlertTriangle,
  Code2,
} from 'lucide-react';
import {
  CanvasApp,
  CanvasDocument,
  CanvasGridMode,
  CanvasThemeMode,
  CanvasToolType,
  deserializeCanvasDocument,
  serializeCanvasDocument,
  CANVAS_SCHEMA_VERSION,
  TextElement,
  RectangleElement,
  EllipseElement,
  LineElement,
  ArrowElement,
  FillStyle,
  createPdfFromJpeg,
  downloadPdf,
} from '@lne/canvas';
import { useWorkspace } from '../../context/WorkspaceContext.js';

interface TextOverlayState {
  element: TextElement | RectangleElement | EllipseElement | LineElement | ArrowElement;
  screenX: number;
  screenY: number;
  text: string;
  finish: (newText: string) => void;
}

const STROKE_COLORS = [
  { label: 'Ink', value: '#171717' },
  { label: 'Paper', value: '#F7F5F0' },
  { label: 'Coral', value: '#FF5B18' },
  { label: 'Amber', value: '#D97706' },
  { label: 'Green', value: '#16A34A' },
  { label: 'Slate', value: '#475569' },
];

const FILL_COLORS = [
  { label: 'None', value: 'none' },
  { label: 'Paper', value: '#FFFFFF' },
  { label: 'Butter', value: '#F5ECCC' },
  { label: 'Stone', value: '#E9E6DD' },
  { label: 'Mint', value: '#D4F5DD' },
  { label: 'Charcoal', value: '#262624' },
];

export const CanvasWorkspace: React.FC = () => {
  const { activeContent, activeFilePath, theme, updateContent, openFile, setViewMode, registerActiveCanvasApp } = useWorkspace();
  const containerRef = useRef<HTMLDivElement>(null);
  const appRef = useRef<CanvasApp | null>(null);
  const activeContentRef = useRef<string>(activeContent);
  const lastEmittedContentRef = useRef<string | null>(null);
  activeContentRef.current = activeContent;

  const [activeTool, setActiveTool] = useState<CanvasToolType>('select');
  const [textArrowMode, setTextArrowMode] = useState<boolean>(false);
  const [selectedCount, setSelectedCount] = useState<number>(0);
  const [selectedLinear, setSelectedLinear] = useState<{
    hasLinear: boolean;
    curve: number;
    curved: boolean;
    canEditLabel: boolean;
    hasLabel: boolean;
    fillStyle: FillStyle;
    strokeWidth: number;
    strokeStyle: 'solid' | 'dashed' | 'dotted';
  }>({
    hasLinear: false,
    curve: 0,
    curved: false,
    canEditLabel: false,
    hasLabel: false,
    fillStyle: 'solid',
    strokeWidth: 2,
    strokeStyle: 'solid',
  });
  const [zoomLevel, setZoomLevel] = useState<number>(100);
  const [canUndo, setCanUndo] = useState<boolean>(false);
  const [canRedo, setCanRedo] = useState<boolean>(false);
  const [gridMode, setGridMode] = useState<CanvasGridMode>('dots');
  const [textOverlay, setTextOverlay] = useState<TextOverlayState | null>(null);
  const [isExportMenuOpen, setIsExportMenuOpen] = useState<boolean>(false);
  const [exportFraming, setExportFraming] = useState<'content' | 'viewport'>('viewport');
  const [includeGrid, setIncludeGrid] = useState<boolean>(true);
  const [copyFeedback, setCopyFeedback] = useState<string | null>(null);
  const [parseError, setParseError] = useState<string | null>(null);
  const exportMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (exportMenuRef.current && !exportMenuRef.current.contains(e.target as Node)) {
        setIsExportMenuOpen(false);
      }
    };
    if (isExportMenuOpen) {
      document.addEventListener('mousedown', handleOutsideClick);
    }
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
    };
  }, [isExportMenuOpen]);

  const parseCanvasContent = useCallback(
    (content: string, filePath: string | null): { doc: CanvasDocument; error: string | null } => {
      const emptyDoc: CanvasDocument = {
        version: CANVAS_SCHEMA_VERSION,
        metadata: {
          title: filePath ? filePath.split('/').pop()?.replace(/\.lnecanvas$/, '') || 'Canvas' : 'Canvas',
          created: Date.now(),
          modified: Date.now(),
          generator: 'ln(e) Canvas',
        },
        elements: [],
      };

      if (!content || !content.trim()) {
        return { doc: emptyDoc, error: null };
      }

      try {
        return { doc: deserializeCanvasDocument(content), error: null };
      } catch (err) {
        return {
          doc: emptyDoc,
          error: err instanceof Error ? err.message : 'Invalid .lnecanvas JSON structure',
        };
      }
    },
    []
  );

  useEffect(() => {
    if (!containerRef.current) return;

    if (appRef.current) {
      appRef.current.destroy();
      appRef.current = null;
    }

    const { doc, error } = parseCanvasContent(activeContentRef.current, activeFilePath);
    setParseError(error);

    const syncSelectionMeta = (instance: CanvasApp) => {
      const selectedEls = instance.getSelectedElements();
      const linearEls = selectedEls.filter(
        (el): el is LineElement | ArrowElement => el.type === 'arrow' || el.type === 'line'
      );
      const firstLinear = linearEls[0];
      const singleEl = selectedEls.length === 1 ? selectedEls[0] : null;
      const canEditLabel = Boolean(
        singleEl &&
          (singleEl.type === 'rectangle' ||
            singleEl.type === 'ellipse' ||
            singleEl.type === 'arrow' ||
            singleEl.type === 'line' ||
            singleEl.type === 'text')
      );
      const hasLabel = Boolean(
        singleEl &&
          ((singleEl.type === 'text' && singleEl.text) ||
            ((singleEl as any).label && String((singleEl as any).label).trim().length > 0))
      );

      const firstEl = selectedEls[0];
      setSelectedLinear({
        hasLinear: linearEls.length > 0,
        curve: firstLinear?.curve ?? 0,
        curved: Boolean(firstLinear?.curved || Math.abs(firstLinear?.curve ?? 0) > 1e-3),
        canEditLabel,
        hasLabel,
        fillStyle: firstEl?.style?.fillStyle ?? 'solid',
        strokeWidth: firstEl?.style?.strokeWidth ?? 2,
        strokeStyle: firstEl?.style?.strokeStyle ?? 'solid',
      });
    };

    const app = new CanvasApp(containerRef.current, {
      theme: theme === 'dark' ? 'dark' : 'light',
      initialDocument: doc,
      onDocumentChange: (updatedDoc) => {
        const serialized = serializeCanvasDocument(updatedDoc);
        lastEmittedContentRef.current = serialized;
        setParseError(null);
        updateContent(serialized);
        if (appRef.current) {
          syncSelectionMeta(appRef.current);
        }
      },
      onSelectionChange: (selectedIds) => {
        setSelectedCount(selectedIds.length);
        if (appRef.current) {
          syncSelectionMeta(appRef.current);
        }
      },
      onToolChange: (tool) => {
        setActiveTool(tool);
        if (tool !== 'text') {
          setTextArrowMode(false);
        } else if (appRef.current) {
          setTextArrowMode(appRef.current.isTextArrowMode());
        }
      },
      onHistoryChange: (hState) => {
        setCanUndo(hState.canUndo);
        setCanRedo(hState.canRedo);
      },
      onWikilinkClick: (targetNote) => {
        openFile(targetNote);
      },
      onTextEditRequest: (req) => {
        setTextOverlay({
          element: req.element,
          screenX: req.screenX,
          screenY: req.screenY,
          text: req.element.text,
          finish: req.finish,
        });
      },
      onContainerLabelEditRequest: (req) => {
        setTextOverlay({
          element: req.element,
          screenX: req.screenX,
          screenY: req.screenY,
          text: (req.element as any).label || '',
          finish: req.finish,
        });
      },
    });

    app.getCamera().onChange((state) => {
      setZoomLevel(Math.round(state.zoom * 100));
    });

    appRef.current = app;
    registerActiveCanvasApp(app);

    let rafId: number | null = null;
    if (doc.elements.length > 0) {
      rafId = requestAnimationFrame(() => {
        appRef.current?.zoomToFit(1);
      });
    }

    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      registerActiveCanvasApp(null);
      app.destroy();
      appRef.current = null;
    };
  }, [activeFilePath, parseCanvasContent, registerActiveCanvasApp]);

  useEffect(() => {
    if (!appRef.current) return;
    if (lastEmittedContentRef.current !== null && activeContent === lastEmittedContentRef.current) {
      lastEmittedContentRef.current = null;
      return;
    }

    const { doc, error } = parseCanvasContent(activeContent, activeFilePath);
    if (error) {
      setParseError(error);
      return;
    }

    setParseError(null);
    appRef.current.setDocument(doc);
  }, [activeContent, activeFilePath, parseCanvasContent]);

  useEffect(() => {
    if (appRef.current) {
      appRef.current.setTheme(theme === 'dark' ? 'dark' : 'light');
    }
  }, [theme]);

  const handleToolSelect = (tool: CanvasToolType) => {
    setActiveTool(tool);
    if (appRef.current) {
      appRef.current.setTool(tool);
    }
  };

  const handleDeleteSelected = () => {
    appRef.current?.deleteSelected();
  };

  const handleDuplicateSelected = () => {
    appRef.current?.duplicateSelected();
  };

  const handleToggleLockSelected = () => {
    appRef.current?.toggleLockSelected();
  };

  const handleUndo = () => {
    appRef.current?.undo();
  };

  const handleRedo = () => {
    appRef.current?.redo();
  };

  const handleBringForward = () => {
    appRef.current?.bringForward();
  };

  const handleSendBackward = () => {
    appRef.current?.sendBackward();
  };

  const handleGroup = () => {
    appRef.current?.groupSelected();
  };

  const handleToggleGrid = () => {
    const modes: CanvasGridMode[] = ['dots', 'grid', 'clean'];
    const nextIdx = (modes.indexOf(gridMode) + 1) % modes.length;
    const nextMode = modes[nextIdx];
    setGridMode(nextMode);
    appRef.current?.setGridMode(nextMode);
  };

  const handleStrokeColor = (color: string) => {
    appRef.current?.updateSelectedStyle({ strokeColor: color });
  };

  const handleFillColor = (color: string) => {
    appRef.current?.updateSelectedStyle({ fillColor: color });
  };

  const handleFillStyle = (fillStyle: FillStyle) => {
    appRef.current?.updateSelectedStyle({ fillStyle });
  };

  const handleStrokeWidth = (width: number) => {
    appRef.current?.updateSelectedStyle({ strokeWidth: width });
  };

  const handleStrokeStyle = (style: 'solid' | 'dashed' | 'dotted') => {
    appRef.current?.updateSelectedStyle({ strokeStyle: style });
  };

  const handleZoomToFit = () => {
    appRef.current?.zoomToFit();
  };

  const getBaseExportFilename = () => {
    return activeFilePath?.split('/').pop()?.replace(/\.lnecanvas$/, '') || 'diagram';
  };

  const getExportOptions = () => ({
    theme: (theme === 'dark' ? 'dark' : 'light') as CanvasThemeMode,
    gridMode: includeGrid ? gridMode : ('clean' as CanvasGridMode),
    view: exportFraming,
    background: theme === 'dark' ? '#1c1c1a' : '#f7f5f0',
  });

  const handleExportSvg = () => {
    if (!appRef.current) return;
    const svgStr = appRef.current.exportSvg(getExportOptions());
    const blob = new Blob([svgStr], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${getBaseExportFilename()}.svg`;
    a.click();
    URL.revokeObjectURL(url);
    setIsExportMenuOpen(false);
  };

  const handleCopySvg = async () => {
    if (!appRef.current) return;
    const svgStr = appRef.current.exportSvg(getExportOptions());
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      await navigator.clipboard.writeText(svgStr);
      setCopyFeedback('SVG copied to clipboard');
      setTimeout(() => setCopyFeedback(null), 2500);
    }
    setIsExportMenuOpen(false);
  };

  const handleExportPng = async () => {
    if (!appRef.current) return;
    const dataUrl = await appRef.current.exportPng({ ...getExportOptions(), scale: 2 });
    if (!dataUrl) return;
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `${getBaseExportFilename()}.png`;
    a.click();
    setIsExportMenuOpen(false);
  };

  const handleExportJpg = async () => {
    if (!appRef.current) return;
    const bg = theme === 'dark' ? '#141415' : '#ffffff';
    const dataUrl = await appRef.current.exportJpg({ ...getExportOptions(), background: bg, scale: 2, quality: 0.95 });
    if (!dataUrl) return;
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `${getBaseExportFilename()}.jpg`;
    a.click();
    setIsExportMenuOpen(false);
  };

  const handleExportWebp = async () => {
    if (!appRef.current) return;
    const dataUrl = await appRef.current.exportWebp({ ...getExportOptions(), scale: 2, quality: 0.95 });
    if (!dataUrl) return;
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `${getBaseExportFilename()}.webp`;
    a.click();
    setIsExportMenuOpen(false);
  };

  const handleExportPdf = async () => {
    if (!appRef.current) return;
    const bg = theme === 'dark' ? '#141415' : '#ffffff';
    const dataUrl = await appRef.current.exportJpg({ ...getExportOptions(), background: bg, scale: 2, quality: 0.95 });
    if (!dataUrl) return;
    const pdfBytes = createPdfFromJpeg(dataUrl, getBaseExportFilename());
    downloadPdf(pdfBytes, `${getBaseExportFilename()}.pdf`);
    setIsExportMenuOpen(false);
  };

  const toolButtonClass = (tool: CanvasToolType) =>
    `w-8 h-8 rounded-lg flex items-center justify-center ws-transition ${
      activeTool === tool
        ? 'bg-[var(--ws-active-bg)] text-[var(--ws-active-text)]'
        : 'text-[var(--ws-text-secondary)] hover:text-[var(--ws-text-primary)] hover:bg-[var(--ws-raised)]'
    }`;

  return (
    <div className="flex-1 h-full w-full relative overflow-hidden select-none bg-[var(--ws-bg)] ws-transition">
      {/* 1. Canvas DOM Mount Target */}
      <div ref={containerRef} className="absolute inset-0 w-full h-full" />

      {/* 2. Main Floating Toolbar */}
      <div className="absolute top-3 sm:top-4 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1 p-1 rounded-xl bg-[var(--ws-surface)] border border-[var(--ws-border)] shadow-[0_4px_16px_rgba(0,0,0,0.06)] dark:shadow-none max-w-[calc(100%-1.5rem)] overflow-x-auto">
        <div className="hidden sm:flex items-center gap-1.5 px-2.5 h-8 text-xs font-medium text-[var(--ws-text-primary)] shrink-0">
          <PenTool className="w-4 h-4 text-[var(--ws-text-secondary)]" strokeWidth={1.5} />
          <span>Canvas</span>
        </div>

        <div className="hidden sm:block h-4 w-px bg-[var(--ws-border)] mx-0.5 shrink-0" />

        <button onClick={() => handleToolSelect('select')} className={toolButtonClass('select')} title="Select and move (V)">
          <MousePointer className="w-4 h-4" strokeWidth={1.5} />
        </button>
        <button onClick={() => handleToolSelect('pan')} className={toolButtonClass('pan')} title="Pan (H or Space+Drag)">
          <Hand className="w-4 h-4" strokeWidth={1.5} />
        </button>
        <button onClick={() => handleToolSelect('rectangle')} className={toolButtonClass('rectangle')} title="Rectangle (R)">
          <Square className="w-4 h-4" strokeWidth={1.5} />
        </button>
        <button onClick={() => handleToolSelect('ellipse')} className={toolButtonClass('ellipse')} title="Ellipse (O)">
          <Circle className="w-4 h-4" strokeWidth={1.5} />
        </button>
        <button onClick={() => handleToolSelect('line')} className={toolButtonClass('line')} title="Line (L)">
          <Minus className="w-4 h-4 rotate-45" strokeWidth={1.5} />
        </button>
        <button onClick={() => handleToolSelect('arrow')} className={toolButtonClass('arrow')} title="Arrow (A)">
          <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
        </button>
        <button onClick={() => handleToolSelect('pen')} className={toolButtonClass('pen')} title="Pen (P)">
          <Pencil className="w-4 h-4" strokeWidth={1.5} />
        </button>
        <button onClick={() => handleToolSelect('text')} className={toolButtonClass('text')} title="Text (T)">
          <Type className="w-4 h-4" strokeWidth={1.5} />
        </button>
        <button onClick={() => handleToolSelect('eraser')} className={toolButtonClass('eraser')} title="Eraser (E)">
          <Eraser className="w-4 h-4" strokeWidth={1.5} />
        </button>
        <button onClick={() => handleToolSelect('laser')} className={toolButtonClass('laser')} title="Laser pointer (K)">
          <Zap className="w-4 h-4" strokeWidth={1.5} />
        </button>

        <div className="h-4 w-px bg-[var(--ws-border)] mx-0.5" />

        <button
          onClick={handleUndo}
          disabled={!canUndo}
          className={`w-8 h-8 rounded-lg flex items-center justify-center ws-transition ${
            canUndo
              ? 'text-[var(--ws-text-secondary)] hover:text-[var(--ws-text-primary)] hover:bg-[var(--ws-raised)]'
              : 'opacity-30 cursor-not-allowed text-[var(--ws-text-muted)]'
          }`}
          title="Undo (Ctrl+Z)"
        >
          <Undo2 className="w-4 h-4" strokeWidth={1.5} />
        </button>

        <button
          onClick={handleRedo}
          disabled={!canRedo}
          className={`w-8 h-8 rounded-lg flex items-center justify-center ws-transition ${
            canRedo
              ? 'text-[var(--ws-text-secondary)] hover:text-[var(--ws-text-primary)] hover:bg-[var(--ws-raised)]'
              : 'opacity-30 cursor-not-allowed text-[var(--ws-text-muted)]'
          }`}
          title="Redo (Ctrl+Shift+Z)"
        >
          <Redo2 className="w-4 h-4" strokeWidth={1.5} />
        </button>

        {selectedCount > 0 && (
          <>
            <div className="h-4 w-px bg-[var(--ws-border)] mx-0.5" />

            <button
              onClick={handleDuplicateSelected}
              className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--ws-text-secondary)] hover:text-[var(--ws-text-primary)] hover:bg-[var(--ws-raised)] ws-transition"
              title="Duplicate (Ctrl+D)"
            >
              <Copy className="w-4 h-4" strokeWidth={1.5} />
            </button>

            <button
              onClick={handleToggleLockSelected}
              className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--ws-text-secondary)] hover:text-[var(--ws-text-primary)] hover:bg-[var(--ws-raised)] ws-transition"
              title="Lock or unlock"
            >
              <Lock className="w-4 h-4" strokeWidth={1.5} />
            </button>

            <button
              onClick={handleBringForward}
              className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--ws-text-secondary)] hover:text-[var(--ws-text-primary)] hover:bg-[var(--ws-raised)] ws-transition"
              title="Bring forward"
            >
              <ChevronUp className="w-4 h-4" strokeWidth={1.5} />
            </button>

            <button
              onClick={handleSendBackward}
              className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--ws-text-secondary)] hover:text-[var(--ws-text-primary)] hover:bg-[var(--ws-raised)] ws-transition"
              title="Send backward"
            >
              <ChevronDown className="w-4 h-4" strokeWidth={1.5} />
            </button>

            {selectedCount > 1 && (
              <button
                onClick={handleGroup}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--ws-text-secondary)] hover:text-[var(--ws-text-primary)] hover:bg-[var(--ws-raised)] ws-transition"
                title="Group selected"
              >
                <Layers className="w-4 h-4" strokeWidth={1.5} />
              </button>
            )}

        <button
          onClick={handleDeleteSelected}
              className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--ws-negative)] hover:bg-rose-500/10 ws-transition"
              title="Delete selected"
            >
              <Trash2 className="w-4 h-4" strokeWidth={1.5} />
            </button>
          </>
        )}
      </div>

      {/* 2b. Contextual Text Options Bar (Free Text vs Write on Arrow) */}
      {activeTool === 'text' && (
        <div className="absolute top-14 sm:top-[62px] left-1/2 -translate-x-1/2 z-20 flex items-center gap-1 p-1 rounded-xl bg-[var(--ws-surface)] border border-[var(--ws-border)] shadow-[0_4px_14px_rgba(0,0,0,0.06)] dark:shadow-none text-xs max-w-[calc(100%-1.5rem)]">
          <button
            onClick={() => {
              setTextArrowMode(false);
              appRef.current?.setTextArrowMode(false);
            }}
            className={`px-2.5 py-1 rounded-lg font-medium flex items-center gap-1.5 ws-transition ${
              !textArrowMode
                ? 'bg-[var(--ws-active-bg)] text-[var(--ws-active-text)]'
                : 'text-[var(--ws-text-secondary)] hover:text-[var(--ws-text-primary)] hover:bg-[var(--ws-raised)]'
            }`}
            title="Click canvas to add standalone text, or click any arrow/shape"
          >
            <Type className="w-3.5 h-3.5" strokeWidth={1.5} />
            <span>Free text</span>
          </button>

          <button
            onClick={() => {
              const opened = appRef.current?.startWriteOnArrow();
              if (!opened) {
                setTextArrowMode(true);
              }
            }}
            className={`px-2.5 py-1 rounded-lg font-medium flex items-center gap-1.5 ws-transition ${
              textArrowMode
                ? 'bg-[var(--ws-active-bg)] text-[var(--ws-active-text)]'
                : 'text-[var(--ws-text-secondary)] hover:text-[var(--ws-text-primary)] hover:bg-[var(--ws-raised)]'
            }`}
            title="Click any arrow or line to write curved label text along its path"
          >
            <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.5} />
            <span>Write on arrow</span>
          </button>

          <span className="hidden md:inline px-2 text-[11px] text-[var(--ws-text-muted)]">
            {textArrowMode ? 'Click any arrow' : 'Click canvas or any arrow'}
          </span>
        </div>
      )}

      {/* 3. Selected Element Styling Dock */}
      {selectedCount > 0 && (
        <div className="absolute top-16 sm:top-20 left-3 sm:left-4 z-20 flex flex-col gap-3 p-3 rounded-xl bg-[var(--ws-surface)] border border-[var(--ws-border)] shadow-[0_8px_24px_rgba(0,0,0,0.08)] dark:shadow-none text-xs max-h-[calc(100%-8.5rem)] overflow-y-auto">
          <div className="flex items-center gap-2 font-medium text-[var(--ws-text-primary)]">
            <Palette className="w-4 h-4 text-[var(--ws-text-secondary)]" strokeWidth={1.5} />
            <span>Style</span>
          </div>

          <div>
            <div className="text-xs text-[var(--ws-text-muted)] mb-1.5">Stroke</div>
            <div className="flex items-center gap-1.5">
              {STROKE_COLORS.map((c) => (
                <button
                  key={c.value}
                  onClick={() => handleStrokeColor(c.value)}
                  style={{ backgroundColor: c.value }}
                  className="w-5 h-5 rounded-md border border-[var(--ws-border-strong)] ws-transition active:scale-95"
                  title={c.label}
                />
              ))}
            </div>
          </div>

          <div>
            <div className="text-xs text-[var(--ws-text-muted)] mb-1.5">Fill</div>
            <div className="flex items-center gap-1.5">
              {FILL_COLORS.map((c) => (
                <button
                  key={c.value}
                  onClick={() => handleFillColor(c.value)}
                  style={{ backgroundColor: c.value === 'none' ? 'transparent' : c.value }}
                  className={`w-5 h-5 rounded-md border border-[var(--ws-border-strong)] ws-transition active:scale-95 ${
                    c.value === 'none'
                      ? 'relative after:content-["/"] after:text-[10px] after:text-[var(--ws-negative)] after:absolute after:inset-0 after:flex after:items-center after:justify-center'
                      : ''
                  }`}
                  title={c.label}
                />
              ))}
            </div>
          </div>

          <div>
            <div className="text-xs text-[var(--ws-text-muted)] mb-1.5">Texture</div>
            <div className="flex items-center gap-1">
              {(['solid', 'hatch', 'stipple'] as const).map((fs) => (
                <button
                  key={fs}
                  onClick={() => handleFillStyle(fs)}
                  className={`px-2 py-1 rounded-md border capitalize text-xs ws-transition ${
                    selectedLinear.fillStyle === fs
                      ? 'bg-[var(--ws-raised)] border-[var(--ws-border-strong)] font-medium text-[var(--ws-text-primary)]'
                      : 'border-[var(--ws-border)] hover:bg-[var(--ws-raised)] text-[var(--ws-text-secondary)]'
                  }`}
                >
                  {fs}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="text-xs text-[var(--ws-text-muted)] mb-1.5">Width</div>
            <div className="flex items-center gap-1">
              {[1, 2, 4].map((w) => (
                <button
                  key={w}
                  onClick={() => handleStrokeWidth(w)}
                  className={`px-2 py-1 rounded-md border font-mono text-xs tabular-nums ws-transition ${
                    selectedLinear.strokeWidth === w
                      ? 'bg-[var(--ws-raised)] border-[var(--ws-border-strong)] font-medium text-[var(--ws-text-primary)]'
                      : 'border-[var(--ws-border)] hover:bg-[var(--ws-raised)] text-[var(--ws-text-secondary)]'
                  }`}
                >
                  {w}px
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="text-xs text-[var(--ws-text-muted)] mb-1.5">Stroke pattern</div>
            <div className="flex items-center gap-1">
              {(['solid', 'dashed', 'dotted'] as const).map((st) => (
                <button
                  key={st}
                  onClick={() => handleStrokeStyle(st)}
                  className={`px-2 py-1 rounded-md border capitalize text-xs ws-transition ${
                    selectedLinear.strokeStyle === st
                      ? 'bg-[var(--ws-raised)] border-[var(--ws-border-strong)] font-medium text-[var(--ws-text-primary)]'
                      : 'border-[var(--ws-border)] hover:bg-[var(--ws-raised)] text-[var(--ws-text-secondary)]'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          {selectedLinear.hasLinear && (
            <div className="pt-2 border-t border-[var(--ws-border)] flex flex-col gap-2">
              <div className="text-xs text-[var(--ws-text-muted)]">Arrow path</div>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => appRef.current?.setSelectedArrowCurved(false)}
                  className={`flex-1 px-2 py-1 rounded-md border text-xs ws-transition ${
                    !selectedLinear.curved
                      ? 'bg-[var(--ws-raised)] border-[var(--ws-border-strong)] font-medium text-[var(--ws-text-primary)]'
                      : 'border-[var(--ws-border)] hover:bg-[var(--ws-raised)] text-[var(--ws-text-secondary)]'
                  }`}
                >
                  Straight
                </button>
                <button
                  onClick={() => appRef.current?.setSelectedArrowCurved(true)}
                  className={`flex-1 px-2 py-1 rounded-md border text-xs ws-transition ${
                    selectedLinear.curved
                      ? 'bg-[var(--ws-raised)] border-[var(--ws-border-strong)] font-medium text-[var(--ws-text-primary)]'
                      : 'border-[var(--ws-border)] hover:bg-[var(--ws-raised)] text-[var(--ws-text-secondary)]'
                  }`}
                >
                  Curved
                </button>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="range"
                  min={-120}
                  max={120}
                  step={2}
                  value={selectedLinear.curve}
                  onChange={(e) => appRef.current?.setSelectedArrowCurve(Number(e.target.value))}
                  aria-label="Arrow curve bend"
                  className="w-28 accent-[var(--ws-accent)] cursor-pointer"
                />
                <span className="font-mono text-[11px] text-[var(--ws-text-muted)] tabular-nums w-9 text-right">
                  {selectedLinear.curve}
                </span>
              </div>
            </div>
          )}

          {selectedLinear.canEditLabel && (
            <div className="pt-2 border-t border-[var(--ws-border)]">
              <button
                onClick={() => appRef.current?.editSelectedLabel()}
                className="w-full px-2.5 py-1.5 rounded-md border border-[var(--ws-border)] hover:border-[var(--ws-border-strong)] hover:bg-[var(--ws-raised)] text-xs font-medium text-[var(--ws-text-primary)] flex items-center justify-center gap-1.5 ws-transition"
                title="Double-click any arrow or shape to write on it"
              >
                <Type className="w-3.5 h-3.5 text-[var(--ws-text-secondary)]" strokeWidth={1.5} />
                <span>
                  {selectedLinear.hasLabel
                    ? 'Edit label'
                    : selectedLinear.hasLinear
                    ? 'Write on arrow'
                    : 'Add label'}
                </span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* 4. Bottom-Left Navigation, Grid & Zoom Controls */}
      <div className="absolute bottom-3 left-3 sm:bottom-4 sm:left-4 z-20 flex items-center gap-1 p-1 rounded-xl bg-[var(--ws-surface)] border border-[var(--ws-border)] text-xs font-mono">
        <button
          onClick={handleToggleGrid}
          className="h-7 px-2 rounded-lg hover:bg-[var(--ws-raised)] text-[var(--ws-text-secondary)] hover:text-[var(--ws-text-primary)] ws-transition capitalize flex items-center gap-1.5"
          title={`Canvas grid: ${gridMode}`}
        >
          <Grid className="w-4 h-4" strokeWidth={1.5} />
          <span className="hidden sm:inline text-xs font-sans">{gridMode}</span>
        </button>

        <div className="h-4 w-px bg-[var(--ws-border)] mx-0.5" />

        <button
          onClick={() => appRef.current?.zoomOut()}
          className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-[var(--ws-raised)] text-[var(--ws-text-secondary)] hover:text-[var(--ws-text-primary)] ws-transition"
          title="Zoom out"
        >
          <ZoomOut className="w-4 h-4" strokeWidth={1.5} />
        </button>

        <span className="px-1.5 min-w-[44px] text-center font-medium text-[var(--ws-text-primary)] tabular-nums">
          {zoomLevel}%
        </span>

        <button
          onClick={() => appRef.current?.zoomIn()}
          className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-[var(--ws-raised)] text-[var(--ws-text-secondary)] hover:text-[var(--ws-text-primary)] ws-transition"
          title="Zoom in"
        >
          <ZoomIn className="w-4 h-4" strokeWidth={1.5} />
        </button>

        <button
          onClick={() => appRef.current?.resetZoom()}
          className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-[var(--ws-raised)] text-[var(--ws-text-secondary)] hover:text-[var(--ws-text-primary)] ws-transition"
          title="Reset zoom to 100%"
        >
          <RotateCcw className="w-4 h-4" strokeWidth={1.5} />
        </button>

        <button
          onClick={handleZoomToFit}
          className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-[var(--ws-raised)] text-[var(--ws-text-secondary)] hover:text-[var(--ws-text-primary)] ws-transition"
          title="Fit all elements"
        >
          <Maximize2 className="w-4 h-4" strokeWidth={1.5} />
        </button>
      </div>

      {/* 5. Bottom-Right Export Menu */}
      <div className="absolute bottom-3 right-3 sm:bottom-4 sm:right-4 z-20">
        {copyFeedback && (
          <div className="absolute -top-9 right-0 px-3 py-1 bg-[var(--ws-text-primary)] text-[var(--ws-bg-deep)] text-xs font-medium rounded-lg whitespace-nowrap">
            {copyFeedback}
          </div>
        )}

        <button
          onClick={() => setIsExportMenuOpen(!isExportMenuOpen)}
          className="h-8 flex items-center gap-1.5 px-3 rounded-lg bg-[var(--ws-surface)] border border-[var(--ws-border)] hover:border-[var(--ws-border-strong)] text-xs font-medium text-[var(--ws-text-primary)] ws-transition"
          title="Export canvas"
        >
          <Download className="w-4 h-4 text-[var(--ws-text-secondary)]" strokeWidth={1.5} />
          <span>Export</span>
        </button>

        {isExportMenuOpen && (
          <div
            ref={exportMenuRef}
            className="absolute bottom-10 right-0 w-56 rounded-xl bg-[var(--ws-surface)] border border-[var(--ws-border-strong)] shadow-[0_8px_24px_rgba(0,0,0,0.12)] dark:shadow-[0_12px_32px_rgba(0,0,0,0.45)] p-1.5 flex flex-col gap-0.5 text-xs z-50"
          >
            <div className="px-2.5 py-1.5 text-xs text-[var(--ws-text-muted)] font-medium">
              Export canvas
            </div>

            <div className="px-2.5 py-2 flex flex-col gap-2 bg-[var(--ws-bg)] rounded-lg border border-[var(--ws-border)] mb-1">
              <div className="flex items-center justify-between">
                <span className="text-[var(--ws-text-secondary)]">Framing</span>
                <div className="flex items-center bg-[var(--ws-surface)] p-0.5 rounded-md border border-[var(--ws-border)]">
                  <button
                    onClick={() => setExportFraming('viewport')}
                    className={`px-2 py-0.5 rounded text-[11px] ws-transition ${
                      exportFraming === 'viewport'
                        ? 'bg-[var(--ws-text-primary)] text-[var(--ws-bg-deep)] font-medium'
                        : 'text-[var(--ws-text-muted)] hover:text-[var(--ws-text-primary)]'
                    }`}
                  >
                    View
                  </button>
                  <button
                    onClick={() => setExportFraming('content')}
                    className={`px-2 py-0.5 rounded text-[11px] ws-transition ${
                      exportFraming === 'content'
                        ? 'bg-[var(--ws-text-primary)] text-[var(--ws-bg-deep)] font-medium'
                        : 'text-[var(--ws-text-muted)] hover:text-[var(--ws-text-primary)]'
                    }`}
                  >
                    All
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-[var(--ws-text-secondary)]">Surface grid</span>
                <button
                  onClick={() => setIncludeGrid(!includeGrid)}
                  className={`px-2 py-0.5 rounded text-[11px] font-medium ws-transition ${
                    includeGrid
                      ? 'bg-[var(--ws-text-primary)] text-[var(--ws-bg-deep)]'
                      : 'bg-[var(--ws-raised)] text-[var(--ws-text-muted)]'
                  }`}
                >
                  {includeGrid ? 'Included' : 'None'}
                </button>
              </div>
            </div>

            <button
              onClick={handleCopySvg}
              className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-left hover:bg-[var(--ws-raised)] text-[var(--ws-text-primary)] ws-transition"
            >
              <ClipboardCopy className="w-4 h-4 text-[var(--ws-text-secondary)]" strokeWidth={1.5} />
              <span>Copy as SVG</span>
            </button>

            <div className="h-px bg-[var(--ws-border)] my-1" />

            <button
              onClick={handleExportSvg}
              className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-left hover:bg-[var(--ws-raised)] text-[var(--ws-text-primary)] ws-transition"
            >
              <Download className="w-4 h-4 text-[var(--ws-text-secondary)]" strokeWidth={1.5} />
              <span>Save as SVG</span>
              <span className="text-[11px] text-[var(--ws-text-muted)] ml-auto font-mono">SVG</span>
            </button>

            <button
              onClick={handleExportPng}
              className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-left hover:bg-[var(--ws-raised)] text-[var(--ws-text-primary)] ws-transition"
            >
              <Download className="w-4 h-4 text-[var(--ws-text-secondary)]" strokeWidth={1.5} />
              <span>Save as PNG</span>
              <span className="text-[11px] text-[var(--ws-text-muted)] ml-auto font-mono">2x</span>
            </button>

            <button
              onClick={handleExportJpg}
              className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-left hover:bg-[var(--ws-raised)] text-[var(--ws-text-primary)] ws-transition"
            >
              <Download className="w-4 h-4 text-[var(--ws-text-secondary)]" strokeWidth={1.5} />
              <span>Save as JPG</span>
              <span className="text-[11px] text-[var(--ws-text-muted)] ml-auto font-mono">JPG</span>
            </button>

            <button
              onClick={handleExportWebp}
              className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-left hover:bg-[var(--ws-raised)] text-[var(--ws-text-primary)] ws-transition"
            >
              <Download className="w-4 h-4 text-[var(--ws-text-secondary)]" strokeWidth={1.5} />
              <span>Save as WebP</span>
              <span className="text-[11px] text-[var(--ws-text-muted)] ml-auto font-mono">WebP</span>
            </button>

            <button
              onClick={handleExportPdf}
              className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-left hover:bg-[var(--ws-raised)] text-[var(--ws-text-primary)] ws-transition"
            >
              <FileText className="w-4 h-4 text-[var(--ws-text-secondary)]" strokeWidth={1.5} />
              <span>Save as PDF</span>
              <span className="text-[11px] text-[var(--ws-text-muted)] ml-auto font-mono">PDF</span>
            </button>
          </div>
        )}
      </div>

      {/* Parse Error Banner (Non-destructive for .lnecanvas JSON) */}
      {parseError && (
        <div
          role="alert"
          className="absolute top-16 left-1/2 -translate-x-1/2 z-30 max-w-lg w-[calc(100%-2rem)] rounded-xl border border-[var(--ws-danger)] bg-[var(--ws-surface)] p-3.5 shadow-lg flex items-start gap-3"
        >
          <AlertTriangle className="w-4 h-4 text-[var(--ws-danger)] shrink-0 mt-0.5" strokeWidth={1.75} />
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold text-[var(--ws-text-primary)]">
              Invalid .lnecanvas JSON
            </p>
            <p className="text-[11px] text-[var(--ws-text-secondary)] font-mono mt-0.5 break-words">
              {parseError}
            </p>
          </div>
          <button
            onClick={() => setViewMode('edit')}
            className="h-7 px-2.5 rounded-lg bg-[var(--ws-raised)] hover:bg-[var(--ws-border)] border border-[var(--ws-border)] text-xs font-medium text-[var(--ws-text-primary)] flex items-center gap-1.5 shrink-0 ws-transition"
          >
            <Code2 className="w-3.5 h-3.5" strokeWidth={1.5} />
            <span>Source</span>
          </button>
        </div>
      )}

      {/* 6. Text Overlay */}
      {textOverlay && (
        <div
          className="absolute z-30"
          style={{
            left: `${textOverlay.screenX}px`,
            top: `${textOverlay.screenY}px`,
          }}
          onPointerDown={(e) => e.stopPropagation()}
        >
          <textarea
            key={textOverlay.element.id}
            defaultValue={textOverlay.text}
            placeholder="Type here..."
            autoFocus
            rows={2}
            className="p-2 bg-[var(--ws-surface)] text-[var(--ws-text-primary)] border border-[var(--ws-accent)] rounded-lg font-sans text-sm outline-none resize-none min-w-[200px]"
            onBlur={(e) => {
              textOverlay.finish(e.target.value);
              setTextOverlay(null);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                textOverlay.finish(e.currentTarget.value);
                setTextOverlay(null);
              } else if (e.key === 'Escape') {
                setTextOverlay(null);
              }
            }}
          />
        </div>
      )}
    </div>
  );
};
