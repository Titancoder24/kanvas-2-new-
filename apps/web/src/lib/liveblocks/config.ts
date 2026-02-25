import { createClient } from "@liveblocks/client";
import { createRoomContext } from "@liveblocks/react";

/* ── Presence type ────────────────────────────────── */

export type Presence = {
  cursor: { x: number; y: number } | null;
  viewport: { x: number; y: number; zoom: number };
  selectedNodeId: string | null;
  typingInCommit: string | null;
  displayName: string;
  color: string; // hex, deterministic from userId
  isAway: boolean;
};

/* ── Room event type ──────────────────────────────── */

export type RoomEvent = {
  type: "NODE_SELECTED" | "CAMERA_MOVE";
  nodeId?: string;
  viewport?: { x: number; y: number; zoom: number };
};

/* ── Storage (unused for now, required by generic) ── */

type Storage = Record<string, never>;

/* ── User meta ────────────────────────────────────── */

type UserMeta = {
  id: string;
  info: {
    name: string;
    color: string;
    avatar?: string;
  };
};

/* ── Liveblocks client ────────────────────────────── */

function getPublicKey(): string {
  const key = process.env.NEXT_PUBLIC_LIVEBLOCKS_PUBLIC_KEY;
  if (!key) {
    throw new Error(
      "Missing environment variable: NEXT_PUBLIC_LIVEBLOCKS_PUBLIC_KEY",
    );
  }
  return key;
}

const client = createClient({
  authEndpoint: "/api/liveblocks-auth",
  throttle: 16, // ~60fps cursor updates
});

/* ── Room context (typed) ─────────────────────────── */

export const {
  suspense: {
    RoomProvider,
    useMyPresence,
    useUpdateMyPresence,
    useOthers,
    useOthersMapped,
    useOther,
    useSelf,
    useBroadcastEvent,
    useEventListener,
    useRoom,
    useStatus,
  },
} = createRoomContext<Presence, Storage, UserMeta, RoomEvent>(client);
