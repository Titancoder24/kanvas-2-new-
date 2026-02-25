"use client";

import { memo, useState, useCallback, useRef, useEffect } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ChevronDown,
  Command,
  Settings,
  Share2,
  GitBranch,
} from "lucide-react";
import clsx from "clsx";

import type { Project } from "@/lib/supabase/types";

/* ── Agent filter config ───────────────────────── */
interface AgentFilter {
  key: string;
  label: string;
  color: string | null;
}

const AGENT_FILTERS: AgentFilter[] = [
  { key: "all", label: "All", color: null },
  { key: "claude", label: "Claude", color: "#ff6b35" },
  { key: "gpt", label: "GPT", color: "#10b981" },
  { key: "gemini", label: "Gemini", color: "#a855f7" },
  { key: "cursor", label: "Cursor", color: "#3b82f6" },
  { key: "human", label: "Human", color: "#64748b" },
];

/* ── Types ─────────────────────────────────────── */
interface CanvasTopBarProps {
  project: Project;
  branches: string[];
  activeBranch: string;
  agentCounts: Record<string, number>;
  activeAgentFilter: string;
  onBranchChange: (branch: string) => void;
  onAgentFilterChange: (filter: string) => void;
  onProjectNameChange?: (name: string) => void;
}

/* ── Editable project name ─────────────────────── */
function EditableProjectName({
  name,
  onChange,
}: {
  name: string;
  onChange?: (name: string) => void;
}) {
  const [isEditing, setIsEditing] = useState(false);
  const [value, setValue] = useState(name);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);

  const handleDoubleClick = useCallback(() => {
    if (onChange) setIsEditing(true);
  }, [onChange]);

  const handleBlur = useCallback(() => {
    setIsEditing(false);
    const trimmed = value.trim();
    if (trimmed && trimmed !== name) {
      onChange?.(trimmed);
    } else {
      setValue(name);
    }
  }, [value, name, onChange]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === "Enter") {
        handleBlur();
      } else if (e.key === "Escape") {
        setValue(name);
        setIsEditing(false);
      }
    },
    [handleBlur, name]
  );

  if (isEditing) {
    return (
      <input
        ref={inputRef}
        className="h-6 rounded border border-border-focus bg-bg-elevated px-1.5 text-[13px] font-semibold text-text-primary outline-none"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onBlur={handleBlur}
        onKeyDown={handleKeyDown}
      />
    );
  }

  return (
    <span
      className="cursor-default select-none text-[13px] font-semibold text-text-primary"
      onDoubleClick={handleDoubleClick}
      title="Double-click to rename"
    >
      {name}
    </span>
  );
}

