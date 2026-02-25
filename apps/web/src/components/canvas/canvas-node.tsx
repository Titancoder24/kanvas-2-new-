"use client";

import { memo, useState, useCallback } from "react";
import { motion } from "framer-motion";
import { FileX, GitBranch } from "lucide-react";

import { relativeTime } from "@/lib/utils/relative-time";
import type { Commit } from "@/lib/supabase/types";

/* ── Constants ─────────────────────────────────── */
const NODE_WIDTH = 264;
const NODE_HEIGHT = 220;
const PREVIEW_HEIGHT = 145;
const META_HEIGHT = NODE_HEIGHT - PREVIEW_HEIGHT;

const IFRAME_WIDTH = 825;
const IFRAME_HEIGHT = 453;
const IFRAME_SCALE = 0.32;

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

function getAgentDisplayName(agent: string): string {
  const lower = agent.toLowerCase();
  const names: Record<string, string> = {
    claude: "Claude",
    gpt: "GPT",
    gemini: "Gemini",
    cursor: "Cursor",
    human: "Human",
  };
  return names[lower] ?? agent;
}

/* ── Types ─────────────────────────────────────── */
interface CanvasNodeProps {
  commit: Commit;
  isSelected: boolean;
  isHovered: boolean;
  isNew?: boolean;
  onSelect: (id: string) => void;
  onHover: (id: string | null) => void;
}

/* ── Preview area ──────────────────────────────── */
const PreviewArea = memo(function PreviewArea({
  htmlPath,
  isMerge,
}: {
  htmlPath: string | null;
  isMerge: boolean;
}) {
  const [status, setStatus] = useState<"loading" | "loaded" | "error">(
    htmlPath ? "loading" : "error"
  );

  const handleLoad = useCallback(() => setStatus("loaded"), []);
  const handleError = useCallback(() => setStatus("error"), []);

  return (
    <div
      className="relative overflow-hidden rounded-t-[10px]"
      style={{ height: PREVIEW_HEIGHT }}
    >
      {/* Loading skeleton */}
      {status === "loading" && (
        <div className="absolute inset-0 animate-pulse-soft bg-bg-elevated" />
      )}

      {/* Error state */}
      {status === "error" && (
        <div className="flex h-full flex-col items-center justify-center gap-2 bg-bg-elevated">
          <FileX size={24} className="text-text-tertiary" />
          <span className="text-[11px] text-text-tertiary">
            Preview unavailable
          </span>
        </div>
      )}

      {/* Sandboxed iframe */}
      {htmlPath && status !== "error" && (
        <div
          style={{
            width: IFRAME_WIDTH * IFRAME_SCALE,
            height: IFRAME_HEIGHT * IFRAME_SCALE,
            overflow: "hidden",
          }}
        >
          <iframe
            srcDoc={htmlPath}
            sandbox="allow-scripts"
            title="Commit preview"
            loading="lazy"
            onLoad={handleLoad}
            onError={handleError}
            style={{
              width: IFRAME_WIDTH,
              height: IFRAME_HEIGHT,
              transform: `scale(${IFRAME_SCALE})`,
              transformOrigin: "top left",
              border: "none",
              pointerEvents: "none",
            }}
          />
        </div>
      )}

      {/* Merge badge */}
      {isMerge && (
        <div className="absolute right-2 top-2 rounded bg-blue-500/90 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-white">
          MERGE
        </div>
      )}
    </div>
  );
});

