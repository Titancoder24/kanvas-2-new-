"use client";

import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  X,
  GitBranch,
  RotateCcw,
  GitMerge,
} from "lucide-react";

import type { Commit } from "@/lib/supabase/types";
import {
  CommentSection,
  type CommentWithProfile,
} from "@/components/canvas/comment-section";

/* ── Types ─────────────────────────────────────── */

interface DetailSidebarProps {
  commit: Commit | null;
  open: boolean;
  onClose: () => void;
  comments: CommentWithProfile[];
  currentUserId: string | null;
  onRevert?: (commit: Commit) => void;
  onBranch?: (commit: Commit) => void;
  onCommentAdded?: (comment: CommentWithProfile) => void;
}

/* ── Agent helpers ────────────────────────────── */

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

/* ── Timestamp formatting ─────────────────────── */

function formatTimestamp(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

/* ── Loading skeleton ─────────────────────────── */

function PreviewSkeleton() {
  return (
    <div className="relative w-full" style={{ aspectRatio: "16 / 10" }}>
      <div className="absolute inset-0 rounded-md bg-bg-elevated animate-shimmer bg-gradient-to-r from-bg-elevated via-bg-hover to-bg-elevated bg-[length:200%_100%]" />
    </div>
  );
}

/* ── Main component ───────────────────────────── */

export function DetailSidebar({
  commit,
  open,
  onClose,
  comments,
  currentUserId,
  onRevert,
  onBranch,
  onCommentAdded,
}: DetailSidebarProps) {
  const [previewLoaded, setPreviewLoaded] = useState(false);
  const [showAllFiles, setShowAllFiles] = useState(false);

  /* Derive display values */
  const agentColor = commit ? getAgentColor(commit.agent) : "#64748b";
  const agentLabel = commit ? getAgentLabel(commit.agent) : "";
  const commitIdShort = commit ? commit.id.slice(0, 8) : "";
  const filesChanged = commit?.files_changed ?? [];
  const visibleFiles = showAllFiles ? filesChanged : filesChanged.slice(0, 10);

  /* Reset preview state when commit changes */
  const commitId = commit?.id;
  useMemo(() => {
    setPreviewLoaded(false);
    setShowAllFiles(false);
  }, [commitId]);

  return (
    <AnimatePresence>
      {open && commit && (
        <motion.aside
          initial={{ x: 360 }}
          animate={{ x: 0 }}
          exit={{ x: 360 }}
          transition={{ type: "spring", stiffness: 400, damping: 34 }}
          className="absolute right-0 top-0 z-30 flex w-[360px] flex-col bg-bg-surface"
          style={{
            height: "calc(100vh - 48px - 48px)",
            borderLeft: "1px solid rgba(255,255,255,0.05)",
          }}
        >
          {/* ── Header (52px) ─────────────────────────── */}
          <div className="flex h-[52px] shrink-0 items-center justify-between px-4">
            <span className="text-xs uppercase tracking-wider text-text-tertiary">
              Commit
            </span>
            <button
              type="button"
              onClick={onClose}
              className="flex h-7 w-7 items-center justify-center rounded-full text-text-tertiary transition-colors duration-150 hover:bg-bg-hover hover:text-text-secondary"
              aria-label="Close sidebar"
            >
              <X size={14} />
            </button>
          </div>

          {/* ── Scrollable content ────────────────────── */}
          <div className="flex-1 overflow-y-auto">
            {/* Preview */}
            <div className="px-4">
              <div className="relative w-full overflow-hidden rounded-md border border-border-primary" style={{ aspectRatio: "16 / 10" }}>
                {!previewLoaded && <PreviewSkeleton />}
                {commit.html_preview_path && (
                  <iframe
                    srcDoc={commit.html_preview_path}
                    title="Commit preview"
                    className="absolute inset-0 h-full w-full"
                    sandbox="allow-scripts"
                    onLoad={() => setPreviewLoaded(true)}
                    style={{ opacity: previewLoaded ? 1 : 0 }}
                  />
                )}
                {!commit.html_preview_path && (
                  <div className="absolute inset-0 flex items-center justify-center bg-bg-elevated text-xs text-text-tertiary">
                    No preview available
                  </div>
                )}
              </div>
            </div>

            <div className="flex flex-col gap-5 px-4 pb-6 pt-4">
              {/* ── Agent info ────────────────────────── */}
              <div className="flex items-center gap-3">
                <div
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-white"
                  style={{ backgroundColor: agentColor }}
                >
                  {agentLabel.charAt(0)}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-sm text-text-primary">
                    {agentLabel}
                  </div>
                  {commit.agent_model && (
                    <div className="text-[11px] font-mono text-text-tertiary">
                      {commit.agent_model}
                    </div>
                  )}
                </div>
                <span className="shrink-0 text-[11px] font-mono text-text-tertiary">
                  {formatTimestamp(commit.created_at)}
                </span>
              </div>

              {/* ── Commit message ────────────────────── */}
              <div>
                <h3 className="text-[15px] font-semibold text-text-primary">
                  {commit.message}
                </h3>
                {commit.description && (
                  <p className="mt-1.5 text-[13px] leading-[1.6] text-text-secondary">
                    {commit.description}
                  </p>
                )}
              </div>

              {/* ── Badges ────────────────────────────── */}
              <div className="flex flex-wrap items-center gap-2">
                {/* Branch */}
                <span className="inline-flex items-center gap-1 rounded-md bg-bg-elevated px-2 py-1 text-[11px] font-mono text-text-secondary">
                  <GitBranch size={11} className="text-text-tertiary" />
                  {commit.branch}
                </span>
                {/* Commit ID */}
                <span className="inline-flex items-center rounded-md bg-bg-elevated px-2 py-1 text-[11px] font-mono text-text-tertiary">
                  {commitIdShort}
                </span>
                {/* Merge badge */}
                {commit.is_merge && commit.merge_from_branch && (
                  <span className="inline-flex items-center gap-1 rounded-md bg-accent-muted px-2 py-1 text-[11px] font-mono text-blue-400">
                    <GitMerge size={11} />
                    merge from {commit.merge_from_branch}
                  </span>
                )}
              </div>

              {/* ── Stats grid ────────────────────────── */}
              <div className="grid grid-cols-3 gap-3">
                {/* Lines added */}
                <div className="flex flex-col items-center rounded-lg bg-bg-elevated px-3 py-2.5">
                  <span className="text-[20px] font-mono font-medium text-semantic-green">
                    +{commit.lines_added}
                  </span>
                  <span className="mt-0.5 text-2xs uppercase tracking-wider text-text-tertiary">
                    Added
                  </span>
                </div>
                {/* Lines removed */}
                <div className="flex flex-col items-center rounded-lg bg-bg-elevated px-3 py-2.5">
                  <span className="text-[20px] font-mono font-medium text-semantic-red">
                    &minus;{commit.lines_removed}
                  </span>
                  <span className="mt-0.5 text-2xs uppercase tracking-wider text-text-tertiary">
                    Removed
                  </span>
                </div>
                {/* Files changed */}
                <div className="flex flex-col items-center rounded-lg bg-bg-elevated px-3 py-2.5">
                  <span className="text-[20px] font-mono font-medium text-blue-400">
                    {filesChanged.length}
                  </span>
                  <span className="mt-0.5 text-2xs uppercase tracking-wider text-text-tertiary">
                    Files
                  </span>
                </div>
              </div>

              {/* ── Changed files ─────────────────────── */}
              {filesChanged.length > 0 && (
                <div className="flex flex-col gap-1.5">
                  {visibleFiles.map((filePath) => (
                    <div
                      key={filePath}
                      className="flex items-center gap-2 py-0.5"
                    >
                      <div className="h-1.5 w-1.5 shrink-0 rounded-full bg-blue-400" />
                      <span className="truncate text-[11px] font-mono text-text-secondary">
                        {filePath}
                      </span>
                    </div>
                  ))}
                  {filesChanged.length > 10 && !showAllFiles && (
                    <button
                      type="button"
                      onClick={() => setShowAllFiles(true)}
                      className="mt-1 text-left text-[11px] font-medium text-blue-400 transition-colors duration-150 hover:text-blue-500"
                    >
                      Show all {filesChanged.length} files
                    </button>
                  )}
                </div>
              )}

              {/* ── Divider ──────────────────────────── */}
              <div className="h-px bg-border-primary" />

              {/* ── Action buttons ────────────────────── */}
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => onRevert?.(commit)}
                  className="inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-blue-500/40 text-[13px] font-medium text-blue-400 transition-colors duration-150 hover:bg-blue-500/10"
                >
                  <RotateCcw size={14} />
                  Revert to this
                </button>
                <button
                  type="button"
                  onClick={() => onBranch?.(commit)}
                  className="inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-border-primary text-[13px] font-medium text-text-secondary transition-colors duration-150 hover:bg-bg-hover hover:text-text-primary"
                >
                  <GitBranch size={14} />
                  Branch from here
                </button>
              </div>

              {/* ── Divider ──────────────────────────── */}
              <div className="h-px bg-border-primary" />

              {/* ── Comments ──────────────────────────── */}
              <CommentSection
                commitId={commit.id}
                comments={comments}
                currentUserId={currentUserId}
                onCommentAdded={onCommentAdded}
              />
            </div>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
