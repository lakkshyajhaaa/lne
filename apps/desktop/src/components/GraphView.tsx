import React, { useEffect, useRef, useState } from 'react';
import { Network, ZoomIn, ZoomOut, RotateCcw, Search } from 'lucide-react';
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
          radius: n.type === 'orphan' ? 7 : Math.min(10 + n.linkCount * 2.5, 20),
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
        radius: n.type === 'orphan' ? 7 : Math.min(10 + n.linkCount * 2.5, 20),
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
          // Pull toward center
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

      // Draw Edges
      for (const e of edges) {
        const source = nodeMap.get(e.source);
        const target = nodeMap.get(e.target);
        if (source && target) {
          ctx.beginPath();
          ctx.moveTo(source.x, source.y);
          ctx.lineTo(target.x, target.y);
          ctx.strokeStyle = 'rgba(59, 130, 246, 0.35)';
          ctx.lineWidth = 1.5;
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
          ctx.fillStyle = `rgba(245, 158, 11, ${alpha * 0.85})`;
          ctx.strokeStyle = `rgba(251, 191, 36, ${alpha})`;
        } else {
          ctx.fillStyle = `rgba(37, 99, 235, ${alpha * 0.85})`;
          ctx.strokeStyle = `rgba(96, 165, 250, ${alpha})`;
        }
        ctx.lineWidth = 2;
        ctx.fill();
        ctx.stroke();

        // Node Label
        ctx.font = '500 11px Inter, system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = `rgba(248, 250, 252, ${alpha})`;
        ctx.fillText(n.label, n.x, n.y + n.radius + 14);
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
        setViewMode('split');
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
    <div className="flex-1 h-full bg-[#090d16] flex flex-col overflow-hidden select-none relative">
      {/* Top Toolbar */}
      <div className="h-10 px-4 border-b border-slate-800 bg-slate-950/70 flex items-center justify-between text-xs text-slate-400 z-10">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 font-medium text-slate-200">
            <Network className="w-4 h-4 text-blue-400" />
            <span>Interactive Force-Directed Knowledge Graph</span>
          </div>

          <span className="text-slate-600">|</span>

          {/* Quick in-graph search */}
          <div className="relative">
            <input
              type="text"
              placeholder="Filter graph nodes..."
              value={filterTerm}
              onChange={(e) => setFilterTerm(e.target.value)}
              className="w-44 bg-slate-900 border border-slate-800 focus:border-blue-500 rounded px-2 py-0.5 text-xs text-slate-200 outline-none pl-6"
            />
            <Search className="w-3 h-3 text-slate-500 absolute left-2 top-1.5" />
          </div>
        </div>

        {/* Zoom & Canvas controls */}
        <div className="flex items-center gap-1.5">
          <span className="flex items-center gap-1 text-[11px] text-slate-400 mr-2">
            <span className="w-2 h-2 rounded-full bg-blue-500" /> Connected
            <span className="w-2 h-2 rounded-full bg-amber-500 ml-2" /> Orphan
          </span>

          <button
            onClick={() => setZoom((z) => Math.min(z * 1.2, 3))}
            className="p-1.5 hover:bg-slate-800 rounded text-slate-400 hover:text-white"
            title="Zoom In"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => setZoom((z) => Math.max(z * 0.8, 0.3))}
            className="p-1.5 hover:bg-slate-800 rounded text-slate-400 hover:text-white"
            title="Zoom Out"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={resetView}
            className="p-1.5 hover:bg-slate-800 rounded text-slate-400 hover:text-white"
            title="Reset View"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={() => setViewMode('split')}
            className="ml-2 px-2.5 py-1 bg-slate-800 hover:bg-blue-600 hover:text-white rounded text-xs transition-colors"
          >
            Close Graph
          </button>
        </div>
      </div>

      {/* Physics Canvas */}
      <div className="flex-1 relative overflow-hidden cursor-grab active:cursor-grabbing">
        <canvas
          ref={canvasRef}
          width={1200}
          height={800}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onClick={handleClick}
          onWheel={handleWheel}
          className="w-full h-full block"
        />

        {/* Tip pill */}
        <div className="absolute bottom-3 left-4 text-[10px] text-slate-500 font-mono pointer-events-none bg-slate-950/80 px-2.5 py-1 rounded border border-slate-800/80">
          Drag nodes to interact with physics • Drag background to pan • Scroll to zoom • Click node to open
        </div>
      </div>
    </div>
  );
};
