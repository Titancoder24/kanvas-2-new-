"use client";

import { useEffect, useState, useRef } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Comment } from "@/lib/supabase/types";
import type {
  RealtimePostgresInsertPayload,
  RealtimePostgresUpdatePayload,
} from "@supabase/supabase-js";

/* ── Types ─────────────────────────────────────── */

interface UseRealtimeCommentsOptions {
  commitId: string;
}

interface UseRealtimeCommentsReturn {
  comments: Comment[];
  isConnected: boolean;
}

/* ── Hook ──────────────────────────────────────── */

export function useRealtimeComments({
  commitId,
}: UseRealtimeCommentsOptions): UseRealtimeCommentsReturn {
  const [comments, setComments] = useState<Comment[]>([]);
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    if (!commitId) return;

    const supabase = createClient();

    const channel = supabase
      .channel(`realtime-comments:${commitId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "comments",
          filter: `commit_id=eq.${commitId}`,
        },
        (payload: RealtimePostgresInsertPayload<Comment>) => {
          const newComment = payload.new;

          setComments((prev) => {
            /* Deduplicate */
            if (prev.some((c) => c.id === newComment.id)) {
              return prev;
            }
            return [...prev, newComment];
          });
        },
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "comments",
          filter: `commit_id=eq.${commitId}`,
        },
        (payload: RealtimePostgresUpdatePayload<Comment>) => {
          const updated = payload.new;

          setComments((prev) =>
            prev.map((c) => (c.id === updated.id ? updated : c)),
          );
        },
      )
      .subscribe((status) => {
        setIsConnected(status === "SUBSCRIBED");
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [commitId]);

  return { comments, isConnected };
}
