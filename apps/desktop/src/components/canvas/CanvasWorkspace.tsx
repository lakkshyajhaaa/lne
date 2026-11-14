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
  Sparkles,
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
  FillStyle,
  createPdfFromJpeg,
  downloadPdf,
} from '@lne/canvas';
import { useWorkspace } from '../../context/WorkspaceContext.js';

interface TextOverlayState {
  element: TextElement | RectangleElement | EllipseElement;
  screenX: number;
  screenY: number;
  text: string;
  finish: (newText: string) => void;
}

const STROKE_COLORS = [
  { label: 'Ink', value: '#171717' },
  { label: 'Paper', value: '#F7F5F0' },
  { label: 'Coral', value: '#FF5B18' },
  { label: 'Yellow', value: '#FFCA08' },
  { label: 'Green', value: '#B6DD91' },
  { label: 'Blue', value: '#B8DDE0' },
];

const FILL_COLORS = [
  { label: 'None', value: 'none' },
  { label: 'Cream', value: '#F5ECCC' },
  { label: 'Pale Coral', value: '#FDE8E1' },
  { label: 'Soft Green', value: '#EAF5DF' },
  { label: 'Soft Blue', value: '#E8F5F6' },
  { label: 'Ink', value: '#252522' },
];

export const CanvasWorkspace: React.FC = () => {
  const { activeContent, activeFilePath, theme, updateContent, openFile, registerActiveCanvasApp } = useWorkspace();
  const containerRef = useRef<HTMLDivElement>(null);
  const appRef = useRef<CanvasApp | null>(null);

  const [activeTool, setActiveTool] = useState<CanvasToolType>('select');
  const [selectedCount, setSelectedCount] = useState<number>(0);
  const [zoomLevel, setZoomLevel] = useState<number>(100);
  const [canUndo, setCanUndo] = useState<boolean>(false);
  const [canRedo, setCanRedo] = useState<boolean>(false);
  const [gridMode, setGridMode] = useState<CanvasGridMode>('dots');
  const [textOverlay, setTextOverlay] = useState<TextOverlayState | null>(null);
  const [isExportMenuOpen, setIsExportMenuOpen] = useState<boolean>(false);
  const [exportFraming, setExportFraming] = useState<'content' | 'viewport'>('viewport');
  const [includeGrid, setIncludeGrid] = useState<boolean>(true);
  const [copyFeedback, setCopyFeedback] = useState<string | null>(null);
  const exportMenuRef = useRef<HTMLDivElement>(null);

  // Close export menu on click outside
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

  // Parse document from activeContent or create a blank one
  const getInitialDoc = useCallback((): CanvasDocument => {
    if (activeContent && activeContent.trim().startsWith('{')) {
      try {
        return deserializeCanvasDocument(activeContent);
      } catch (err) {
        console.warn('Failed to parse existing canvas JSON, creating fresh canvas:', err);
      }
    }

    return {
      version: CANVAS_SCHEMA_VERSION,
      metadata: {
        title: activeFilePath ? activeFilePath.split('/').pop()?.replace(/\.lnecanvas$/, '') || 'Canvas' : 'Canvas',
        created: Date.now(),
        modified: Date.now(),
        generator: 'ln(e) Canvas',
      },
      elements: [],
    };
  }, [activeContent, activeFilePath]);

  // Mount CanvasApp
  useEffect(() => {
    if (!containerRef.current) return;

    if (appRef.current) {
      appRef.current.destroy();
      appRef.current = null;
    }

    const doc = getInitialDoc();

    const app = new CanvasApp(containerRef.current, {
      theme: theme === 'dark' ? 'dark' : 'light',
      initialDocument: doc,
      onDocumentChange: (updatedDoc) => {
        const serialized = serializeCanvasDocument(updatedDoc);
        updateContent(serialized);
      },
      onSelectionChange: (selectedIds) => {
        setSelectedCount(selectedIds.length);
      },
      onHistoryChange: (hState) => {
        setCanUndo(hState.canUndo);
        setCanRedo(hState.canRedo);
      },
      onWikilinkClick: (targetNote) => {
        const path = targetNote.endsWith('.md') ? targetNote : `/${targetNote}.md`;
        openFile(path);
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

    return () => {
      registerActiveCanvasApp(null);
      app.destroy();
      appRef.current = null;
    };
  }, [activeFilePath, registerActiveCanvasApp]);

  // Sync theme changes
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
    background: theme === 'dark' ? '#1A1A18' : '#F7F5F0',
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
      setCopyFeedback('SVG copied to clipboard!');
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
    const bg = theme === 'dark' ? '#1A1A18' : '#FFFFFF';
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
    const bg = theme === 'dark' ? '#1A1A18' : '#FFFFFF';
    const dataUrl = await appRef.current.exportJpg({ ...getExportOptions(), background: bg, scale: 2, quality: 0.95 });
    if (!dataUrl) return;
    const pdfBytes = createPdfFromJpeg(dataUrl, getBaseExportFilename());
    downloadPdf(pdfBytes, `${getBaseExportFilename()}.pdf`);
    setIsExportMenuOpen(false);
  };

  return (
    <div className="flex-1 h-full w-full relative overflow-hidden select-none bg-lne-paper transition-colors duration-200">
      {/* 1. Canvas DOM Mount Target */}
      <div ref={containerRef} className="absolute inset-0 w-full h-full" />

      {/* 2. Playful Precision Main Floating Toolbar */}
      <div className="absolute top-4 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5 p-1.5 rounded-full bg-[#FFFFFF]/95 dark:bg-[#20201D]/95 backdrop-blur-md border border-[#171717]/10 dark:border-white/10 shadow-lg font-sans">
        {/* Brand Pill */}
        <div className="flex items-center gap-1.5 px-3 py-1 text-xs font-bold text-[#171717] dark:text-[#F7F5F0]">
          <Sparkles className="w-3.5 h-3.5 text-[#FF5B18]" />
          <span>Canvas</span>
        </div>

        <div className="h-4 w-px bg-[#171717]/10 dark:bg-white/10 mx-0.5" />

        {/* Primary Vector Tools */}
        <button
          onClick={() => handleToolSelect('select')}
          className={`p-2 rounded-full transition-all ${
            activeTool === 'select'
              ? 'bg-[#171717] text-white dark:bg-[#FFCA08] dark:text-[#171717] shadow-sm'
              : 'text-[#171717]/70 dark:text-white/70 hover:text-[#171717] dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/5'
          }`}
          title="Select & Move (V)"
        >
          <MousePointer className="w-4 h-4" />
        </button>

        <button
          onClick={() => handleToolSelect('pan')}
          className={`p-2 rounded-full transition-all ${
            activeTool === 'pan'
              ? 'bg-[#171717] text-white dark:bg-[#FFCA08] dark:text-[#171717] shadow-sm'
              : 'text-[#171717]/70 dark:text-white/70 hover:text-[#171717] dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/5'
          }`}
          title="Hand / Pan (H or Space+Drag)"
        >
          <Hand className="w-4 h-4" />
        </button>

        <button
          onClick={() => handleToolSelect('rectangle')}
          className={`p-2 rounded-full transition-all ${
            activeTool === 'rectangle'
              ? 'bg-[#171717] text-white dark:bg-[#FFCA08] dark:text-[#171717] shadow-sm'
              : 'text-[#171717]/70 dark:text-white/70 hover:text-[#171717] dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/5'
          }`}
          title="Rectangle (R)"
        >
          <Square className="w-4 h-4" />
        </button>

        <button
          onClick={() => handleToolSelect('ellipse')}
          className={`p-2 rounded-full transition-all ${
            activeTool === 'ellipse'
              ? 'bg-[#171717] text-white dark:bg-[#FFCA08] dark:text-[#171717] shadow-sm'
              : 'text-[#171717]/70 dark:text-white/70 hover:text-[#171717] dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/5'
          }`}
          title="Ellipse / Circle (O)"
        >
          <Circle className="w-4 h-4" />
        </button>

        <button
          onClick={() => handleToolSelect('line')}
          className={`p-2 rounded-full transition-all ${
            activeTool === 'line'
              ? 'bg-[#171717] text-white dark:bg-[#FFCA08] dark:text-[#171717] shadow-sm'
              : 'text-[#171717]/70 dark:text-white/70 hover:text-[#171717] dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/5'
          }`}
          title="Line (L)"
        >
          <Minus className="w-4 h-4 rotate-45" />
        </button>

        <button
          onClick={() => handleToolSelect('arrow')}
          className={`p-2 rounded-full transition-all ${
            activeTool === 'arrow'
              ? 'bg-[#171717] text-white dark:bg-[#FFCA08] dark:text-[#171717] shadow-sm'
              : 'text-[#171717]/70 dark:text-white/70 hover:text-[#171717] dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/5'
          }`}
          title="Arrow Connector (A)"
        >
          <ArrowRight className="w-4 h-4" />
        </button>

        <button
          onClick={() => handleToolSelect('pen')}
          className={`p-2 rounded-full transition-all ${
            activeTool === 'pen'
              ? 'bg-[#171717] text-white dark:bg-[#FFCA08] dark:text-[#171717] shadow-sm'
              : 'text-[#171717]/70 dark:text-white/70 hover:text-[#171717] dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/5'
          }`}
          title="Smooth Pen (P)"
        >
          <Pencil className="w-4 h-4" />
        </button>

        <button
          onClick={() => handleToolSelect('text')}
          className={`p-2 rounded-full transition-all ${
            activeTool === 'text'
              ? 'bg-[#171717] text-white dark:bg-[#FFCA08] dark:text-[#171717] shadow-sm'
              : 'text-[#171717]/70 dark:text-white/70 hover:text-[#171717] dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/5'
          }`}
          title="Text (T)"
        >
          <Type className="w-4 h-4" />
        </button>

        <button
          onClick={() => handleToolSelect('eraser')}
          className={`p-2 rounded-full transition-all ${
            activeTool === 'eraser'
              ? 'bg-[#171717] text-white dark:bg-[#FFCA08] dark:text-[#171717] shadow-sm'
              : 'text-[#171717]/70 dark:text-white/70 hover:text-[#171717] dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/5'
          }`}
          title="Eraser (E)"
        >
          <Eraser className="w-4 h-4" />
        </button>

        <button
          onClick={() => handleToolSelect('laser')}
          className={`p-2 rounded-full transition-all ${
            activeTool === 'laser'
              ? 'bg-[#171717] text-white dark:bg-[#FFCA08] dark:text-[#171717] shadow-sm'
              : 'text-[#171717]/70 dark:text-white/70 hover:text-[#171717] dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/5'
          }`}
          title="Laser Pointer Trail (K)"
        >
          <Zap className="w-4 h-4 text-[#FF5B18]" />
        </button>

        <div className="h-4 w-px bg-[#171717]/10 dark:bg-white/10 mx-0.5" />

        {/* Undo / Redo */}
        <button
          onClick={handleUndo}
          disabled={!canUndo}
          className={`p-2 rounded-full transition-all ${
            canUndo
              ? 'text-[#171717]/70 dark:text-white/70 hover:text-[#171717] dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/5'
              : 'opacity-30 cursor-not-allowed text-[#171717]/40 dark:text-white/40'
          }`}
          title="Undo (Ctrl+Z)"
        >
          <Undo2 className="w-4 h-4" />
        </button>

        <button
          onClick={handleRedo}
          disabled={!canRedo}
          className={`p-2 rounded-full transition-all ${
            canRedo
              ? 'text-[#171717]/70 dark:text-white/70 hover:text-[#171717] dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/5'
              : 'opacity-30 cursor-not-allowed text-[#171717]/40 dark:text-white/40'
          }`}
          title="Redo (Ctrl+Y or Ctrl+Shift+Z)"
        >
          <Redo2 className="w-4 h-4" />
        </button>

        {/* Selected actions */}
        {selectedCount > 0 && (
          <>
            <div className="h-4 w-px bg-[#171717]/10 dark:bg-white/10 mx-0.5" />

            <button
              onClick={handleDuplicateSelected}
              className="p-2 rounded-full text-[#171717]/70 dark:text-white/70 hover:text-[#171717] dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/5"
              title="Duplicate (Ctrl+D)"
            >
              <Copy className="w-4 h-4" />
            </button>

            <button
              onClick={handleToggleLockSelected}
              className="p-2 rounded-full text-[#171717]/70 dark:text-white/70 hover:text-[#171717] dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/5"
              title="Lock / Unlock (Ctrl+Shift+L)"
            >
              <Lock className="w-4 h-4" />
            </button>

            <button
              onClick={handleBringForward}
              className="p-2 rounded-full text-[#171717]/70 dark:text-white/70 hover:text-[#171717] dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/5"
              title="Bring Forward"
            >
              <ChevronUp className="w-4 h-4" />
            </button>

            <button
              onClick={handleSendBackward}
              className="p-2 rounded-full text-[#171717]/70 dark:text-white/70 hover:text-[#171717] dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/5"
              title="Send Backward"
            >
              <ChevronDown className="w-4 h-4" />
            </button>

            {selectedCount > 1 && (
              <button
                onClick={handleGroup}
                className="p-2 rounded-full text-[#171717]/70 dark:text-white/70 hover:text-[#171717] dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/5"
                title="Group Selected"
              >
                <Layers className="w-4 h-4" />
              </button>
            )}

            <button
              onClick={handleDeleteSelected}
              className="p-2 rounded-full text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
              title="Delete Selected Elements (Delete)"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </>
        )}
      </div>

      {/* 3. Selected Element Styling Palette (Contextual Dock on Left) */}
      {selectedCount > 0 && (
        <div className="absolute top-20 left-4 z-20 flex flex-col gap-3 p-3 rounded-2xl bg-[#FFFFFF]/95 dark:bg-[#20201D]/95 backdrop-blur-md border border-[#171717]/10 dark:border-white/10 shadow-lg text-xs font-sans animate-in fade-in duration-150">
          <div className="flex items-center gap-1.5 font-bold text-[#171717] dark:text-[#F7F5F0]">
            <Palette className="w-3.5 h-3.5 text-[#FF5B18]" />
            <span>Precision Style</span>
          </div>

          {/* Stroke Color */}
          <div>
            <div className="text-[10px] uppercase font-semibold text-[#171717]/50 dark:text-white/50 mb-1.5">
              Stroke
            </div>
            <div className="flex items-center gap-1.5">
              {STROKE_COLORS.map((c) => (
                <button
                  key={c.value}
                  onClick={() => handleStrokeColor(c.value)}
                  style={{ backgroundColor: c.value }}
                  className="w-5 h-5 rounded-full border border-black/20 hover:scale-110 transition-transform shadow-xs"
                  title={c.label}
                />
              ))}
            </div>
          </div>

          {/* Fill Color */}
          <div>
            <div className="text-[10px] uppercase font-semibold text-[#171717]/50 dark:text-white/50 mb-1.5">
              Fill
            </div>
            <div className="flex items-center gap-1.5">
              {FILL_COLORS.map((c) => (
                <button
                  key={c.value}
                  onClick={() => handleFillColor(c.value)}
                  style={{ backgroundColor: c.value === 'none' ? 'transparent' : c.value }}
                  className={`w-5 h-5 rounded-full border border-black/20 hover:scale-110 transition-transform shadow-xs ${
                    c.value === 'none' ? 'relative after:content-["/"] after:text-[10px] after:text-rose-500 after:absolute after:inset-0 after:flex after:items-center after:justify-center' : ''
                  }`}
                  title={c.label}
                />
              ))}
            </div>
          </div>

          {/* Precision Fill Style (Architectural Hatch, Stipple, Solid) */}
          <div>
            <div className="text-[10px] uppercase font-semibold text-[#171717]/50 dark:text-white/50 mb-1.5">
              Texture
            </div>
            <div className="flex items-center gap-1">
              {(['solid', 'hatch', 'stipple'] as const).map((fs) => (
                <button
                  key={fs}
                  onClick={() => handleFillStyle(fs)}
                  className="px-2.5 py-1 rounded-lg border border-[#171717]/10 dark:border-white/10 hover:bg-black/5 dark:hover:bg-white/5 capitalize text-[11px] font-medium"
                >
                  {fs}
                </button>
              ))}
            </div>
          </div>

          {/* Stroke Width */}
          <div>
            <div className="text-[10px] uppercase font-semibold text-[#171717]/50 dark:text-white/50 mb-1.5">
              Width
            </div>
            <div className="flex items-center gap-1">
              {[1, 2, 4].map((w) => (
                <button
                  key={w}
                  onClick={() => handleStrokeWidth(w)}
                  className="px-2.5 py-1 rounded-lg border border-[#171717]/10 dark:border-white/10 hover:bg-black/5 dark:hover:bg-white/5 font-mono text-[11px]"
                >
                  {w}px
                </button>
              ))}
            </div>
          </div>

          {/* Stroke Style */}
          <div>
            <div className="text-[10px] uppercase font-semibold text-[#171717]/50 dark:text-white/50 mb-1.5">
              Stroke Pattern
            </div>
            <div className="flex items-center gap-1">
              {(['solid', 'dashed', 'dotted'] as const).map((st) => (
                <button
                  key={st}
                  onClick={() => handleStrokeStyle(st)}
                  className="px-2 py-1 rounded-lg border border-[#171717]/10 dark:border-white/10 hover:bg-black/5 dark:hover:bg-white/5 capitalize text-[11px]"
                >
                  {st}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 4. Bottom-Left Navigation, Grid & Zoom Controls */}
      <div className="absolute bottom-4 left-4 z-20 flex items-center gap-1 p-1 rounded-full bg-[#FFFFFF]/90 dark:bg-[#20201D]/90 backdrop-blur-md border border-[#171717]/10 dark:border-white/10 shadow-sm text-xs font-mono">
        <button
          onClick={handleToggleGrid}
          className="p-1.5 rounded-full hover:bg-black/5 dark:hover:bg-white/5 text-[#171717]/70 dark:text-white/70 hover:text-[#171717] dark:hover:text-white transition-colors capitalize flex items-center gap-1 px-2"
          title={`Canvas Surface: ${gridMode} (Click to switch)`}
        >
          <Grid className="w-3.5 h-3.5" />
          <span className="text-[10px]">{gridMode}</span>
        </button>

        <div className="h-3 w-px bg-[#171717]/10 dark:bg-white/10 mx-0.5" />

        <button
          onClick={() => appRef.current?.zoomOut()}
          className="p-1.5 rounded-full hover:bg-black/5 dark:hover:bg-white/5 text-[#171717]/70 dark:text-white/70 hover:text-[#171717] dark:hover:text-white transition-colors"
          title="Zoom Out (Ctrl+-)"
        >
          <ZoomOut className="w-3.5 h-3.5" />
        </button>

        <span className="px-1.5 min-w-[42px] text-center font-bold text-[#171717] dark:text-[#F7F5F0]">
          {zoomLevel}%
        </span>

        <button
          onClick={() => appRef.current?.zoomIn()}
          className="p-1.5 rounded-full hover:bg-black/5 dark:hover:bg-white/5 text-[#171717]/70 dark:text-white/70 hover:text-[#171717] dark:hover:text-white transition-colors"
          title="Zoom In (Ctrl++)"
        >
          <ZoomIn className="w-3.5 h-3.5" />
        </button>

        <button
          onClick={() => appRef.current?.resetZoom()}
          className="p-1.5 rounded-full hover:bg-black/5 dark:hover:bg-white/5 text-[#171717]/70 dark:text-white/70 hover:text-[#171717] dark:hover:text-white transition-colors"
          title="Reset Zoom to 100% (Ctrl+0)"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>

        <button
          onClick={handleZoomToFit}
          className="p-1.5 rounded-full hover:bg-black/5 dark:hover:bg-white/5 text-[#171717]/70 dark:text-white/70 hover:text-[#171717] dark:hover:text-white transition-colors"
          title="Zoom to Fit All Elements (Shift+1)"
        >
          <Maximize2 className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* 5. Bottom-Right Export & Share Actions */}
      <div className="absolute bottom-4 right-4 z-20 relative">
        {copyFeedback && (
          <div className="absolute -top-9 right-0 px-3 py-1 bg-[#171717] text-white text-[11px] font-sans font-bold rounded-lg shadow-lg whitespace-nowrap animate-in fade-in">
            {copyFeedback}
          </div>
        )}

        <button
          onClick={() => setIsExportMenuOpen(!isExportMenuOpen)}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#FFFFFF]/90 dark:bg-[#20201D]/90 backdrop-blur-md border border-[#171717]/10 dark:border-white/10 shadow-sm text-xs font-medium hover:border-[#171717] dark:hover:border-white transition-all text-[#171717] dark:text-[#F7F5F0]"
          title="Export or Copy Canvas"
        >
          <Download className="w-3.5 h-3.5 text-[#FF5B18]" />
          <span>Export</span>
        </button>

        {isExportMenuOpen && (
          <div
            ref={exportMenuRef}
            className="absolute bottom-11 right-0 mb-1 w-56 rounded-2xl bg-white dark:bg-[#20201D] border border-[#171717]/10 dark:border-white/10 shadow-2xl p-1.5 flex flex-col gap-1 text-xs z-50 animate-in fade-in zoom-in-95 duration-100"
          >
            <div className="px-3 py-1 text-[10px] font-mono uppercase tracking-wider text-[#171717]/50 dark:text-white/40">
              Export Canvas (WYSIWYG)
            </div>

            {/* WYSIWYG Options Controls */}
            <div className="px-2.5 py-1.5 flex flex-col gap-1.5 bg-black/5 dark:bg-white/5 rounded-xl text-[11px] mb-0.5">
              <div className="flex items-center justify-between">
                <span className="text-[#171717]/70 dark:text-white/60 font-medium">Framing</span>
                <div className="flex items-center bg-[#FFFFFF] dark:bg-[#1A1A18] p-0.5 rounded-lg border border-[#171717]/10 dark:border-white/10">
                  <button
                    onClick={() => setExportFraming('viewport')}
                    className={`px-1.5 py-0.5 rounded text-[10px] transition-colors ${
                      exportFraming === 'viewport'
                        ? 'bg-[#FFCA08] text-[#171717] font-bold shadow-xs'
                        : 'text-[#171717]/60 dark:text-white/50 hover:text-[#171717] dark:hover:text-white'
                    }`}
                    title="Export the exact view currently visible on screen"
                  >
                    View
                  </button>
                  <button
                    onClick={() => setExportFraming('content')}
                    className={`px-1.5 py-0.5 rounded text-[10px] transition-colors ${
                      exportFraming === 'content'
                        ? 'bg-[#FFCA08] text-[#171717] font-bold shadow-xs'
                        : 'text-[#171717]/60 dark:text-white/50 hover:text-[#171717] dark:hover:text-white'
                    }`}
                    title="Fit all drawn shapes and elements"
                  >
                    All
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-[#171717]/70 dark:text-white/60 font-medium">Surface Grid</span>
                <button
                  onClick={() => setIncludeGrid(!includeGrid)}
                  className={`px-2 py-0.5 rounded text-[10px] font-semibold transition-colors ${
                    includeGrid
                      ? 'bg-[#B6DD91]/30 text-[#2E5516] dark:text-[#B6DD91]'
                      : 'bg-[#171717]/10 dark:bg-white/10 text-[#171717]/50 dark:text-white/40'
                  }`}
                  title="Toggle inclusion of dots or blueprint grid"
                >
                  {includeGrid ? 'Included' : 'None'}
                </button>
              </div>
            </div>

            <button
              onClick={handleCopySvg}
              className="flex items-center gap-2 px-3 py-2 rounded-xl text-left hover:bg-black/5 dark:hover:bg-white/5 transition-colors font-medium text-[#171717] dark:text-white"
            >
              <ClipboardCopy className="w-3.5 h-3.5 text-[#FF5B18]" />
              <span>Copy as SVG</span>
            </button>

            <div className="h-px bg-[#171717]/10 dark:bg-white/10 my-0.5" />

            <button
              onClick={handleExportSvg}
              className="flex items-center gap-2 px-3 py-2 rounded-xl text-left hover:bg-black/5 dark:hover:bg-white/5 transition-colors font-medium text-[#171717] dark:text-white"
            >
              <Download className="w-3.5 h-3.5 text-[#FF5B18]" />
              <span>Save as SVG</span>
              <span className="text-[10px] text-[#FF5B18] ml-auto font-mono">Vector</span>
            </button>

            <button
              onClick={handleExportPng}
              className="flex items-center gap-2 px-3 py-2 rounded-xl text-left hover:bg-black/5 dark:hover:bg-white/5 transition-colors font-medium text-[#171717] dark:text-white"
            >
              <Download className="w-3.5 h-3.5 text-[#FFCA08]" />
              <span>Save as PNG</span>
              <span className="text-[10px] text-[#FFCA08] ml-auto font-mono">2x HiDPI</span>
            </button>

            <button
              onClick={handleExportJpg}
              className="flex items-center gap-2 px-3 py-2 rounded-xl text-left hover:bg-black/5 dark:hover:bg-white/5 transition-colors font-medium text-[#171717] dark:text-white"
            >
              <Download className="w-3.5 h-3.5 text-[#2E7D32]" />
              <span>Save as JPG</span>
              <span className="text-[10px] text-[#2E7D32] ml-auto font-mono">Compact</span>
            </button>

            <button
              onClick={handleExportWebp}
              className="flex items-center gap-2 px-3 py-2 rounded-xl text-left hover:bg-black/5 dark:hover:bg-white/5 transition-colors font-medium text-[#171717] dark:text-white"
            >
              <Download className="w-3.5 h-3.5 text-[#1976D2]" />
              <span>Save as WebP</span>
              <span className="text-[10px] text-[#1976D2] ml-auto font-mono">Modern</span>
            </button>

            <button
              onClick={handleExportPdf}
              className="flex items-center gap-2 px-3 py-2 rounded-xl text-left hover:bg-black/5 dark:hover:bg-white/5 transition-colors font-medium text-[#171717] dark:text-white"
            >
              <FileText className="w-3.5 h-3.5 text-[#E53935]" />
              <span>Save as PDF</span>
              <span className="text-[10px] text-[#E53935] ml-auto font-mono">Document</span>
            </button>
          </div>
        )}
      </div>

      {/* 6. Text & Container Label HTML Overlay Bridge */}
      {textOverlay && (
        <div
          className="absolute z-30"
          style={{
            left: `${textOverlay.screenX}px`,
            top: `${textOverlay.screenY}px`,
          }}
        >
          <textarea
            defaultValue={textOverlay.text}
            autoFocus
            rows={2}
            className="p-2 bg-[#FFFFFF] dark:bg-[#20201D] text-[#171717] dark:text-[#F7F5F0] border-2 border-[#FF5B18] rounded-xl shadow-xl font-sans text-base outline-none resize-none min-w-[200px]"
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
