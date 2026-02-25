"use client";

import { useState, useCallback, useRef, useMemo, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { PlayCircle } from "lucide-react";

import type { Commit } from "@/lib/supabase/types";
import { relativeTime } from "@/lib/utils/relative-time";

/* ── Types ─────────────────────────────────────── */

interface TimelineBarProps {
  commits: Commit[];
  selectedCommitId: string | null;
  onCommitSelect: (commitId: string) => void;
  onReplay?: () => void;
  isReplaying?: boolean;
  replayProgress?: { current: number; total: number } | null;
}

type TimeRange = "1h" | "8h" | "24h" | "7d" | "All";

/* ── Agent colors ──────────────────────────────── */

const AGENT_COLORS: Record<string, string> = {
  claude: "#ff6b35",
  gpt: "#10b981",
  gemini: "#a855f7",
  cursor: "#3b82f6",
  human: "#64748b",
};

function getAgentColor(agent: string): string {
  return AGENT_COLORS[agent.toLowerCase()] ?? "#64748b";
}

function getAgentLabel(agent: string): string {
  const map: Record<string, string> = {
    claude: "Claude",
    gpt: "GPT",
    gemini: "Gemini",
    cursor: "Cursor",
    human: "Human",
  };
  return map[agent.toLowerCase()] ?? agent;
}

/* ── Time range filtering ──────────────────────── */

const TIME_RANGES: TimeRange[] = ["1h", "8h", "24h", "7d", "All"];

function getTimeRangeMs(range: TimeRange): number | null {
  switch (range) {
    case "1h":
      return 60 * 60 * 1000;
    case "8h":
      return 8 * 60 * 60 * 1000;
    case "24h":
      return 24 * 60 * 60 * 1000;
    case "7d":
      return 7 * 24 * 60 * 60 * 1000;
    case "All":
      return null;
  }
}

/* ── Tooltip component ─────────────────────────── */

function DotTooltip({ commit }: { commit: Commit }) {
  const agentColor = getAgentColor(commit.agent);
  const agentLabel = getAgentLabel(commit.agent);
  const truncatedMessage =
    commit.message.length > 40
      ? commit.message.slice(0, 40) + "..."
      : commit.message;

  return (
    <motion.div
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 4 }}
      transition={{ duration: 0.15, ease: "easeOut" }}
      className="absolute bottom-full left-1/2 z-50 mb-2 -translate-x-1/2 whitespace-nowrap rounded-lg bg-bg-elevated p-3 shadow-elevated"
      style={{ borderLeft: `2px solid ${agentColor}` }}
    >
      <div className="flex items-center gap-2">
        <div
          className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[9px] font-bold text-white"
          style={{ backgroundColor: agentColor }}
        >
          {agentLabel.charAt(0)}
        </div>
        <span className="text-xs font-medium text-text-primary">
          {agentLabel}
        </span>
      </div>
      <p className="mt-1 text-[12px] text-text-secondary">
        {truncatedMessage}
      </p>
      <span className="mt-1 block text-[11px] font-mono text-text-tertiary">
        {relativeTime(commit.created_at)}
      </span>
    </motion.div>
  );
}

/* ── Vertical separator ────────────────────────── */

function Separator() {
  return <div className="h-5 w-px shrink-0 bg-border-primary" />;
}

/* ── Time range buttons ────────────────────────── */

function TimeRangeButtons({
  active,
  onChange,
}: {
  active: TimeRange;
  onChange: (range: TimeRange) => void;
}) {
  return (
    <div className="flex items-center gap-0.5">
      {TIME_RANGES.map((range) => {
        const isActive = active === range;
        return (
          <button
            key={range}
            type="button"
            onClick={() => onChange(range)}
            className={`flex h-[26px] items-center rounded-md px-2 text-[11px] font-mono transition-colors duration-150 ${
              isActive
                ? "bg-bg-active text-blue-400"
                : "text-text-tertiary hover:bg-bg-hover hover:text-text-secondary"
            }`}
            style={
              isActive ? { border: "1px solid rgba(59,130,246,0.3)" } : undefined
            }
          >
            {range}
          </button>
        );
      })}
    </div>
  );
}

/* ── Dot track ─────────────────────────────────── */

