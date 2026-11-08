import React, { useMemo } from 'react';
import { useWorkspace } from '../context/WorkspaceContext.js';

export const GraphView: React.FC = () => {
  const { graphData, openFile, setViewMode } = useWorkspace();

  // Layout simulation: circle layout or force-directed coordinates
  const layoutNodes = useMemo(() => {
    const nodes = graphData.nodes;
    const count = nodes.length;
    if (count === 0) return [];

    const centerX = 400;
    const centerY = 300;
    const radius = Math.min(centerX, centerY) - 80;

    return nodes.map((node, i) => {
      const angle = (i / count) * 2 * Math.PI;
      const x = centerX + radius * Math.cos(angle);
      const y = centerY + radius * Math.sin(angle);
      return { ...node, x, y };
    });
  }, [graphData.nodes]);

  const nodeMap = useMemo(() => {
    const map = new Map<string, { x: number; y: number }>();
    for (const n of layoutNodes) {
      map.set(n.id, { x: n.x, y: n.y });
    }
    return map;
  }, [layoutNodes]);

  return (
    <div className="flex-1 h-full bg-[#090d16] flex flex-col overflow-hidden relative select-none">
      <div className="flex items-center justify-between px-4 py-2 border-b border-slate-800 bg-slate-950/60 text-xs font-mono text-slate-400">
        <div className="flex items-center gap-2">
          <span className="font-semibold text-white">Interactive Knowledge Graph</span>
          <span>({graphData.nodes.length} nodes, {graphData.edges.length} connections)</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-blue-500" /> Note</span>
          <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-amber-500" /> Orphan</span>
          <button
            onClick={() => setViewMode('split')}
            className="ml-4 px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded text-xs transition-colors"
          >
            Back to Editor
          </button>
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center p-4">
        <svg viewBox="0 0 800 600" className="w-full h-full max-w-4xl max-h-[600px] border border-slate-800/80 rounded-xl bg-slate-950/40">
          <defs>
            <marker id="arrow" viewBox="0 0 10 10" refX="22" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 0 L 10 5 L 0 10 z" fill="#3b82f6" opacity="0.6" />
            </marker>
          </defs>

          {/* Edges */}
          {graphData.edges.map((edge, idx) => {
            const source = nodeMap.get(edge.source);
            const target = nodeMap.get(edge.target);
            if (!source || !target) return null;

            return (
              <line
                key={`edge-${idx}`}
                x1={source.x}
                y1={source.y}
                x2={target.x}
                y2={target.y}
                stroke="#3b82f6"
                strokeWidth="1.5"
                strokeOpacity="0.4"
                markerEnd="url(#arrow)"
              />
            );
          })}

          {/* Nodes */}
          {layoutNodes.map((node) => {
            const isOrphan = node.type === 'orphan';
            return (
              <g
                key={node.id}
                transform={`translate(${node.x}, ${node.y})`}
                onClick={() => {
                  openFile(node.path);
                  setViewMode('split');
                }}
                className="cursor-pointer group"
              >
                <circle
                  r={isOrphan ? 8 : 12 + Math.min(node.linkCount * 3, 10)}
                  fill={isOrphan ? '#f59e0b' : '#2563eb'}
                  fillOpacity="0.8"
                  stroke={isOrphan ? '#fbbf24' : '#60a5fa'}
                  strokeWidth="2"
                  className="transition-all duration-200 group-hover:scale-125"
                />
                <text
                  y={24}
                  textAnchor="middle"
                  fill="#f8fafc"
                  fontSize="11"
                  fontFamily="Inter, sans-serif"
                  className="font-medium drop-shadow select-none group-hover:fill-blue-400"
                >
                  {node.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
};
