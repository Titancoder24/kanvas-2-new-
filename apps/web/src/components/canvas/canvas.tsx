"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useMemo,
  memo,
} from "react";

import type { Commit, Comment, Project } from "@/lib/supabase/types";
import {
  useCanvas,
  getAgentColor,
  type CanvasNode,
  type Connection,
} from "@/hooks/use-canvas";
import {
  computeAutoLayout,
  type LayoutCommit,
} from "@/components/canvas/auto-layout";
import BezierConnections, {
  type BezierConnection,
} from "@/components/canvas/bezier-connections";
import CanvasNodeComponent, {
  NODE_WIDTH,
  NODE_HEIGHT,
} from "@/components/canvas/canvas-node";
import CanvasTopBar from "@/components/canvas/canvas-top-bar";
import Minimap from "@/components/canvas/minimap";

/* ── Constants ─────────────────────────────────── */
const TOP_BAR_HEIGHT = 48;
const TIMELINE_HEIGHT = 48;

/* ── Types ─────────────────────────────────────── */
interface CanvasProps {
  project: Project;
  commits: Commit[];
  comments: Comment[];
}

/* ── Helpers ───────────────────────────────────── */

/** Convert Commit[] to LayoutCommit[] for auto-layout engine. */
function toLayoutCommits(commits: Commit[]): LayoutCommit[] {
  return commits.map((c) => ({
    id: c.id,
    parent_id: c.parent_id,
    branch: c.branch,
    is_merge: c.is_merge,
    merge_from_branch: c.merge_from_branch,
    created_at: c.created_at,
  }));
}

/** Build CanvasNode[] from commits + layout positions. */
function buildCanvasNodes(commits: Commit[]): CanvasNode[] {
  const layoutCommits = toLayoutCommits(commits);
  const positions = computeAutoLayout(layoutCommits);

  return commits.map((commit) => {
    const pos = positions.get(commit.id) ?? { x: 0, y: 0 };
    return { commit, position: pos };
  });
}

/** Build connections from commit parent relationships. */
function buildConnections(
  nodes: CanvasNode[],
  selectedNodeId: string | null
): BezierConnection[] {
  const positionMap = new Map(
    nodes.map((n) => [n.commit.id, n.position])
  );

  const connections: BezierConnection[] = [];

  for (const node of nodes) {
    const { commit, position } = node;
    if (commit.parent_id && positionMap.has(commit.parent_id)) {
      const parentPos = positionMap.get(commit.parent_id)!;
      connections.push({
        id: `${commit.parent_id}-${commit.id}`,
        from: parentPos,
        to: position,
        agentColor: getAgentColor(commit.agent),
        isSelected:
          commit.id === selectedNodeId ||
          commit.parent_id === selectedNodeId,
      });
    }
  }

  return connections;
}

/** Count commits by agent type. */
function computeAgentCounts(commits: Commit[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const c of commits) {
    const key = c.agent.toLowerCase();
    counts[key] = (counts[key] ?? 0) + 1;
  }
  return counts;
}

/** Extract unique branch names from commits. */
function extractBranches(commits: Commit[]): string[] {
  const branchSet = new Set<string>();
  for (const c of commits) {
    branchSet.add(c.branch);
  }
  return Array.from(branchSet);
}

/* ── Canvas background (dot grid) CSS ──────────── */
const DOT_GRID_STYLE: React.CSSProperties = {
  backgroundImage:
    "radial-gradient(circle, currentColor 1px, transparent 1px)",
  backgroundSize: "20px 20px",
  opacity: 0.15,
};

