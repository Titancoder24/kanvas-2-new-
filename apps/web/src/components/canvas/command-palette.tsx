"use client";

import {
  useState,
  useEffect,
  useCallback,
  useRef,
  useMemo,
} from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Search, SearchX, CornerDownLeft, GitBranch } from "lucide-react";

import type { Commit } from "@/lib/supabase/types";
import { relativeTime } from "@/lib/utils/relative-time";

/* ── Types ─────────────────────────────────────── */

interface CommandPaletteProps {
  commits: Commit[];
  onSelect: (commit: Commit) => void;
}

interface SearchResult {
  type: "commit" | "branch" | "file";
  commit: Commit;
  label: string;
  /** Secondary metadata line */
  meta: string;
}

/* ── Agent helpers ─────────────────────────────── */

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

/* ── Section header ────────────────────────────── */

function SectionHeader({ label }: { label: string }) {
  return (
    <div className="px-3 pb-1 pt-3">
      <span className="text-[11px] uppercase tracking-wider text-text-tertiary">
        {label}
      </span>
    </div>
  );
}

/* ── Result row ────────────────────────────────── */

function ResultRow({
  result,
  isActive,
  onSelect,
  onMouseEnter,
}: {
  result: SearchResult;
  isActive: boolean;
  onSelect: () => void;
  onMouseEnter: () => void;
}) {
  const agentColor = getAgentColor(result.commit.agent);
  const agentLabel = getAgentLabel(result.commit.agent);

  return (
    <button
      type="button"
      onClick={onSelect}
      onMouseEnter={onMouseEnter}
      className={`flex h-[44px] w-full items-center gap-3 px-3 text-left transition-colors duration-100 ${
        isActive ? "bg-bg-hover" : ""
      }`}
    >
      {/* Agent avatar */}
      <div
        className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[9px] font-bold text-white"
        style={{ backgroundColor: agentColor }}
      >
        {agentLabel.charAt(0)}
      </div>

      {/* Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-[13px] text-text-primary">
          {result.label}
        </span>
        <span className="truncate text-[11px] font-mono text-text-tertiary">
          {result.meta}
        </span>
      </div>

      {/* Enter hint */}
      {isActive && (
        <CornerDownLeft size={12} className="shrink-0 text-text-tertiary" />
      )}
    </button>
  );
}

/* ── Empty state ───────────────────────────────── */

function EmptyState({ query }: { query: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-12">
      <SearchX size={32} className="text-text-tertiary" />
      <p className="mt-3 text-sm text-text-tertiary">No results</p>
      <p className="mt-1 text-[12px] text-text-tertiary">
        No matches for &ldquo;{query}&rdquo;. Try a different search term.
      </p>
    </div>
  );
}

/* ── Search / filter logic ─────────────────────── */

function buildResults(commits: Commit[], query: string): SearchResult[] {
  const q = query.toLowerCase().trim();
  if (!q) {
    // Show recent commits when no query
    const sorted = [...commits]
      .sort(
        (a, b) =>
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      )
      .slice(0, 8);

    return sorted.map((c) => ({
      type: "commit" as const,
      commit: c,
      label: c.message,
      meta: `${c.branch} · ${getAgentLabel(c.agent)} · ${relativeTime(c.created_at)}`,
    }));
  }

  const results: SearchResult[] = [];
  const seenCommitIds = new Set<string>();

  // Search commits by message
  for (const c of commits) {
    if (c.message.toLowerCase().includes(q)) {
      if (!seenCommitIds.has(c.id)) {
        seenCommitIds.add(c.id);
        results.push({
          type: "commit",
          commit: c,
          label: c.message,
          meta: `${c.branch} · ${getAgentLabel(c.agent)} · ${relativeTime(c.created_at)}`,
        });
      }
    }
  }

  // Search by branch name
  for (const c of commits) {
    if (c.branch.toLowerCase().includes(q) && !seenCommitIds.has(c.id)) {
      seenCommitIds.add(c.id);
      results.push({
        type: "branch",
        commit: c,
        label: c.branch,
        meta: `${c.message.slice(0, 40)} · ${getAgentLabel(c.agent)} · ${relativeTime(c.created_at)}`,
      });
    }
  }

  // Search by agent name
  for (const c of commits) {
    const agentLabel = getAgentLabel(c.agent);
    if (agentLabel.toLowerCase().includes(q) && !seenCommitIds.has(c.id)) {
      seenCommitIds.add(c.id);
      results.push({
        type: "commit",
        commit: c,
        label: c.message,
        meta: `${c.branch} · ${agentLabel} · ${relativeTime(c.created_at)}`,
      });
    }
  }

  // Search by file path
  for (const c of commits) {
    if (!seenCommitIds.has(c.id)) {
      const matchedFile = c.files_changed.find((f) =>
        f.toLowerCase().includes(q)
      );
      if (matchedFile) {
        seenCommitIds.add(c.id);
        results.push({
          type: "file",
          commit: c,
          label: matchedFile,
          meta: `${c.message.slice(0, 30)} · ${c.branch} · ${relativeTime(c.created_at)}`,
        });
      }
    }
  }

  return results;
}

