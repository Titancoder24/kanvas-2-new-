"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Commit } from "@/lib/supabase/types";
import type { RealtimePostgresInsertPayload } from "@supabase/supabase-js";

/* ── Types ─────────────────────────────────────── */

interface UseRealtimeCommitsOptions {
  projectId: string;
  /** Called when a new commit arrives via realtime. */
  onNewCommit?: (commit: Commit) => void;
}

interface UseRealtimeCommitsReturn {
  commits: Commit[];
  isConnected: boolean;
}

/* ── Hook ──────────────────────────────────────── */

export function useRealtimeCommits({
  projectId,
  onNewCommit,
}: UseRealtimeCommitsOptions): UseRealtimeCommitsReturn {
  const [commits, setCommits] = useState<Commit[]>([]);
  const [isConnected, setIsConnected] = useState(false);
  const onNewCommitRef = useRef(onNewCommit);

  /* Keep callback ref fresh without triggering re-subscribe */
  useEffect(() => {
    onNewCommitRef.current = onNewCommit;
  }, [onNewCommit]);

  useEffect(() => {
    if (!projectId) return;

    const supabase = createClient();

    const channel = supabase
      .channel(`realtime-commits:${projectId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "commits",
          filter: `project_id=eq.${projectId}`,
        },
        (payload: RealtimePostgresInsertPayload<Commit>) => {
          const newCommit = payload.new;

          setCommits((prev) => {
            /* Deduplicate: avoid duplicates if the commit was added locally */
            if (prev.some((c) => c.id === newCommit.id)) {
              return prev;
            }
            return [...prev, newCommit];
          });

          onNewCommitRef.current?.(newCommit);
        },
      )
      .subscribe((status) => {
        setIsConnected(status === "SUBSCRIBED");
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [projectId]);

  /** Allow parent to seed initial commits */
  const setInitialCommits = useCallback((initial: Commit[]) => {
    setCommits(initial);
  }, []);

  return { commits, isConnected };
}