function DotTrack({
  commits,
  selectedCommitId,
  onCommitSelect,
}: {
  commits: Commit[];
  selectedCommitId: string | null;
  onCommitSelect: (commitId: string) => void;
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [hoveredDotId, setHoveredDotId] = useState<string | null>(null);

  /* Compute dot positions: spread evenly across track width */
  const dotPositions = useMemo((): { commit: Commit; pct: number }[] => {
    if (commits.length === 0) return [];

    const first = commits[0];
    if (!first) return [];
    if (commits.length === 1) return [{ commit: first, pct: 50 }];

    const sorted = [...commits].sort(
      (a, b) =>
        new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
    );

    const firstSorted = sorted[0];
    const lastSorted = sorted[sorted.length - 1];
    if (!firstSorted || !lastSorted) return [];

    const minTime = new Date(firstSorted.created_at).getTime();
    const maxTime = new Date(lastSorted.created_at).getTime();
    const range = maxTime - minTime || 1;

    return sorted.map((c) => {
      const t = new Date(c.created_at).getTime();
      const pct = ((t - minTime) / range) * 90 + 5; // 5% to 95%
      return { commit: c, pct };
    });
  }, [commits]);

  return (
    <div
      ref={trackRef}
      className="relative flex flex-1 items-center"
      style={{ minWidth: 0 }}
    >
      {/* Track line */}
      <div className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-border-primary" />

      {/* Dots */}
      {dotPositions.map(({ commit, pct }) => {
        const isSelected = commit.id === selectedCommitId;
        const isHovered = commit.id === hoveredDotId;
        const agentColor = getAgentColor(commit.agent);

        return (
          <div
            key={commit.id}
            className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2"
            style={{ left: `${pct}%` }}
          >
            {/* Tooltip */}
            <AnimatePresence>
              {isHovered && <DotTooltip commit={commit} />}
            </AnimatePresence>

            {/* Dot */}
            <button
              type="button"
              onClick={() => onCommitSelect(commit.id)}
              onMouseEnter={() => setHoveredDotId(commit.id)}
              onMouseLeave={() => setHoveredDotId(null)}
              className="relative flex items-center justify-center transition-all duration-150"
              style={{
                width: isSelected ? 11 : 8,
                height: isSelected ? 11 : 8,
              }}
              aria-label={`Commit: ${commit.message.slice(0, 30)}`}
            >
              <div
                className="rounded-full transition-all duration-150"
                style={{
                  width: "100%",
                  height: "100%",
                  backgroundColor: agentColor,
                  opacity: isHovered || isSelected ? 1 : 0.35,
                  boxShadow: isSelected
                    ? `0 0 0 2px rgba(255,255,255,0.9), 0 0 12px ${agentColor}`
                    : undefined,
                }}
              />
            </button>
          </div>
        );
      })}
    </div>
  );
}

/* ── Main component ────────────────────────────── */

export function TimelineBar({
  commits,
  selectedCommitId,
  onCommitSelect,
  onReplay,
  isReplaying = false,
  replayProgress = null,
}: TimelineBarProps) {
  const [activeRange, setActiveRange] = useState<TimeRange>("All");

  /* Filter commits by time range */
  const filteredCommits = useMemo(() => {
    const rangeMs = getTimeRangeMs(activeRange);
    if (!rangeMs) return commits;

    const cutoff = Date.now() - rangeMs;
    return commits.filter(
      (c) => new Date(c.created_at).getTime() >= cutoff
    );
  }, [commits, activeRange]);

  const handleReplay = useCallback(() => {
    onReplay?.();
  }, [onReplay]);

  return (
    <footer
      className="flex h-12 shrink-0 items-center gap-3 bg-bg-surface px-4"
      style={{ borderTop: "1px solid rgba(255,255,255,0.05)" }}
    >
      {/* Timeline label */}
      <span className="shrink-0 text-[11px] uppercase tracking-wider text-text-tertiary">
        Timeline
      </span>

      <Separator />

      {/* Replay button */}
      <button
        type="button"
        onClick={handleReplay}
        className="flex shrink-0 items-center justify-center text-text-secondary transition-colors duration-150 hover:text-blue-400"
        aria-label="Replay timeline"
      >
        <PlayCircle size={16} />
      </button>

      <Separator />

      {/* Time range buttons */}
      <TimeRangeButtons active={activeRange} onChange={setActiveRange} />

      {/* Dot track */}
      <DotTrack
        commits={filteredCommits}
        selectedCommitId={selectedCommitId}
        onCommitSelect={onCommitSelect}
      />

      {/* Replay status */}
      <AnimatePresence>
        {isReplaying && replayProgress && (
          <motion.span
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="shrink-0 text-[11px] font-mono text-blue-400"
          >
            Replaying {replayProgress.current}/{replayProgress.total}
          </motion.span>
        )}
      </AnimatePresence>
    </footer>
  );
}
