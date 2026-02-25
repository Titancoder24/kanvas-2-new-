"use client";

import { memo, useCallback, useRef, useMemo } from "react";

import type { CanvasNode, Viewport } from "@/hooks/use-canvas";

/* ── Constants ─────────────────────────────────── */
const MINIMAP_WIDTH = 120;
const MINIMAP_HEIGHT = 80;
const NODE_DOT_RADIUS = 3;
const PADDING = 8;

/* ── Agent colors ──────────────────────────────── */
const AGENT_COLORS: Record<string, string> = {
  claude: "#ff6b35",
  gpt: "#10b981",
  gemini: "#a855f7",
  cursor: "#3b82f6",
  human: "#64748b",
};

const DEFAULT_AGENT_COLOR = "#64748b";

function getAgentColor(agent: string): string {
  return AGENT_COLORS[agent.toLowerCase()] ?? DEFAULT_AGENT_COLOR;
}

/* ── Types ─────────────────────────────────────── */
interface MinimapProps {
  nodes: CanvasNode[];
  viewport: Viewport;
  canvasWidth: number;
  canvasHeight: number;
  onNavigate: (canvasX: number, canvasY: number) => void;
}

/* ── Main component ────────────────────────────── */
function Minimap({
  nodes,
  viewport,
  canvasWidth,
  canvasHeight,
  onNavigate,
}: MinimapProps) {
  const svgRef = useRef<SVGSVGElement>(null);

  /* ── Compute bounds ──────────────────────────── */
  const bounds = useMemo(() => {
    if (nodes.length === 0) {
      return { minX: 0, minY: 0, maxX: 1000, maxY: 600 };
    }

    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;

    for (const node of nodes) {
      const { x, y } = node.position;
      minX = Math.min(minX, x);
      minY = Math.min(minY, y);
      maxX = Math.max(maxX, x + 264);
      maxY = Math.max(maxY, y + 220);
    }

    // Add some margin around the bounds
    const margin = 200;
    return {
      minX: minX - margin,
      minY: minY - margin,
      maxX: maxX + margin,
      maxY: maxY + margin,
    };
  }, [nodes]);

  /* ── Scale from world to minimap coordinates ── */
  const worldWidth = bounds.maxX - bounds.minX;
  const worldHeight = bounds.maxY - bounds.minY;
  const innerWidth = MINIMAP_WIDTH - PADDING * 2;
  const innerHeight = MINIMAP_HEIGHT - PADDING * 2;
  const scale = Math.min(innerWidth / worldWidth, innerHeight / worldHeight);

  /* ── Viewport rectangle in minimap space ────── */
  const viewportRect = useMemo(() => {
    const { x, y, zoom } = viewport;
    // Visible area in world coordinates
    const visibleLeft = -x / zoom;
    const visibleTop = -y / zoom;
    const visibleWidth = canvasWidth / zoom;
    const visibleHeight = canvasHeight / zoom;

    return {
      x: PADDING + (visibleLeft - bounds.minX) * scale,
      y: PADDING + (visibleTop - bounds.minY) * scale,
      width: visibleWidth * scale,
      height: visibleHeight * scale,
    };
  }, [viewport, canvasWidth, canvasHeight, bounds, scale]);

  /* ── Click handler ───────────────────────────── */
  const handleClick = useCallback(
    (e: React.MouseEvent<SVGSVGElement>) => {
      const svg = svgRef.current;
      if (!svg) return;

      const rect = svg.getBoundingClientRect();
      const clickX = e.clientX - rect.left;
      const clickY = e.clientY - rect.top;

      // Convert minimap coords to world coords
      const worldX = (clickX - PADDING) / scale + bounds.minX;
      const worldY = (clickY - PADDING) / scale + bounds.minY;

      onNavigate(worldX, worldY);
    },
    [bounds, scale, onNavigate]
  );

  return (
    <div
      className="fixed z-40 overflow-hidden rounded-lg border border-border-primary bg-bg-elevated/90 backdrop-blur-xs"
      style={{
        width: MINIMAP_WIDTH,
        height: MINIMAP_HEIGHT,
        right: 16,
        bottom: 64, // offset for timeline
      }}
    >
      <svg
        ref={svgRef}
        width={MINIMAP_WIDTH}
        height={MINIMAP_HEIGHT}
        className="cursor-pointer"
        onClick={handleClick}
      >
        {/* Node dots */}
        {nodes.map((node) => {
          const dotX = PADDING + (node.position.x - bounds.minX) * scale;
          const dotY = PADDING + (node.position.y - bounds.minY) * scale;
          const color = getAgentColor(node.commit.agent);

          return (
            <circle
              key={node.commit.id}
              cx={dotX + (264 * scale) / 2}
              cy={dotY + (220 * scale) / 2}
              r={NODE_DOT_RADIUS}
              fill={color}
              opacity={0.85}
            />
          );
        })}

        {/* Viewport rectangle */}
        <rect
          x={viewportRect.x}
          y={viewportRect.y}
          width={Math.max(viewportRect.width, 4)}
          height={Math.max(viewportRect.height, 4)}
          fill="rgba(59, 130, 246, 0.12)"
          stroke="rgba(59, 130, 246, 0.5)"
          strokeWidth={1}
          rx={2}
        />
      </svg>
    </div>
  );
}

export default memo(Minimap);
