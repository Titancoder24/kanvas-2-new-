"use client";

import { useReducer, useCallback, useMemo } from "react";
import type { Commit } from "@/lib/supabase/types";
import type { NodePosition } from "@/components/canvas/auto-layout";

/* ── Constants ─────────────────────────────────── */
const MIN_ZOOM = 0.1;
const MAX_ZOOM = 3.0;
const NODE_WIDTH = 264;
const NODE_HEIGHT = 220;

/* ── Types ─────────────────────────────────────── */
export interface Viewport {
  x: number;
  y: number;
  zoom: number;
}

export interface CanvasNode {
  commit: Commit;
  position: NodePosition;
}

export interface Connection {
  from: NodePosition;
  to: NodePosition;
  agentColor: string;
  isSelected: boolean;
}

export interface CanvasState {
  nodes: CanvasNode[];
  connections: Connection[];
  viewport: Viewport;
  selectedNodeId: string | null;
  hoveredNodeId: string | null;
}

/* ── Action types ──────────────────────────────── */
export type CanvasAction =
  | { type: "SET_VIEWPORT"; payload: Viewport }
  | { type: "PAN"; payload: { dx: number; dy: number } }
  | { type: "ZOOM"; payload: { delta: number; centerX: number; centerY: number } }
  | { type: "SELECT_NODE"; payload: string | null }
  | { type: "HOVER_NODE"; payload: string | null }
  | { type: "ADD_NODE"; payload: CanvasNode }
  | { type: "SET_NODES"; payload: CanvasNode[] }
  | { type: "SET_CONNECTIONS"; payload: Connection[] }
  | { type: "ZOOM_TO_FIT"; payload: { canvasWidth: number; canvasHeight: number } };

/* ── Reducer ───────────────────────────────────── */
function clampZoom(zoom: number): number {
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom));
}

export function canvasReducer(
  state: CanvasState,
  action: CanvasAction
): CanvasState {
  switch (action.type) {
    case "SET_VIEWPORT":
      return {
        ...state,
        viewport: {
          ...action.payload,
          zoom: clampZoom(action.payload.zoom),
        },
      };

    case "PAN":
      return {
        ...state,
        viewport: {
          ...state.viewport,
          x: state.viewport.x + action.payload.dx,
          y: state.viewport.y + action.payload.dy,
        },
      };

    case "ZOOM": {
      const { delta, centerX, centerY } = action.payload;
      const oldZoom = state.viewport.zoom;
      const newZoom = clampZoom(oldZoom * (1 - delta * 0.001));

      // Zoom toward cursor position
      const scale = newZoom / oldZoom;
      const newX = centerX - (centerX - state.viewport.x) * scale;
      const newY = centerY - (centerY - state.viewport.y) * scale;

      return {
        ...state,
        viewport: { x: newX, y: newY, zoom: newZoom },
      };
    }

    case "SELECT_NODE":
      return { ...state, selectedNodeId: action.payload };

    case "HOVER_NODE":
      return { ...state, hoveredNodeId: action.payload };

    case "ADD_NODE":
      return {
        ...state,
        nodes: [...state.nodes, action.payload],
      };

    case "SET_NODES":
      return { ...state, nodes: action.payload };

    case "SET_CONNECTIONS":
      return { ...state, connections: action.payload };

    case "ZOOM_TO_FIT": {
      const { canvasWidth, canvasHeight } = action.payload;
      const { nodes } = state;

      if (nodes.length === 0) {
        return {
          ...state,
          viewport: { x: canvasWidth / 2, y: canvasHeight / 2, zoom: 1 },
        };
      }

      let minX = Infinity;
      let minY = Infinity;
      let maxX = -Infinity;
      let maxY = -Infinity;

      for (const node of nodes) {
        const { x, y } = node.position;
        minX = Math.min(minX, x);
        minY = Math.min(minY, y);
        maxX = Math.max(maxX, x + NODE_WIDTH);
        maxY = Math.max(maxY, y + NODE_HEIGHT);
      }

      const contentWidth = maxX - minX;
      const contentHeight = maxY - minY;
      const padding = 80;

      const scaleX = (canvasWidth - padding * 2) / contentWidth;
      const scaleY = (canvasHeight - padding * 2) / contentHeight;
      const zoom = clampZoom(Math.min(scaleX, scaleY, 1.0));

      const centerContentX = (minX + maxX) / 2;
      const centerContentY = (minY + maxY) / 2;

      const x = canvasWidth / 2 - centerContentX * zoom;
      const y = canvasHeight / 2 - centerContentY * zoom;

      return {
        ...state,
        viewport: { x, y, zoom },
      };
    }

    default:
      return state;
  }
}