/* ── Group results by type ─────────────────────── */

interface GroupedResults {
  commits: SearchResult[];
  branches: SearchResult[];
  files: SearchResult[];
}

function groupResults(results: SearchResult[]): GroupedResults {
  const grouped: GroupedResults = {
    commits: [],
    branches: [],
    files: [],
  };

  for (const r of results) {
    switch (r.type) {
      case "commit":
        grouped.commits.push(r);
        break;
      case "branch":
        grouped.branches.push(r);
        break;
      case "file":
        grouped.files.push(r);
        break;
    }
  }

  return grouped;
}

/* ── Main component ────────────────────────────── */

export function CommandPalette({ commits, onSelect }: CommandPaletteProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  /* Build results */
  const results = useMemo(() => buildResults(commits, query), [commits, query]);

  const grouped = useMemo(() => {
    if (query.trim()) return groupResults(results);
    return null;
  }, [results, query]);

  /* Flat list for keyboard navigation */
  const flatResults = useMemo(() => {
    if (!grouped) return results; // recent commits, no grouping
    return [...grouped.commits, ...grouped.branches, ...grouped.files];
  }, [results, grouped]);

  /* Reset state on open */
  useEffect(() => {
    if (open) {
      setQuery("");
      setActiveIndex(0);
      // Focus input after mount
      requestAnimationFrame(() => {
        inputRef.current?.focus();
      });
    }
  }, [open]);

  /* Keyboard shortcut: Cmd+K / Ctrl+K */
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setOpen((prev) => !prev);
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  /* Close on Escape */
  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setOpen(false);
        return;
      }

      if (e.key === "ArrowDown") {
        e.preventDefault();
        setActiveIndex((prev) =>
          prev < flatResults.length - 1 ? prev + 1 : 0
        );
        return;
      }

      if (e.key === "ArrowUp") {
        e.preventDefault();
        setActiveIndex((prev) =>
          prev > 0 ? prev - 1 : flatResults.length - 1
        );
        return;
      }

      if (e.key === "Enter") {
        e.preventDefault();
        const selected = flatResults[activeIndex];
        if (selected) {
          onSelect(selected.commit);
          setOpen(false);
        }
      }
    },
    [flatResults, activeIndex, onSelect]
  );

  /* Reset active index when query changes */
  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  /* Scroll active item into view */
  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const activeEl = list.querySelector("[data-active='true']");
    if (activeEl) {
      activeEl.scrollIntoView({ block: "nearest" });
    }
  }, [activeIndex]);

  /* Close on overlay click */
  const handleOverlayClick = useCallback(
    (e: React.MouseEvent) => {
      if (e.target === e.currentTarget) {
        setOpen(false);
      }
    },
    []
  );

  /* Track flat index across grouped sections */
  let flatIndex = -1;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
          className="fixed inset-0 z-50 flex items-start justify-center pt-[20vh]"
          style={{ backgroundColor: "rgba(3,7,18,0.7)" }}
          onClick={handleOverlayClick}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.15, ease: "easeOut" }}
            className="flex w-[540px] max-h-[480px] flex-col overflow-hidden rounded-xl bg-bg-elevated shadow-modal"
            style={{ border: "1px solid var(--border-primary)" }}
            onKeyDown={handleKeyDown}
          >
            {/* ── Header / search input ──────────────── */}
            <div className="flex h-[52px] shrink-0 items-center gap-3 border-b border-border-primary px-4">
              <Search size={16} className="shrink-0 text-text-tertiary" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search commits, branches, agents, files..."
                className="min-w-0 flex-1 bg-transparent text-[15px] text-text-primary placeholder:text-text-tertiary outline-none"
                autoComplete="off"
                spellCheck={false}
              />
              <span className="flex shrink-0 items-center rounded-md border border-border-secondary px-1.5 py-0.5 text-2xs font-mono text-text-tertiary">
                ESC
              </span>
            </div>

            {/* ── Results ────────────────────────────── */}
            <div ref={listRef} className="flex-1 overflow-y-auto py-1">
              {flatResults.length === 0 && query.trim() ? (
                <EmptyState query={query} />
              ) : !grouped ? (
                <>
                  {results.length > 0 && (
                    <SectionHeader label="Recent commits" />
                  )}
                  {results.map((result, i) => (
                    <div
                      key={result.commit.id}
                      data-active={i === activeIndex ? "true" : undefined}
                    >
                      <ResultRow
                        result={result}
                        isActive={i === activeIndex}
                        onSelect={() => {
                          onSelect(result.commit);
                          setOpen(false);
                        }}
                        onMouseEnter={() => setActiveIndex(i)}
                      />
                    </div>
                  ))}
                </>
              ) : (
                <>
                  {/* Commits */}
                  {grouped.commits.length > 0 && (
                    <>
                      <SectionHeader label="Recent commits" />
                      {grouped.commits.map((result) => {
                        flatIndex++;
                        const idx = flatIndex;
                        return (
                          <div
                            key={`c-${result.commit.id}`}
                            data-active={
                              idx === activeIndex ? "true" : undefined
                            }
                          >
                            <ResultRow
                              result={result}
                              isActive={idx === activeIndex}
                              onSelect={() => {
                                onSelect(result.commit);
                                setOpen(false);
                              }}
                              onMouseEnter={() => setActiveIndex(idx)}
                            />
                          </div>
                        );
                      })}
                    </>
                  )}

                  {/* Branches */}
                  {grouped.branches.length > 0 && (
                    <>
                      <SectionHeader label="Branches" />
                      {grouped.branches.map((result) => {
                        flatIndex++;
                        const idx = flatIndex;
                        return (
                          <div
                            key={`b-${result.commit.id}`}
                            data-active={
                              idx === activeIndex ? "true" : undefined
                            }
                          >
                            <ResultRow
                              result={result}
                              isActive={idx === activeIndex}
                              onSelect={() => {
                                onSelect(result.commit);
                                setOpen(false);
                              }}
                              onMouseEnter={() => setActiveIndex(idx)}
                            />
                          </div>
                        );
                      })}
                    </>
                  )}

                  {/* Files */}
                  {grouped.files.length > 0 && (
                    <>
                      <SectionHeader label="Files" />
                      {grouped.files.map((result) => {
                        flatIndex++;
                        const idx = flatIndex;
                        return (
                          <div
                            key={`f-${result.commit.id}`}
                            data-active={
                              idx === activeIndex ? "true" : undefined
                            }
                          >
                            <ResultRow
                              result={result}
                              isActive={idx === activeIndex}
                              onSelect={() => {
                                onSelect(result.commit);
                                setOpen(false);
                              }}
                              onMouseEnter={() => setActiveIndex(idx)}
                            />
                          </div>
                        );
                      })}
                    </>
                  )}
                </>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
