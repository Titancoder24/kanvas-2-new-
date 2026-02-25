"use client";

import { useRef, useEffect, useCallback, memo } from "react";
import { useOthers } from "@/lib/liveblocks/config";
import { lerpPosition } from "@/lib/liveblocks/utils";
import type { Viewport } from "@/hooks/use-canvas";

/* ── Constants ─────────────────────────────────── */

const LERP_FACTOR = 0.15;
const FADE_DURATION_MS = 300;

/* ── Cursor SVG path ───────────────────────────── */

const CURSOR_PATH =
  "M5.65376 12.3673H5.46026L5.31717 12.4976L0.500002 16.8829L0.500002 1.19841L11.7841 12.3673H5.65376Z";

/* ── Types ─────────────────────────────────────── */

interface CursorData {
  connectionId: number;
  x: number;
  y: number;
  displayName: string;
  color: string;
}

interface LiveCursorsProps {
  viewport: Viewport;
}

/* ── Single animated cursor ────────────────────── */

function AnimatedCursor({
  cursor,
  viewport,
}: {
  cursor: CursorData;
  viewport: Viewport;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const currentPos = useRef({ x: cursor.x, y: cursor.y });
  const targetPos = useRef({ x: cursor.x, y: cursor.y });
  const opacityRef = useRef(1);
  const isGone = useRef(false);
  const rafRef = useRef<number | null>(null);

  /* Update target when cursor moves */
  useEffect(() => {
    targetPos.current = { x: cursor.x, y: cursor.y };
    isGone.current = false;
    opacityRef.current = 1;
  }, [cursor.x, cursor.y]);

  /* Animation loop with lerp smoothing */
  const animate = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;

    currentPos.current.x = lerpPosition(
      currentPos.current.x,
      targetPos.current.x,
      LERP_FACTOR,
    );
    currentPos.current.y = lerpPosition(
      currentPos.current.y,
      targetPos.current.y,
      LERP_FACTOR,
    );

    /* Convert canvas coordinates to screen coordinates */
    const screenX =
      currentPos.current.x * viewport.zoom + viewport.x;
    const screenY =
      currentPos.current.y * viewport.zoom + viewport.y;

    el.style.transform = `translate(${screenX}px, ${screenY}px)`;
    el.style.opacity = String(opacityRef.current);

    rafRef.current = requestAnimationFrame(animate);
  }, [viewport]);

  useEffect(() => {
    rafRef.current = requestAnimationFrame(animate);
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
      }
    };
  }, [animate]);

  return (
    <div
      ref={containerRef}
      className="pointer-events-none absolute left-0 top-0"
      style={{
        transition: `opacity ${FADE_DURATION_MS}ms ease-out`,
        willChange: "transform, opacity",
      }}
    >
      {/* Cursor arrow */}
      <svg
        className="relative"
        width="24"
        height="36"
        viewBox="0 0 24 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d={CURSOR_PATH}
          fill={cursor.color}
          stroke="white"
          strokeWidth="1"
        />
      </svg>

      {/* Name label */}
      <div
        className="absolute left-4 top-5 whitespace-nowrap rounded-md px-1.5 py-1 text-[11px] font-medium leading-none text-white shadow-card"
        style={{ backgroundColor: cursor.color }}
      >
        {cursor.displayName}
      </div>
    </div>
  );
}

/* ── Fading-out cursor (when user leaves) ──────── */

function FadingCursor({
  cursor,
  viewport,
  onFaded,
}: {
  cursor: CursorData;
  viewport: Viewport;
  onFaded: (connectionId: number) => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      onFaded(cursor.connectionId);
    }, FADE_DURATION_MS);
    return () => clearTimeout(timer);
  }, [cursor.connectionId, onFaded]);

  const screenX = cursor.x * viewport.zoom + viewport.x;
  const screenY = cursor.y * viewport.zoom + viewport.y;

  return (
    <div
      ref={containerRef}
      className="pointer-events-none absolute left-0 top-0 opacity-0"
      style={{
        transform: `translate(${screenX}px, ${screenY}px)`,
        transition: `opacity ${FADE_DURATION_MS}ms ease-out`,
        willChange: "transform, opacity",
      }}
    >
      <svg
        width="24"
        height="36"
        viewBox="0 0 24 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d={CURSOR_PATH}
          fill={cursor.color}
          stroke="white"
          strokeWidth="1"
        />
      </svg>
      <div
        className="absolute left-4 top-5 whitespace-nowrap rounded-md px-1.5 py-1 text-[11px] font-medium leading-none text-white shadow-card"
        style={{ backgroundColor: cursor.color }}
      >
        {cursor.displayName}
      </div>
    </div>
  );
}

/* ── Main live cursors layer ───────────────────── */

function LiveCursors({ viewport }: LiveCursorsProps) {
  const others = useOthers();
  const previousCursors = useRef<Map<number, CursorData>>(new Map());
  const fadingCursorsRef = useRef<Map<number, CursorData>>(new Map());

  /* Build current cursor list from Liveblocks presence */
  const activeCursors: CursorData[] = [];
  const currentConnectionIds = new Set<number>();

  for (const other of others) {
    const { cursor, displayName, color } = other.presence;
    currentConnectionIds.add(other.connectionId);

    if (cursor !== null) {
      const data: CursorData = {
        connectionId: other.connectionId,
        x: cursor.x,
        y: cursor.y,
        displayName,
        color,
      };
      activeCursors.push(data);
      previousCursors.current.set(other.connectionId, data);
    } else {
      /* Cursor became null: start fade out */
      const prev = previousCursors.current.get(other.connectionId);
      if (prev) {
        fadingCursorsRef.current.set(other.connectionId, prev);
        previousCursors.current.delete(other.connectionId);
      }
    }
  }

  /* Handle disconnected users: fade out any that left entirely */
  for (const [connId, data] of previousCursors.current) {
    if (!currentConnectionIds.has(connId)) {
      fadingCursorsRef.current.set(connId, data);
      previousCursors.current.delete(connId);
    }
  }

  const handleFaded = useCallback((connectionId: number) => {
    fadingCursorsRef.current.delete(connectionId);
  }, []);

  const fadingEntries = Array.from(fadingCursorsRef.current.entries());

  return (
    <div className="pointer-events-none absolute inset-0 z-40 overflow-hidden">
      {/* Active cursors with lerp smoothing */}
      {activeCursors.map((cursor) => (
        <AnimatedCursor
          key={cursor.connectionId}
          cursor={cursor}
          viewport={viewport}
        />
      ))}

      {/* Fading cursors */}
      {fadingEntries.map(([connId, cursor]) => (
        <FadingCursor
          key={`fading-${connId}`}
          cursor={cursor}
          viewport={viewport}
          onFaded={handleFaded}
        />
      ))}
    </div>
  );
}

export default memo(LiveCursors);