/* ── Initial state ─────────────────────────────── */
export const initialCanvasState: CanvasState = {
  nodes: [],
  connections: [],
  viewport: { x: 0, y: 0, zoom: 1 },
  selectedNodeId: null,
  hoveredNodeId: null,
};

/* ── Hook ──────────────────────────────────────── */
export function useCanvas(initial?: Partial<CanvasState>) {
  const [state, dispatch] = useReducer(canvasReducer, {
    ...initialCanvasState,
    ...initial,
  });

  /* ── Coordinate conversions ──────────────────── */

  /** Convert screen pixel coordinates to canvas (world) coordinates. */
  const screenToCanvas = useCallback(
    (screenX: number, screenY: number): { x: number; y: number } => {
      const { x, y, zoom } = state.viewport;
      return {
        x: (screenX - x) / zoom,
        y: (screenY - y) / zoom,
      };
    },
    [state.viewport]
  );

  /** Convert canvas (world) coordinates to screen pixel coordinates. */
  const canvasToScreen = useCallback(
    (canvasX: number, canvasY: number): { x: number; y: number } => {
      const { x, y, zoom } = state.viewport;
      return {
        x: canvasX * zoom + x,
        y: canvasY * zoom + y,
      };
    },
    [state.viewport]
  );

  /** Get visible bounds in canvas coordinates. */
  const getVisibleBounds = useCallback(
    (canvasWidth: number, canvasHeight: number) => {
      const topLeft = screenToCanvas(0, 0);
      const bottomRight = screenToCanvas(canvasWidth, canvasHeight);
      return {
        minX: topLeft.x,
        minY: topLeft.y,
        maxX: bottomRight.x,
        maxY: bottomRight.y,
      };
    },
    [screenToCanvas]
  );

  /** Check if a node is visible in the current viewport. */
  const isNodeVisible = useCallback(
    (
      nodeX: number,
      nodeY: number,
      canvasWidth: number,
      canvasHeight: number
    ): boolean => {
      const bounds = getVisibleBounds(canvasWidth, canvasHeight);
      // Add generous margin for nodes partially visible
      const margin = 300;
      return (
        nodeX + NODE_WIDTH > bounds.minX - margin &&
        nodeX < bounds.maxX + margin &&
        nodeY + NODE_HEIGHT > bounds.minY - margin &&
        nodeY < bounds.maxY + margin
      );
    },
    [getVisibleBounds]
  );

  /* ── Convenience dispatchers ─────────────────── */

  const setViewport = useCallback(
    (viewport: Viewport) => dispatch({ type: "SET_VIEWPORT", payload: viewport }),
    []
  );

  const pan = useCallback(
    (dx: number, dy: number) => dispatch({ type: "PAN", payload: { dx, dy } }),
    []
  );

  const zoom = useCallback(
    (delta: number, centerX: number, centerY: number) =>
      dispatch({ type: "ZOOM", payload: { delta, centerX, centerY } }),
    []
  );

  const selectNode = useCallback(
    (id: string | null) => dispatch({ type: "SELECT_NODE", payload: id }),
    []
  );

  const hoverNode = useCallback(
    (id: string | null) => dispatch({ type: "HOVER_NODE", payload: id }),
    []
  );

  const setNodes = useCallback(
    (nodes: CanvasNode[]) => dispatch({ type: "SET_NODES", payload: nodes }),
    []
  );

  const setConnections = useCallback(
    (connections: Connection[]) =>
      dispatch({ type: "SET_CONNECTIONS", payload: connections }),
    []
  );

  const zoomToFit = useCallback(
    (canvasWidth: number, canvasHeight: number) =>
      dispatch({
        type: "ZOOM_TO_FIT",
        payload: { canvasWidth, canvasHeight },
      }),
    []
  );

  const actions = useMemo(
    () => ({
      setViewport,
      pan,
      zoom,
      selectNode,
      hoverNode,
      setNodes,
      setConnections,
      zoomToFit,
    }),
    [setViewport, pan, zoom, selectNode, hoverNode, setNodes, setConnections, zoomToFit]
  );

  return {
    state,
    dispatch,
    actions,
    screenToCanvas,
    canvasToScreen,
    getVisibleBounds,
    isNodeVisible,
  } as const;
}

/* ── Agent color map ───────────────────────────── */
export const AGENT_COLORS: Record<string, string> = {
  claude: "#ff6b35",
  gpt: "#10b981",
  gemini: "#a855f7",
  cursor: "#3b82f6",
  human: "#64748b",
};

const DEFAULT_AGENT_COLOR = "#64748b";

export function getAgentColor(agent: string): string {
  const normalized = agent.toLowerCase();
  return AGENT_COLORS[normalized] ?? DEFAULT_AGENT_COLOR;
}
