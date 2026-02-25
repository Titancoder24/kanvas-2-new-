"use client";

import { useEffect, useRef, useCallback, memo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Eye } from "lucide-react";
import {
  useOther,
  useUpdateMyPresence,
} from "@/lib/liveblocks/config";
import { lerpPosition } from "@/lib/liveblocks/utils";
import type { Viewport } from "@/hooks/use-canvas";

/* ── Constants ─────────────────────────────────── */

const VIEWPORT_LERP_FACTOR = 0.12;

/* ── Types ─────────────────────────────────────── */

interface FollowModeProps {
  /** The Liveblocks connectionId of the user being followed. */
  followingConnectionId: number;
  /** Callback to set the local viewport. */
  onViewportChange: (viewport: Viewport) => void;
  /** Callback to exit follow mode. */
  onStopFollowing: () => void;
}

/* ── Main component ────────────────────────────── */

function FollowMode({
  followingConnectionId,
  onViewportChange,
  onStopFollowing,
}: FollowModeProps) {
  const leader = useOther(followingConnectionId, (user) => user.presence);
  const updateMyPresence = useUpdateMyPresence();
  const rafRef = useRef<number | null>(null);
  const currentViewport = useRef<Viewport>({ x: 0, y: 0, zoom: 1 });

  const leaderName = leader?.displayName ?? "Unknown";
  const leaderViewport = leader?.viewport;

  /* Hide own cursor while following */
  useEffect(() => {
    updateMyPresence({ cursor: null });
  }, [updateMyPresence]);

  /* Animate viewport to match leader using lerp smoothing */
  useEffect(() => {
    if (!leaderViewport) return;

    function animate() {
      if (!leaderViewport) return;

      const { x, y, zoom } = currentViewport.current;

      const nextX = lerpPosition(x, leaderViewport.x, VIEWPORT_LERP_FACTOR);
      const nextY = lerpPosition(y, leaderViewport.y, VIEWPORT_LERP_FACTOR);
      const nextZoom = lerpPosition(
        zoom,
        leaderViewport.zoom,
        VIEWPORT_LERP_FACTOR,
      );

      currentViewport.current = { x: nextX, y: nextY, zoom: nextZoom };
      onViewportChange(currentViewport.current);

      rafRef.current = requestAnimationFrame(animate);
    }

    rafRef.current = requestAnimationFrame(animate);

    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
      }
    };
  }, [leaderViewport, onViewportChange]);

  /* Exit follow mode on any mouse click */
  useEffect(() => {
    function handleClick() {
      onStopFollowing();
    }

    /* Use capture to catch clicks before anything else */
    window.addEventListener("click", handleClick, { capture: true });

    return () => {
      window.removeEventListener("click", handleClick, { capture: true });
    };
  }, [onStopFollowing]);

  /* Exit follow mode if leader disconnects */
  useEffect(() => {
    if (!leader) {
      onStopFollowing();
    }
  }, [leader, onStopFollowing]);

  return (
    <AnimatePresence>
      <motion.div
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 20, opacity: 0 }}
        transition={{ duration: 0.2, ease: "easeOut" }}
        className="pointer-events-auto fixed bottom-20 left-1/2 z-50 -translate-x-1/2"
      >
        <div className="flex items-center gap-2 rounded-lg border border-blue-500/30 bg-blue-500/10 px-4 py-2 shadow-glow-blue backdrop-blur-sm">
          <Eye size={14} className="shrink-0 text-blue-400" />
          <span className="text-[12px] font-medium text-blue-400">
            Following{" "}
            <span className="font-semibold text-text-primary">
              {leaderName}
            </span>
          </span>
          <span className="text-[11px] text-blue-400/60">&middot;</span>
          <button
            type="button"
            className="text-[11px] font-medium text-blue-400 underline-offset-2 transition-colors duration-fast hover:text-blue-300 hover:underline"
            onClick={(e) => {
              e.stopPropagation();
              onStopFollowing();
            }}
          >
            Click anywhere to stop
          </button>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}

export default memo(FollowMode);
