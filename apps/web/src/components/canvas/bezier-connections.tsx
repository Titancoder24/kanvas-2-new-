"use client";

import { memo, useMemo } from "react";
import { motion } from "framer-motion";

/* ── Types ─────────────────────────────────────── */
export interface BezierConnection {
  id: string;
  from: { x: number; y: number };
  to: { x: number; y: number };
  agentColor: string;
  isSelected: boolean;
}

interface BezierConnectionsProps {
  connections: BezierConnection[];
  viewport: { x: number; y: number; zoom: number };
}

/* ── Constants ─────────────────────────────────── */
const NODE_WIDTH = 264;
const NODE_HEIGHT = 220;

/* ── Path generator ────────────────────────────── */

/**
 * Compute a cubic bezier path string between two node positions.
 *
 * - Main branch (same Y): S-curve with control points at 60% horizontal distance.
 * - Branch connections (different Y): arcs that pull toward the vertical midpoint.
 */
function computeBezierPath(
  from: { x: number; y: number },
  to: { x: number; y: number }
): string {
  // Anchor from the right edge center of "from" and left edge center of "to"
  const x1 = from.x + NODE_WIDTH;
  const y1 = from.y + NODE_HEIGHT / 2;
  const x2 = to.x;
  const y2 = to.y + NODE_HEIGHT / 2;

  const dx = x2 - x1;
  const cpOffset = Math.abs(dx) * 0.6;

  // Same lane (horizontal S-curve)
  if (Math.abs(y2 - y1) < 20) {
    return `M ${x1} ${y1} C ${x1 + cpOffset} ${y1}, ${x2 - cpOffset} ${y2}, ${x2} ${y2}`;
  }

  // Branch / merge (vertical arc pull)
  const midY = (y1 + y2) / 2;
  return `M ${x1} ${y1} C ${x1 + cpOffset} ${midY}, ${x2 - cpOffset} ${midY}, ${x2} ${y2}`;
}

/* ── Single connection ─────────────────────────── */

const ConnectionPath = memo(function ConnectionPath({
  connection,
}: {
  connection: BezierConnection;
}) {
  const { from, to, agentColor, isSelected } = connection;
  const d = useMemo(() => computeBezierPath(from, to), [from, to]);

  const strokeWidth = isSelected ? 2.5 : 1.5;
  const opacity = isSelected ? 1 : 0.55;

  return (
    <motion.path
      d={d}
      fill="none"
      stroke={agentColor}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      opacity={opacity}
      initial={{ pathLength: 0, opacity: 0 }}
      animate={{ pathLength: 1, opacity }}
      transition={{ duration: 0.4, ease: "easeOut" }}
      style={{
        filter: isSelected
          ? `drop-shadow(0 0 6px ${agentColor}40)`
          : undefined,
      }}
    />
  );
});

/* ── Main component ────────────────────────────── */

function BezierConnections({ connections, viewport }: BezierConnectionsProps) {
  const { x, y, zoom } = viewport;

  return (
    <svg
      className="pointer-events-none absolute inset-0 h-full w-full"
      style={{
        overflow: "visible",
      }}
    >
      <g transform={`translate(${x}, ${y}) scale(${zoom})`}>
        {connections.map((conn) => (
          <ConnectionPath key={conn.id} connection={conn} />
        ))}
      </g>
    </svg>
  );
}

export default memo(BezierConnections);