/* ── Main canvas component ─────────────────────── */
function Canvas({ project, commits, comments }: CanvasProps) {
  const canvasRef = useRef<HTMLDivElement>(null);
  const [canvasSize, setCanvasSize] = useState({ width: 0, height: 0 });
  const [activeBranch, setActiveBranch] = useState("main");
  const [activeAgentFilter, setActiveAgentFilter] = useState("all");
  const [isPanning, setIsPanning] = useState(false);
  const [isSpaceDown, setIsSpaceDown] = useState(false);
  const lastMouseRef = useRef({ x: 0, y: 0 });

  /* ── Canvas state ────────────────────────────── */
  const {
    state,
    actions,
    isNodeVisible,
  } = useCanvas();

  /* ── Compute nodes and connections ───────────── */
  const allNodes = useMemo(() => buildCanvasNodes(commits), [commits]);
  const branches = useMemo(() => extractBranches(commits), [commits]);
  const agentCounts = useMemo(() => computeAgentCounts(commits), [commits]);

  /** Filter nodes by branch and agent */
  const filteredNodes = useMemo(() => {
    return allNodes.filter((node) => {
      const branchMatch =
        activeBranch === "all" || node.commit.branch === activeBranch;
      const agentMatch =
        activeAgentFilter === "all" ||
        node.commit.agent.toLowerCase() === activeAgentFilter;
      return branchMatch && agentMatch;
    });
  }, [allNodes, activeBranch, activeAgentFilter]);

  const connections = useMemo(
    () => buildConnections(filteredNodes, state.selectedNodeId),
    [filteredNodes, state.selectedNodeId]
  );

  /** Visible nodes (viewport culling) */
  const visibleNodes = useMemo(() => {
    if (canvasSize.width === 0) return filteredNodes;
    return filteredNodes.filter((node) =>
      isNodeVisible(
        node.position.x,
        node.position.y,
        canvasSize.width,
        canvasSize.height
      )
    );
  }, [filteredNodes, isNodeVisible, canvasSize]);

  /* ── Initialize: set nodes and zoom to fit ──── */
  useEffect(() => {
    actions.setNodes(allNodes);
  }, [allNodes, actions]);

  useEffect(() => {
    if (canvasSize.width > 0 && canvasSize.height > 0 && allNodes.length > 0) {
      actions.zoomToFit(canvasSize.width, canvasSize.height);
    }
    // Only run on initial mount + when canvas resizes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canvasSize.width, canvasSize.height]);

  /* ── Observe canvas resize ───────────────────── */
  useEffect(() => {
    const el = canvasRef.current;
    if (!el) return;

    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        setCanvasSize({ width, height });
      }
    });

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  /* ── Pan handlers ────────────────────────────── */
  const handleMouseDown = useCallback(
    (e: React.MouseEvent) => {
      // Only pan on left click on empty canvas (not on nodes)
      if (e.button !== 0) return;
      if ((e.target as HTMLElement).closest("[data-canvas-node]")) return;

      setIsPanning(true);
      lastMouseRef.current = { x: e.clientX, y: e.clientY };

      // Deselect when clicking empty canvas
      actions.selectNode(null);
    },
    [actions]
  );

  const handleMouseMove = useCallback(
    (e: React.MouseEvent) => {
      if (!isPanning && !isSpaceDown) return;
      if (!isPanning) return;

      const dx = e.clientX - lastMouseRef.current.x;
      const dy = e.clientY - lastMouseRef.current.y;
      lastMouseRef.current = { x: e.clientX, y: e.clientY };

      actions.pan(dx, dy);
    },
    [isPanning, isSpaceDown, actions]
  );

  const handleMouseUp = useCallback(() => {
    setIsPanning(false);
  }, []);

  /* ── Zoom handler (wheel) ────────────────────── */
  const handleWheel = useCallback(
    (e: React.WheelEvent) => {
      // Only zoom with ctrl/meta modifier
      if (!e.ctrlKey && !e.metaKey) {
        // Without modifier, scroll = pan
        actions.pan(-e.deltaX, -e.deltaY);
        return;
      }

      e.preventDefault();
      const rect = canvasRef.current?.getBoundingClientRect();
      if (!rect) return;

      const centerX = e.clientX - rect.left;
      const centerY = e.clientY - rect.top;

      actions.zoom(e.deltaY, centerX, centerY);
    },
    [actions]
  );

  /* ── Touch handlers (pinch zoom) ─────────────── */
  const touchDistRef = useRef<number | null>(null);
  const touchCenterRef = useRef<{ x: number; y: number } | null>(null);

  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    if (e.touches.length === 2) {
      const touch0 = e.touches[0]!;
      const touch1 = e.touches[1]!;
      const dist = Math.hypot(
        touch1.clientX - touch0.clientX,
        touch1.clientY - touch0.clientY
      );
      touchDistRef.current = dist;
      touchCenterRef.current = {
        x: (touch0.clientX + touch1.clientX) / 2,
        y: (touch0.clientY + touch1.clientY) / 2,
      };
    } else if (e.touches.length === 1) {
      const touch = e.touches[0]!;
      setIsPanning(true);
      lastMouseRef.current = { x: touch.clientX, y: touch.clientY };
    }
  }, []);

  const handleTouchMove = useCallback(
    (e: React.TouchEvent) => {
      if (e.touches.length === 2 && touchDistRef.current !== null) {
        e.preventDefault();
        const touch0 = e.touches[0]!;
        const touch1 = e.touches[1]!;
        const dist = Math.hypot(
          touch1.clientX - touch0.clientX,
          touch1.clientY - touch0.clientY
        );

        const delta = (touchDistRef.current - dist) * 2;
        const center = touchCenterRef.current ?? { x: 0, y: 0 };

        const rect = canvasRef.current?.getBoundingClientRect();
        if (rect) {
          actions.zoom(
            delta,
            center.x - rect.left,
            center.y - rect.top
          );
        }

        touchDistRef.current = dist;
        touchCenterRef.current = {
          x: (touch0.clientX + touch1.clientX) / 2,
          y: (touch0.clientY + touch1.clientY) / 2,
        };
      } else if (e.touches.length === 1 && isPanning) {
        const touch = e.touches[0]!;
        const dx = touch.clientX - lastMouseRef.current.x;
        const dy = touch.clientY - lastMouseRef.current.y;
        lastMouseRef.current = { x: touch.clientX, y: touch.clientY };
        actions.pan(dx, dy);
      }
    },
    [actions, isPanning]
  );

  const handleTouchEnd = useCallback(() => {
    touchDistRef.current = null;
    touchCenterRef.current = null;
    setIsPanning(false);
  }, []);

  /* ── Keyboard handlers ───────────────────────── */
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.code === "Space" && !e.repeat) {
        e.preventDefault();
        setIsSpaceDown(true);
      }
    }

    function handleKeyUp(e: KeyboardEvent) {
      if (e.code === "Space") {
        setIsSpaceDown(false);
        setIsPanning(false);
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
    };
  }, []);

  /* ── Node interaction handlers ───────────────── */
  const handleNodeSelect = useCallback(
    (id: string) => {
      actions.selectNode(id);
    },
    [actions]
  );

  const handleNodeHover = useCallback(
    (id: string | null) => {
      actions.hoverNode(id);
    },
    [actions]
  );

  /* ── Minimap navigation ──────────────────────── */
  const handleMinimapNavigate = useCallback(
    (worldX: number, worldY: number) => {
      const { zoom } = state.viewport;
      actions.setViewport({
        x: -worldX * zoom + canvasSize.width / 2,
        y: -worldY * zoom + canvasSize.height / 2,
        zoom,
      });
    },
    [state.viewport, canvasSize, actions]
  );

  /* ── Top bar handlers ────────────────────────── */
  const handleBranchChange = useCallback((branch: string) => {
    setActiveBranch(branch);
  }, []);

  const handleAgentFilterChange = useCallback((filter: string) => {
    setActiveAgentFilter(filter);
  }, []);

  /* ── Viewport transform ──────────────────────── */
  const { x, y, zoom } = state.viewport;
  const transformStyle = `translate(${x}px, ${y}px) scale(${zoom})`;

  /* ── Cursor style ────────────────────────────── */
  const cursorClass = isPanning
    ? "cursor-grabbing"
    : isSpaceDown
      ? "cursor-grab"
      : "";

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-bg-base">
      {/* ── Top bar ────────────────────────────── */}
      <CanvasTopBar
        project={project}
        branches={["all", ...branches]}
        activeBranch={activeBranch}
        agentCounts={agentCounts}
        activeAgentFilter={activeAgentFilter}
        onBranchChange={handleBranchChange}
        onAgentFilterChange={handleAgentFilterChange}
      />

      {/* ── Canvas area ────────────────────────── */}
      <div
        ref={canvasRef}
        className={`relative flex-1 overflow-hidden text-text-tertiary ${cursorClass}`}
        style={{
          height: `calc(100vh - ${TOP_BAR_HEIGHT}px - ${TIMELINE_HEIGHT}px)`,
          ...DOT_GRID_STYLE,
        }}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onWheel={handleWheel}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        {/* ── SVG bezier layer (underneath) ────── */}
        <BezierConnections
          connections={connections}
          viewport={state.viewport}
        />

        {/* ── HTML node layer (on top) ─────────── */}
        <div
          className="absolute left-0 top-0 origin-top-left"
          style={{
            transform: transformStyle,
            willChange: "transform",
          }}
        >
          {visibleNodes.map((node) => (
            <div
              key={node.commit.id}
              data-canvas-node
              className="absolute"
              style={{
                left: node.position.x,
                top: node.position.y,
              }}
            >
              <CanvasNodeComponent
                commit={node.commit}
                isSelected={state.selectedNodeId === node.commit.id}
                isHovered={state.hoveredNodeId === node.commit.id}
                onSelect={handleNodeSelect}
                onHover={handleNodeHover}
              />
            </div>
          ))}
        </div>

        {/* ── Minimap ──────────────────────────── */}
        <Minimap
          nodes={filteredNodes}
          viewport={state.viewport}
          canvasWidth={canvasSize.width}
          canvasHeight={canvasSize.height}
          onNavigate={handleMinimapNavigate}
        />
      </div>

      {/* ── Timeline bar (placeholder) ─────────── */}
      <div
        className="shrink-0 border-t border-border-primary bg-bg-surface"
        style={{ height: TIMELINE_HEIGHT }}
      >
        <div className="flex h-full items-center px-4">
          <span className="text-[12px] text-text-tertiary">
            {commits.length} commit{commits.length !== 1 ? "s" : ""} &middot;{" "}
            {branches.length} branch{branches.length !== 1 ? "es" : ""}
          </span>
          <div className="ml-auto text-[11px] font-mono text-text-tertiary">
            {Math.round(zoom * 100)}%
          </div>
        </div>
      </div>
    </div>
  );
}

export default memo(Canvas);
