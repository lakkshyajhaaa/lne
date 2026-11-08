import React, { useEffect, useRef } from 'react';

interface GenerativeCanvasProps {
  className?: string;
  intensity?: 'subtle' | 'vibrant';
  nodeCount?: number;
}

interface Node {
  x: number;
  y: number;
  vx: number;
  vy: number;
  baseRadius: number;
  phase: number;
  cluster: number;
  label?: string;
}

export const GenerativeCanvas: React.FC<GenerativeCanvasProps> = ({
  className = '',
  intensity = 'subtle',
  nodeCount = 38,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    let width = (canvas.width = canvas.parentElement?.clientWidth || window.innerWidth);
    let height = (canvas.height = canvas.parentElement?.clientHeight || 600);

    const handleResize = () => {
      if (!canvas.parentElement) return;
      width = canvas.width = canvas.parentElement.clientWidth;
      height = canvas.height = canvas.parentElement.clientHeight;
    };

    window.addEventListener('resize', handleResize);

    // Mouse tracking for organic interactivity
    const mouse = { x: -1000, y: -1000, active: false };
    const onMouseMove = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      mouse.x = e.clientX - rect.left;
      mouse.y = e.clientY - rect.top;
      mouse.active = true;
    };
    const onMouseLeave = () => {
      mouse.active = false;
    };

    canvas.addEventListener('mousemove', onMouseMove);
    canvas.addEventListener('mouseleave', onMouseLeave);

    // Initialise nodes with mathematical cluster properties
    const clusters = [
      { cx: width * 0.3, cy: height * 0.4 },
      { cx: width * 0.7, cy: height * 0.45 },
      { cx: width * 0.5, cy: height * 0.7 },
    ];

    const labels = [
      'ln(e)', 'e^(iπ)+1', '∇f(x)', 'O(n log n)',
      '[[Graph]]', '#systems', '∂x/∂t', 'λx.x',
      'entropy', 'paxos', 'AST', 'FTS5'
    ];

    const nodes: Node[] = [];
    for (let i = 0; i < nodeCount; i++) {
      const clusterIdx = i % clusters.length;
      const cl = clusters[clusterIdx];
      const angle = Math.random() * Math.PI * 2;
      const dist = Math.random() * (Math.min(width, height) * 0.28);

      nodes.push({
        x: cl.cx + Math.cos(angle) * dist + (Math.random() - 0.5) * 50,
        y: cl.cy + Math.sin(angle) * dist + (Math.random() - 0.5) * 50,
        vx: (Math.random() - 0.5) * 0.35,
        vy: (Math.random() - 0.5) * 0.35,
        baseRadius: Math.random() * 2.2 + 1.2,
        phase: Math.random() * Math.PI * 2,
        cluster: clusterIdx,
        label: i < labels.length ? labels[i] : undefined,
      });
    }

    let time = 0;

    const render = () => {
      time += 0.008;
      ctx.clearRect(0, 0, width, height);

      const isDark = document.documentElement.classList.contains('dark');
      const accentColor = isDark ? 'rgba(215, 123, 98, ' : 'rgba(182, 78, 55, ';
      const edgeColor = isDark ? 'rgba(255, 255, 255, ' : 'rgba(32, 32, 30, ';
      const gridColor = isDark ? 'rgba(74, 76, 69, 0.12)' : 'rgba(206, 204, 196, 0.25)';

      // 1. Subtle mathematical coordinate grid
      const gridSize = 48;
      ctx.strokeStyle = gridColor;
      ctx.lineWidth = 0.5;
      ctx.beginPath();
      for (let x = 0; x < width; x += gridSize) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
      }
      for (let y = 0; y < height; y += gridSize) {
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
      }
      ctx.stroke();

      // 2. Subtle logarithmic spiral background curve: r = a * e^(b * theta)
      ctx.save();
      ctx.translate(width * 0.5, height * 0.48);
      ctx.beginPath();
      ctx.strokeStyle = isDark ? 'rgba(215, 123, 98, 0.08)' : 'rgba(182, 78, 55, 0.06)';
      ctx.lineWidth = 1;
      const bParam = 0.14;
      const aParam = 2.5;
      for (let theta = 0; theta < Math.PI * 8; theta += 0.08) {
        const r = aParam * Math.exp(bParam * theta);
        const xPos = r * Math.cos(theta + time * 0.15);
        const yPos = r * Math.sin(theta + time * 0.15);
        if (theta === 0) ctx.moveTo(xPos, yPos);
        else ctx.lineTo(xPos, yPos);
      }
      ctx.stroke();
      ctx.restore();

      // 3. Connect nodes with distance-attenuated lines
      const maxDistance = Math.min(width, height) * 0.22;
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const dx = nodes[i].x - nodes[j].x;
          const dy = nodes[i].y - nodes[j].y;
          const dist = Math.sqrt(dx * dx + dy * dy);

          if (dist < maxDistance) {
            const alpha = (1 - dist / maxDistance) * (intensity === 'vibrant' ? 0.35 : 0.18);
            ctx.beginPath();
            ctx.strokeStyle = `${edgeColor}${alpha})`;
            ctx.lineWidth = dist < maxDistance * 0.4 ? 0.9 : 0.45;
            ctx.moveTo(nodes[i].x, nodes[i].y);
            ctx.lineTo(nodes[j].x, nodes[j].y);
            ctx.stroke();
          }
        }
      }

      // 4. Update and draw nodes
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];

        // Motion physics
        n.x += n.vx;
        n.y += n.vy;

        // Bounce from walls gently
        if (n.x < 20 || n.x > width - 20) n.vx *= -1;
        if (n.y < 20 || n.y > height - 20) n.vy *= -1;

        // Mouse attraction
        if (mouse.active) {
          const mdx = mouse.x - n.x;
          const mdy = mouse.y - n.y;
          const mDist = Math.sqrt(mdx * mdx + mdy * mdy);
          if (mDist < 160 && mDist > 5) {
            n.vx += (mdx / mDist) * 0.04;
            n.vy += (mdy / mDist) * 0.04;
          }
        }

        // Dampen velocity
        n.vx *= 0.995;
        n.vy *= 0.995;

        // Draw node circle
        const radius = n.baseRadius + Math.sin(time * 2 + n.phase) * 0.4;
        ctx.beginPath();
        ctx.arc(n.x, n.y, Math.max(1, radius), 0, Math.PI * 2);

        // Highlight selected nodes in terracotta
        if (i % 4 === 0) {
          ctx.fillStyle = `${accentColor}0.85)`;
        } else {
          ctx.fillStyle = isDark ? 'rgba(241, 240, 234, 0.65)' : 'rgba(32, 32, 30, 0.65)';
        }
        ctx.fill();

        // Optional typographic label on anchor nodes
        if (n.label && (intensity === 'vibrant' || i % 3 === 0)) {
          ctx.font = '9px "JetBrains Mono", monospace';
          ctx.fillStyle = isDark ? 'rgba(176, 175, 166, 0.45)' : 'rgba(116, 115, 110, 0.65)';
          ctx.fillText(n.label, n.x + 6, n.y - 4);
        }
      }

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', handleResize);
      canvas.removeEventListener('mousemove', onMouseMove);
      canvas.removeEventListener('mouseleave', onMouseLeave);
    };
  }, [intensity, nodeCount]);

  return (
    <canvas
      ref={canvasRef}
      className={`absolute inset-0 pointer-events-auto select-none ${className}`}
      aria-hidden="true"
    />
  );
};
