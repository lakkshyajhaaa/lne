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
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [filterTerm, setFilterTerm] = useState('');
  const [draggedNode, setDraggedNode] = useState<SimNode | null>(null);
  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState({ x: 0, y: 0 });

  // Physics simulation state
  const nodesRef = useRef<SimNode[]>([]);
  const edgesRef = useRef<SimEdge[]>([]);

  // Initialize or update simulation nodes
  useEffect(() => {
    const width = 800;
    const height = 600;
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
      const radius = 150 + Math.random() * 100;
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

  // Main Physics Simulation Loop
  useEffect(() => {
    let animId: number;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;
    const centerX = width / 2;
    const centerY = height / 2;

    const step = () => {
      const nodes = nodesRef.current;
      const edges = edgesRef.current;
      const nodeMap = new Map(nodes.map((n) => [n.id, n]));

      // 1. Repulsion between all node pairs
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

          // Coulomb repulsion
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

      // 2. Spring force along edges
      const targetDist = 110;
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

      // 3. Center Gravity & Velocity Integration
      for (const n of nodes) {
        if (!n.isDragging) {
          const cdx = centerX - n.x;
          const cdy = centerY - n.y;
          n.vx += cdx * 0.003;
          n.vy += cdy * 0.003;

          // Friction damping
          n.vx *= 0.88;
          n.vy *= 0.88;

          n.x += n.vx;
          n.y += n.vy;
        }
      }

      // 4. Render to Canvas
      ctx.clearRect(0, 0, width, height);
      ctx.save();
      ctx.translate(pan.x, pan.y);
      ctx.scale(zoom, zoom);

      const isDark = document.documentElement.classList.contains('dark');
      const edgeStroke = isDark ? 'rgba(247, 245, 240, 0.25)' : 'rgba(23, 23, 23, 0.15)';
      const labelColor = isDark ? 'rgba(247, 245, 240, ' : 'rgba(23, 23, 23, ';

      // Draw Edges
      for (const e of edges) {
        const source = nodeMap.get(e.source);
        const target = nodeMap.get(e.target);
        if (source && target) {
          ctx.beginPath();
          ctx.moveTo(source.x, source.y);
          ctx.lineTo(target.x, target.y);
          ctx.strokeStyle = edgeStroke;
          ctx.lineWidth = 1.6;
          ctx.stroke();
        }
      }

      // Draw Nodes
      for (const n of nodes) {
        const isMatched = !filterTerm || n.label.toLowerCase().includes(filterTerm.toLowerCase());
        const alpha = isMatched ? 1 : 0.2;

        ctx.beginPath();
        ctx.arc(n.x, n.y, n.radius, 0, Math.PI * 2);

        if (n.type === 'orphan') {
          // Playful Yellow for orphan / unlinked notes
          ctx.fillStyle = `rgba(255, 202, 8, ${alpha * 0.95})`;
          ctx.strokeStyle = `rgba(23, 23, 23, ${alpha * 0.4})`;
        } else if (n.type === 'tag') {
          // Playful Green for tags
          ctx.fillStyle = `rgba(182, 221, 145, ${alpha * 0.95})`;
          ctx.strokeStyle = `rgba(46, 85, 22, ${alpha * 0.4})`;
        } else {
          // Playful Coral/Orange for connected notes
          ctx.fillStyle = `rgba(244, 123, 88, ${alpha * 0.95})`;
          ctx.strokeStyle = `rgba(224, 75, 14, ${alpha * 0.4})`;
        }
        ctx.lineWidth = 2;
        ctx.fill();
        ctx.stroke();

        // Node Label
        ctx.font = '600 12px "Manrope", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = `${labelColor}${alpha})`;
        ctx.fillText(n.label, n.x, n.y + n.radius + 15);
      }

      ctx.restore();
      animId = requestAnimationFrame(step);
    };

    animId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(animId);
  }, [pan, zoom, filterTerm]);

  // Mouse drag & interaction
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

    // Check if clicked a node
    for (const n of nodesRef.current) {
      const dx = x - n.x;
      const dy = y - n.y;
      if (Math.sqrt(dx * dx + dy * dy) <= n.radius + 4) {
        n.isDragging = true;
        setDraggedNode(n);
        return;
      }
    }

    // Otherwise initiate canvas panning
    setIsPanning(true);
    setPanStart({ x: rawX - pan.x, y: rawY - pan.y });
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (draggedNode) {
      const { x, y } = getCanvasCoords(e);
      draggedNode.x = x;
      draggedNode.y = y;
      draggedNode.vx = 0;
      draggedNode.vy = 0;
    } else if (isPanning) {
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
    const { x, y } = getCanvasCoords(e);
    for (const n of nodesRef.current) {
      const dx = x - n.x;
      const dy = y - n.y;
      if (Math.sqrt(dx * dx + dy * dy) <= n.radius + 4) {
        openFile(n.path);
        const saved = (typeof window !== 'undefined' ? localStorage.getItem('lne_document_mode_preference') : null);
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
    <div className="flex-1 h-full bg-lne-paper flex flex-col overflow-hidden select-none relative transition-colors duration-200">
      {/* Top Floating Glass Toolbar */}
      <div className="absolute top-4 left-4 right-4 z-10 flex items-center justify-between pointer-events-none">
        <div className="flex items-center gap-2 bg-lne-surface/90 backdrop-blur-md p-1.5 rounded-2xl border border-lne-border shadow-tactile pointer-events-auto">
          <div className="flex items-center gap-2 px-2.5 py-1 text-xs font-medium text-lne-accent font-mono">
            <Network className="w-4 h-4 text-brand-coral" />
            <span className="hidden sm:inline">Knowledge Topology</span>
          </div>

          <div className="h-4 w-px bg-lne-border" />

          {/* Quick in-graph search */}
          <div className="relative">
            <input
              type="text"
              placeholder="Filter nodes..."
              value={filterTerm}
              onChange={(e) => setFilterTerm(e.target.value)}
              className="w-36 sm:w-48 bg-lne-paper border border-lne-border focus:border-lne-accent rounded-xl px-2.5 py-1 text-xs text-lne-text outline-none pl-7 font-mono shadow-inner"
            />
            <Search className="w-3.5 h-3.5 text-lne-text-muted absolute left-2 top-1.5" />
          </div>
        </div>

        {/* Zoom & Canvas controls */}
        <div className="flex items-center gap-1.5 bg-lne-surface/90 backdrop-blur-md p-1.5 rounded-2xl border border-lne-border shadow-tactile pointer-events-auto font-mono text-xs">
          <div className="hidden md:flex items-center gap-3 text-[11px] text-lne-text-muted px-2">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#F47B58]" /> Connected
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#FFCA08]" /> Orphan
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#B6DD91]" /> Tag
            </span>
          </div>

          <button
            onClick={() => setZoom((z) => Math.min(z * 1.2, 3))}
            className="p-1.5 hover:bg-lne-elevated rounded-lg text-lne-text-secondary hover:text-lne-text transition-colors"
            title="Zoom In"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            onClick={() => setZoom((z) => Math.max(z * 0.8, 0.3))}
            className="p-1.5 hover:bg-lne-elevated rounded-lg text-lne-text-secondary hover:text-lne-text transition-colors"
            title="Zoom Out"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <button
            onClick={resetView}
            className="p-1.5 hover:bg-lne-elevated rounded-lg text-lne-text-secondary hover:text-lne-text transition-colors"
            title="Reset View"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          <button
            onClick={() => {
              const saved = (typeof window !== 'undefined' ? localStorage.getItem('lne_document_mode_preference') : null);
              setViewMode(saved === 'edit' || saved === 'split' || saved === 'preview' ? saved : 'preview');
            }}
            className="p-1.5 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-lne-text-muted hover:text-rose-600 rounded-lg transition-colors ml-1"
            title="Exit Graph View"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Physics Canvas */}
      <div className="flex-1 relative overflow-hidden cursor-grab active:cursor-grabbing">
        <canvas
          ref={canvasRef}
          width={1400}
          height={900}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onClick={handleClick}
          onWheel={handleWheel}
          className="w-full h-full block"
        />

        {/* Tip pill */}
        <div className="absolute bottom-4 left-4 text-[11px] text-lne-text-muted font-mono pointer-events-none bg-lne-surface/90 backdrop-blur-md px-3.5 py-1.5 rounded-full border border-lne-border shadow-tactile-sm">
          Click node to open • Drag node to move • Scroll to zoom • Drag canvas to pan
        </div>
      </div>
    </div>
  );
};