/* ── Branch selector ───────────────────────────── */
function BranchSelector({
  branches,
  activeBranch,
  onChange,
}: {
  branches: string[];
  activeBranch: string;
  onChange: (branch: string) => void;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      return () =>
        document.removeEventListener("mousedown", handleClickOutside);
    }
    return undefined;
  }, [isOpen]);

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        className="flex items-center gap-1.5 rounded-md bg-bg-elevated px-2 py-1 text-[12px] text-text-secondary transition-colors duration-fast hover:bg-bg-hover hover:text-text-primary"
        onClick={() => setIsOpen(!isOpen)}
      >
        <GitBranch size={12} />
        <span className="max-w-[120px] truncate font-mono">
          {activeBranch}
        </span>
        <ChevronDown size={12} />
      </button>

      {isOpen && (
        <div className="absolute left-0 top-full z-50 mt-1 min-w-[160px] rounded-lg border border-border-primary bg-bg-surface py-1 shadow-elevated">
          {branches.map((branch) => (
            <button
              key={branch}
              type="button"
              className={clsx(
                "flex w-full items-center gap-2 px-3 py-1.5 text-left text-[12px] transition-colors duration-fast",
                branch === activeBranch
                  ? "bg-bg-active text-text-primary"
                  : "text-text-secondary hover:bg-bg-hover hover:text-text-primary"
              )}
              onClick={() => {
                onChange(branch);
                setIsOpen(false);
              }}
            >
              <GitBranch size={11} className="shrink-0 text-text-tertiary" />
              <span className="truncate font-mono">{branch}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/* ── Agent filter pills ────────────────────────── */
function AgentFilterPills({
  activeFilter,
  agentCounts,
  onChange,
}: {
  activeFilter: string;
  agentCounts: Record<string, number>;
  onChange: (filter: string) => void;
}) {
  const totalCount = Object.values(agentCounts).reduce(
    (sum, c) => sum + c,
    0
  );

  return (
    <div className="flex items-center gap-1">
      {AGENT_FILTERS.map((filter) => {
        const isActive = activeFilter === filter.key;
        const count =
          filter.key === "all" ? totalCount : (agentCounts[filter.key] ?? 0);

        return (
          <button
            key={filter.key}
            type="button"
            className={clsx(
              "flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-medium transition-colors duration-fast",
              isActive
                ? "bg-bg-active text-text-primary"
                : "text-text-tertiary hover:bg-bg-hover hover:text-text-secondary"
            )}
            onClick={() => onChange(filter.key)}
          >
            {filter.color && (
              <span
                className="h-2 w-2 shrink-0 rounded-full"
                style={{ backgroundColor: filter.color }}
              />
            )}
            <span>{filter.label}</span>
            {count > 0 && (
              <span
                className={clsx(
                  "ml-0.5 min-w-[18px] rounded-full px-1 text-center text-[10px] leading-[16px]",
                  isActive
                    ? "bg-bg-elevated text-text-secondary"
                    : "bg-bg-elevated/50 text-text-tertiary"
                )}
              >
                {count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

/* ── Presence avatars (placeholder) ────────────── */
function PresenceAvatars() {
  return (
    <div className="flex -space-x-1.5">
      {[0, 1, 2].map((i) => (
        <div
          key={i}
          className="h-6 w-6 rounded-full border-2 border-bg-surface bg-bg-elevated"
        />
      ))}
    </div>
  );
}

/* ── Main top bar ──────────────────────────────── */
function CanvasTopBar({
  project,
  branches,
  activeBranch,
  agentCounts,
  activeAgentFilter,
  onBranchChange,
  onAgentFilterChange,
  onProjectNameChange,
}: CanvasTopBarProps) {
  return (
    <header className="flex h-12 shrink-0 items-center justify-between border-b border-border-primary bg-bg-surface px-3">
      {/* ── Left section ────────────────────────── */}
      <div className="flex items-center gap-3">
        <Link
          href="/dashboard"
          className="flex h-7 w-7 items-center justify-center rounded-md text-text-secondary transition-colors duration-fast hover:bg-bg-hover hover:text-text-primary"
          aria-label="Back to dashboard"
        >
          <ArrowLeft size={16} />
        </Link>

        <div className="h-4 w-px bg-border-secondary" />

        <EditableProjectName
          name={project.name}
          onChange={onProjectNameChange}
        />

        <BranchSelector
          branches={branches}
          activeBranch={activeBranch}
          onChange={onBranchChange}
        />
      </div>

      {/* ── Center section ──────────────────────── */}
      <div className="absolute left-1/2 -translate-x-1/2">
        <AgentFilterPills
          activeFilter={activeAgentFilter}
          agentCounts={agentCounts}
          onChange={onAgentFilterChange}
        />
      </div>

      {/* ── Right section ───────────────────────── */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          className="flex h-7 items-center gap-1.5 rounded-md bg-bg-elevated px-2.5 text-[12px] text-text-secondary transition-colors duration-fast hover:bg-bg-hover hover:text-text-primary"
        >
          <Share2 size={13} />
          <span>Share</span>
        </button>

        <button
          type="button"
          className="flex h-7 items-center gap-1.5 rounded-md px-2 text-[12px] text-text-tertiary transition-colors duration-fast hover:bg-bg-hover hover:text-text-secondary"
        >
          <Command size={12} />
          <span className="font-mono">K</span>
        </button>

        <PresenceAvatars />

        <button
          type="button"
          className="flex h-7 w-7 items-center justify-center rounded-md text-text-secondary transition-colors duration-fast hover:bg-bg-hover hover:text-text-primary"
          aria-label="Settings"
        >
          <Settings size={15} />
        </button>
      </div>
    </header>
  );
}

export default memo(CanvasTopBar);
