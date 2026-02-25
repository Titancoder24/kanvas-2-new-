"use client";

import { type ReactNode, useMemo } from "react";
import { RoomProvider, useStatus } from "@/lib/liveblocks/config";
import type { Presence } from "@/lib/liveblocks/config";
import { getUserColor } from "@/lib/liveblocks/utils";

/* ── Types ─────────────────────────────────────────── */

interface LiveblocksRoomProviderProps {
  projectId: string;
  userId: string;
  displayName: string;
  children: ReactNode;
}

/* ── Connection status indicator ──────────────────── */

function ConnectionStatus() {
  const status = useStatus();

  if (status === "connected") return null;

  return (
    <div className="pointer-events-none fixed left-1/2 top-3 z-50 -translate-x-1/2">
      {status === "connecting" && (
        <div className="flex items-center gap-2 rounded-lg border border-border-primary bg-bg-surface px-3 py-1.5 shadow-card animate-fade-in">
          <span className="h-2 w-2 shrink-0 animate-pulse-soft rounded-full bg-amber-400" />
          <span className="text-[12px] font-medium text-text-secondary">
            Connecting...
          </span>
        </div>
      )}

      {status === "reconnecting" && (
        <div className="flex items-center gap-2 rounded-lg border border-border-primary bg-bg-surface px-3 py-1.5 shadow-card animate-fade-in">
          <span className="h-2 w-2 shrink-0 animate-pulse-soft rounded-full bg-amber-400" />
          <span className="text-[12px] font-medium text-text-secondary">
            Reconnecting...
          </span>
        </div>
      )}

      {status === "disconnected" && (
        <div className="flex items-center gap-2 rounded-lg border border-semantic-red/30 bg-bg-surface px-3 py-1.5 shadow-card animate-fade-in">
          <span className="h-2 w-2 shrink-0 rounded-full bg-semantic-red" />
          <span className="text-[12px] font-medium text-text-secondary">
            Disconnected
          </span>
        </div>
      )}
    </div>
  );
}

/* ── Main provider ────────────────────────────────── */

export function LiveblocksRoomProvider({
  projectId,
  userId,
  displayName,
  children,
}: LiveblocksRoomProviderProps) {
  const initialPresence = useMemo<Presence>(
    () => ({
      cursor: null,
      viewport: { x: 0, y: 0, zoom: 1 },
      selectedNodeId: null,
      typingInCommit: null,
      displayName,
      color: getUserColor(userId),
      isAway: false,
    }),
    [userId, displayName],
  );

  return (
    <RoomProvider
      id={`kanvas:${projectId}`}
      initialPresence={initialPresence}
    >
      <ConnectionStatus />
      {children}
    </RoomProvider>
  );
}
