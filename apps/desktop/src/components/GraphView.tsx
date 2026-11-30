import React, { useEffect, useRef, useState } from 'react';
import { Network, ZoomIn, ZoomOut, RotateCcw, Search, X } from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext.js';

interface SimNode {
  id: string;
  label: string;
  path: string;
  type: 'note' | 'tag' | 'orphan';
  linkCount: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  isDragging?: boolean;
}

interface SimEdge {
  source: string;
  target: string;
}

export const GraphView: React.FC = () => {
  const { graphData, openFile, setViewMode } = useWorkspace();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const sizeRef = useRef<{ width: number; height: number }>({ width: 800, height: 600 });

  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [filterTerm, setFilterTerm] = useState('');
  const [draggedNode, setDraggedNode] = useState<SimNode | null>(null);
  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState({ x: 0, y: 0 });
  const didDragRef = useRef(false);

  const nodesRef = useRef<SimNode[]>([]);
  const edgesRef = useRef<SimEdge[]>([]);

  // Dynamically match canvas size to container across all viewports
  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const updateSize = () => {
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      sizeRef.current = { width: rect.width, height: rect.height };
      canvas.width = Math.floor(rect.width * dpr);
      canvas.height = Math.floor(rect.height * dpr);
    };

    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(container);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const { width, height } = sizeRef.current;
    const existingMap = new Map(nodesRef.current.map((n) => [n.id, n]));

    nodesRef.current = graphData.nodes.map((n, i) => {
      const existing = existingMap.get(n.id);
      if (existing) {
        return {
          ...existing,
          label: n.label,
          type: n.type,
          linkCount: n.linkCount,
          radius: n.type === 'orphan' ? 7 : Math.min(10 + n.linkCount * 2.5, 22),
        };
      }

      const angle = (i / Math.max(graphData.nodes.length, 1)) * 2 * Math.PI;
      const radius = Math.min(width, height) * 0.22 + Math.random() * 60;
      return {
        id: n.id,
        label: n.label,
        path: n.path,
        type: n.type,
        linkCount: n.linkCount,
        x: width / 2 + radius * Math.cos(angle),
        y: height / 2 + radius * Math.sin(angle),
        vx: (Math.random() - 0.5) * 2,
        vy: (Math.random() - 0.5) * 2,
        radius: n.type === 'orphan' ? 7 : Math.min(10 + n.linkCount * 2.5, 22),
      };
    });

    edgesRef.current = graphData.edges.map((e) => ({
      source: e.source,
      target: e.target,
    }));
  }, [graphData]);

  useEffect(() => {
    let animId: number;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const step = () => {
      const { width, height } = sizeRef.current;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const centerX = width / 2;
      const centerY = height / 2;
      const nodes = nodesRef.current;
      const edges = edgesRef.current;
      const nodeMap = new Map(nodes.map((n) => [n.id, n]));

      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const n1 = nodes[i];
          const n2 = nodes[j];
          let dx = n2.x - n1.x;
          let dy = n2.y - n1.y;
          let dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 1) {
            dist = 1;
            dx = Math.random() - 0.5;
            dy = Math.random() - 0.5;
          }

          const force = 1800 / (dist * dist);
          const fx = (dx / dist) * force;
          const fy = (dy / dist) * force;

          if (!n1.isDragging) {
            n1.vx -= fx;
            n1.vy -= fy;
          }
          if (!n2.isDragging) {
            n2.vx += fx;
            n2.vy += fy;
          }
        }
      }

      const targetDist = Math.min(110, Math.max(70, Math.min(width, height) * 0.18));
      const springK = 0.04;
      for (const e of edges) {
        const source = nodeMap.get(e.source);
        const target = nodeMap.get(e.target);
        if (source && target) {
          const dx = target.x - source.x;
          const dy = target.y - source.y;
          const dist = Math.sqrt(dx * dx + dy * dy) || 1;
          const displacement = dist - targetDist;
          const force = displacement * springK;
          const fx = (dx / dist) * force;
          const fy = (dy / dist) * force;

          if (!source.isDragging) {
            source.vx += fx;
            source.vy += fy;
          }
          if (!target.isDragging) {
            target.vx -= fx;
            target.vy -= fy;
          }
        }
      }

      for (const n of nodes) {
        if (!n.isDragging) {
          const cdx = centerX - n.x;
          const cdy = centerY - n.y;
          n.vx += cdx * 0.003;
          n.vy += cdy * 0.003;

          n.vx *= 0.88;
          n.vy *= 0.88;

          n.x += n.vx;
          n.y += n.vy;
        }
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);
      ctx.save();
      ctx.translate(pan.x, pan.y);
      ctx.scale(zoom, zoom);

      const isDark = document.documentElement.classList.contains('dark');
      const edgeStroke = isDark ? 'rgba(237, 237, 237, 0.16)' : 'rgba(23, 23, 23, 0.14)';
      const labelColor = isDark ? 'rgba(237, 237, 237, ' : 'rgba(23, 23, 23, ';

      for (const e of edges) {
        const source = nodeMap.get(e.source);
        const target = nodeMap.get(e.target);
        if (source && target) {
          ctx.beginPath();
          ctx.moveTo(source.x, source.y);
          ctx.lineTo(target.x, target.y);
          ctx.strokeStyle = edgeStroke;
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
      }

      for (const n of nodes) {
        const isMatched = !filterTerm || n.label.toLowerCase().includes(filterTerm.toLowerCase());
        const alpha = isMatched ? 1 : 0.2;

        ctx.beginPath();
        ctx.arc(n.x, n.y, n.radius, 0, Math.PI * 2);

        if (n.type === 'orphan') {
          ctx.fillStyle = isDark ? `rgba(255, 202, 8, ${alpha * 0.95})` : `rgba(217, 119, 6, ${alpha * 0.92})`;
          ctx.strokeStyle = isDark ? `rgba(247, 245, 240, ${alpha * 0.25})` : `rgba(23, 23, 23, ${alpha * 0.25})`;
        } else if (n.type === 'tag') {
          ctx.fillStyle = isDark ? `rgba(182, 221, 145, ${alpha * 0.95})` : `rgba(101, 163, 13, ${alpha * 0.9})`;
          ctx.strokeStyle = isDark ? `rgba(182, 221, 145, ${alpha * 0.35})` : `rgba(23, 23, 23, ${alpha * 0.25})`;
        } else {
          ctx.fillStyle = isDark ? `rgba(244, 123, 88, ${alpha * 0.95})` : `rgba(255, 91, 24, ${alpha * 0.92})`;
          ctx.strokeStyle = isDark ? `rgba(244, 123, 88, ${alpha * 0.35})` : `rgba(23, 23, 23, ${alpha * 0.25})`;
        }
        ctx.lineWidth = 1.5;
        ctx.fill();
        ctx.stroke();

        ctx.font = '500 12px "Manrope", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = `${labelColor}${alpha})`;
        ctx.fillText(n.label, n.x, n.y + n.radius + 16);
      }

      ctx.restore();
      animId = requestAnimationFrame(step);
    };

    animId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(animId);
  }, [pan, zoom, filterTerm]);

  const getCanvasCoords = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = canvasRef.current!.getBoundingClientRect();
    const clientX = e.clientX - rect.left;
    const clientY = e.clientY - rect.top;
    return {
      x: (clientX - pan.x) / zoom,
      y: (clientY - pan.y) / zoom,
      rawX: e.clientX,
      rawY: e.clientY,
    };
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const { x, y, rawX, rawY } = getCanvasCoords(e);
    didDragRef.current = false;

    for (const n of nodesRef.current) {
      const dx = x - n.x;
      const dy = y - n.y;
      if (Math.sqrt(dx * dx + dy * dy) <= n.radius + 6) {
        n.isDragging = true;
        setDraggedNode(n);
        return;
      }
    }

    setIsPanning(true);
    setPanStart({ x: rawX - pan.x, y: rawY - pan.y });
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (draggedNode) {
      didDragRef.current = true;
      const { x, y } = getCanvasCoords(e);
      draggedNode.x = x;
      draggedNode.y = y;
      draggedNode.vx = 0;
      draggedNode.vy = 0;
    } else if (isPanning) {
      didDragRef.current = true;
      setPan({
        x: e.clientX - panStart.x,
        y: e.clientY - panStart.y,
      });
    }
  };

  const handleMouseUp = () => {
    if (draggedNode) {
      draggedNode.isDragging = false;
      setDraggedNode(null);
    }
    setIsPanning(false);
  };

  const handleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (didDragRef.current) return;
    const { x, y } = getCanvasCoords(e);
    for (const n of nodesRef.current) {
      const dx = x - n.x;
      const dy = y - n.y;
      if (Math.sqrt(dx * dx + dy * dy) <= n.radius + 6) {
        if (n.type === 'tag') {
          // Tags open search filtered to that tag instead of failing to open as a file
          return;
        }
        openFile(n.path);
        const saved = typeof window !== 'undefined' ? localStorage.getItem('lne_document_mode_preference') : null;
        setViewMode(saved === 'edit' || saved === 'split' || saved === 'preview' ? saved : 'preview');
        break;
      }
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.1 : 0.9;
    setZoom((prev) => Math.max(0.3, Math.min(prev * factor, 3)));
  };

  const resetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  return (
    <div className="flex-1 h-full bg-[var(--ws-bg)] flex flex-col overflow-hidden select-none relative ws-transition">
      {/* Top Toolbar */}
      <div className="absolute top-3 left-3 right-3 sm:top-4 sm:left-4 sm:right-4 z-10 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        <div className="flex items-center gap-2 bg-[var(--ws-surface)] p-1.5 rounded-xl border border-[var(--ws-border)] pointer-events-auto">
          <div className="hidden sm:flex items-center gap-2 px-2 py-1 text-xs font-medium text-[var(--ws-text-primary)]">
            <Network className="w-4 h-4 text-[var(--ws-text-secondary)]" strokeWidth={1.5} />
            <span>Knowledge graph</span>
          </div>

          <div className="hidden sm:block h-4 w-px bg-[var(--ws-border)]" />

          <div className="relative">
            <input
              type="text"
              placeholder="Filter nodes"
              value={filterTerm}
              onChange={(e) => setFilterTerm(e.target.value)}
              className="w-36 sm:w-48 h-7 bg-[var(--ws-bg)] border border-[var(--ws-border)] focus:border-[var(--ws-accent)] rounded-lg pr-2.5 text-xs text-[var(--ws-text-primary)] outline-none pl-7 font-mono"
            />
            <Search className="w-3.5 h-3.5 text-[var(--ws-text-muted)] absolute left-2 top-1.5" strokeWidth={1.5} />
          </div>
        </div>

        <div className="flex items-center gap-1 bg-[var(--ws-surface)] p-1.5 rounded-xl border border-[var(--ws-border)] pointer-events-auto text-xs">
          <div className="hidden md:flex items-center gap-3 text-xs text-[var(--ws-text-muted)] px-2">
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#FF5B18] dark:bg-[#F47B58]" /> Connected
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#D97706] dark:bg-[#FFCA08]" /> Orphan
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#65A30D] dark:bg-[#B6DD91]" /> Tag
            </span>
          </div>

          <button
            onClick={() => setZoom((z) => Math.min(z * 1.2, 3))}
            className="w-7 h-7 flex items-center justify-center hover:bg-[var(--ws-raised)] rounded-lg text-[var(--ws-text-secondary)] hover:text-[var(--ws-text-primary)] ws-transition"
            title="Zoom in"
          >
            <ZoomIn className="w-4 h-4" strokeWidth={1.5} />
          </button>
          <button
            onClick={() => setZoom((z) => Math.max(z * 0.8, 0.3))}
            className="w-7 h-7 flex items-center justify-center hover:bg-[var(--ws-raised)] rounded-lg text-[var(--ws-text-secondary)] hover:text-[var(--ws-text-primary)] ws-transition"
            title="Zoom out"
          >
            <ZoomOut className="w-4 h-4" strokeWidth={1.5} />
          </button>
          <button
            onClick={resetView}
            className="w-7 h-7 flex items-center justify-center hover:bg-[var(--ws-raised)] rounded-lg text-[var(--ws-text-secondary)] hover:text-[var(--ws-text-primary)] ws-transition"
            title="Reset view"
          >
            <RotateCcw className="w-4 h-4" strokeWidth={1.5} />
          </button>

          <button
            onClick={() => {
              const saved = typeof window !== 'undefined' ? localStorage.getItem('lne_document_mode_preference') : null;
              setViewMode(saved === 'edit' || saved === 'split' || saved === 'preview' ? saved : 'preview');
            }}
            className="w-7 h-7 flex items-center justify-center hover:bg-[var(--ws-raised)] text-[var(--ws-text-muted)] hover:text-[var(--ws-text-primary)] rounded-lg ws-transition ml-1"
            title="Exit graph view"
          >
            <X className="w-4 h-4" strokeWidth={1.5} />
          </button>
        </div>
      </div>

      {/* Physics Canvas */}
      <div ref={containerRef} className="flex-1 relative overflow-hidden cursor-grab active:cursor-grabbing">
        <canvas
          ref={canvasRef}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
          onClick={handleClick}
          onWheel={handleWheel}
          className="w-full h-full block"
        />

        <div className="hidden sm:block absolute bottom-4 left-4 text-xs text-[var(--ws-text-muted)] font-mono pointer-events-none bg-[var(--ws-surface)] px-3 py-1.5 rounded-lg border border-[var(--ws-border)]">
          Click node to open · Drag node to move · Scroll to zoom
        </div>
      </div>
    </div>
  );
};