/* ── Metadata area ─────────────────────────────── */
const MetadataArea = memo(function MetadataArea({
  commit,
}: {
  commit: Commit;
}) {
  const agentColor = getAgentColor(commit.agent);
  const agentName = getAgentDisplayName(commit.agent);
  const timestamp = relativeTime(commit.created_at);

  return (
    <div
      className="flex flex-col justify-between"
      style={{
        height: META_HEIGHT,
        padding: "10px 14px",
      }}
    >
      {/* Row 1: Agent + timestamp */}
      <div className="flex items-center gap-2">
        {/* Agent avatar */}
        <div
          className="flex h-5 w-5 shrink-0 items-center justify-center rounded-[4px] text-[9px] font-bold text-white"
          style={{ backgroundColor: agentColor }}
        >
          {agentName.charAt(0)}
        </div>
        <span className="truncate text-[12px] text-text-secondary">
          {agentName}
        </span>
        <span className="ml-auto shrink-0 font-mono text-[11px] text-text-tertiary">
          {timestamp}
        </span>
      </div>

      {/* Row 2: Commit message */}
      <p
        className="text-[12px] font-medium leading-[1.35] text-text-primary"
        style={{
          display: "-webkit-box",
          WebkitLineClamp: 2,
          WebkitBoxOrient: "vertical",
          overflow: "hidden",
        }}
      >
        {commit.message}
      </p>

      {/* Row 3: Branch + line changes */}
      <div className="flex items-center gap-2">
        {/* Branch badge */}
        <div className="flex items-center gap-1 rounded-full bg-bg-elevated px-2 py-0.5">
          <GitBranch size={10} className="text-text-tertiary" />
          <span className="font-mono text-[10px] text-text-tertiary">
            {commit.branch}
          </span>
        </div>

        {/* Line changes */}
        <div className="ml-auto flex items-center gap-1.5">
          <span className="font-mono text-[11px] text-semantic-green">
            +{commit.lines_added}
          </span>
          <span className="font-mono text-[11px] text-semantic-red">
            &minus;{commit.lines_removed}
          </span>
        </div>
      </div>
    </div>
  );
});

/* ── Spring animation config ───────────────────── */
const nodeAppearVariants = {
  hidden: { scale: 0, opacity: 0 },
  visible: {
    scale: 1,
    opacity: 1,
    transition: {
      type: "spring",
      stiffness: 260,
      damping: 20,
      duration: 0.5,
    },
  },
};

/* ── Main component ────────────────────────────── */
function CanvasNode({
  commit,
  isSelected,
  isHovered,
  isNew = false,
  onSelect,
  onHover,
}: CanvasNodeProps) {
  const handleClick = useCallback(() => {
    onSelect(commit.id);
  }, [commit.id, onSelect]);

  const handleMouseEnter = useCallback(() => {
    onHover(commit.id);
  }, [commit.id, onHover]);

  const handleMouseLeave = useCallback(() => {
    onHover(null);
  }, [onHover]);

  /* ── Dynamic styles ──────────────────────────── */
  const borderColor = isSelected
    ? "rgba(59,130,246,0.35)"
    : isHovered
      ? "rgba(255,255,255,0.12)"
      : "rgba(255,255,255,0.08)";

  const boxShadow = isSelected
    ? "0 4px 16px rgba(0,0,0,0.5), 0 2px 6px rgba(0,0,0,0.4), 0 0 20px rgba(59,130,246,0.25)"
    : isHovered
      ? "0 4px 16px rgba(0,0,0,0.5), 0 2px 6px rgba(0,0,0,0.4), 0 0 12px rgba(59,130,246,0.08)"
      : "0 4px 16px rgba(0,0,0,0.5), 0 2px 6px rgba(0,0,0,0.4)";

  const translateY = isSelected ? -3 : 0;

  return (
    <motion.div
      className="absolute cursor-pointer select-none bg-bg-card"
      style={{
        width: NODE_WIDTH,
        height: NODE_HEIGHT,
        borderRadius: 10,
        border: `1px solid ${borderColor}`,
        boxShadow,
        willChange: "transform",
      }}
      initial={isNew ? "hidden" : false}
      animate={
        isNew
          ? "visible"
          : {
              y: translateY,
              transition: { type: "spring", stiffness: 300, damping: 25 },
            }
      }
      variants={isNew ? nodeAppearVariants : undefined}
      onClick={handleClick}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      <PreviewArea
        htmlPath={commit.html_preview_path}
        isMerge={commit.is_merge}
      />
      <MetadataArea commit={commit} />
    </motion.div>
  );
}

export default memo(CanvasNode);
export { NODE_WIDTH, NODE_HEIGHT };
export type { CanvasNodeProps };
