"use client";

import {
  useState,
  useRef,
  useEffect,
  useCallback,
  type FormEvent,
} from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles, Send } from "lucide-react";

import { createClient } from "@/lib/supabase/client";
import type { Comment } from "@/lib/supabase/types";

/* ── Types ─────────────────────────────────────── */

export interface CommentWithProfile extends Comment {
  profile?: {
    display_name: string;
    avatar_url: string | null;
  } | null;
}

interface CommentSectionProps {
  commitId: string;
  comments: CommentWithProfile[];
  currentUserId: string | null;
  onCommentAdded?: (comment: CommentWithProfile) => void;
}

/* ── Agent color map ──────────────────────────── */

const AVATAR_COLORS = [
  "#ff6b35",
  "#10b981",
  "#a855f7",
  "#3b82f6",
  "#f59e0b",
  "#ef4444",
  "#06b6d4",
  "#ec4899",
];

function getAvatarColor(userId: string | null): string {
  if (!userId) return AVATAR_COLORS[0] as string;
  let hash = 0;
  for (let i = 0; i < userId.length; i++) {
    hash = userId.charCodeAt(i) + ((hash << 5) - hash);
  }
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length] as string;
}

/* ── Timestamp formatting ─────────────────────── */

function formatTimestamp(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMin = Math.floor(diffMs / 60_000);

  if (diffMin < 1) return "just now";
  if (diffMin < 60) return `${diffMin}m ago`;

  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `${diffHours}h ago`;

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d ago`;

  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

/* ── Typing indicator ─────────────────────────── */

function TypingIndicator() {
  return (
    <div className="flex items-center gap-1 px-4 py-2">
      <div className="flex items-center gap-0.5">
        {[0, 1, 2].map((i) => (
          <motion.div
            key={i}
            className="h-1.5 w-1.5 rounded-full bg-text-tertiary"
            animate={{ opacity: [0.3, 1, 0.3] }}
            transition={{
              duration: 1.2,
              repeat: Infinity,
              delay: i * 0.2,
              ease: "easeInOut",
            }}
          />
        ))}
      </div>
      <span className="ml-1.5 text-[11px] font-mono text-text-tertiary">
        Someone is typing...
      </span>
    </div>
  );
}

/* ── Single comment ───────────────────────────── */

function CommentItem({ comment }: { comment: CommentWithProfile }) {
  const displayName =
    comment.profile?.display_name ?? "Unknown user";
  const userId = comment.user_id ?? "anon";
  const avatarColor = getAvatarColor(userId);
  const initials = displayName
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: "easeOut" }}
      className={`flex gap-2.5 px-0 py-2.5 ${
        comment.is_ai_generated ? "border-l-2 pl-3" : ""
      }`}
      style={
        comment.is_ai_generated
          ? { borderLeftColor: avatarColor }
          : undefined
      }
    >
      {/* Avatar */}
      <div
        className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[9px] font-medium text-white"
        style={{ backgroundColor: avatarColor }}
      >
        {initials}
      </div>

      {/* Content */}
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <span className="text-xs font-medium text-text-primary">
            {displayName}
          </span>
          {comment.is_ai_generated && (
            <Sparkles size={10} className="text-text-tertiary" />
          )}
          <span className="ml-auto text-[11px] font-mono text-text-tertiary">
            {formatTimestamp(comment.created_at)}
          </span>
        </div>
        <p className="mt-0.5 text-[13px] leading-relaxed text-text-secondary">
          {comment.body}
        </p>
      </div>
    </motion.div>
  );
}

/* ── Main component ───────────────────────────── */

export function CommentSection({
  commitId,
  comments,
  currentUserId,
  onCommentAdded,
}: CommentSectionProps) {
  const [body, setBody] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [isOtherTyping, setIsOtherTyping] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const listEndRef = useRef<HTMLDivElement>(null);

  /* Auto-resize textarea */
  const adjustTextareaHeight = useCallback(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "36px";
    el.style.height = `${Math.min(el.scrollHeight, 120)}px`;
  }, []);

  useEffect(() => {
    adjustTextareaHeight();
  }, [body, adjustTextareaHeight]);

  /* Scroll to bottom on new comment */
  useEffect(() => {
    listEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [comments.length]);

  /* Subscribe to realtime typing indicators */
  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel(`typing:${commitId}`)
      .on("broadcast", { event: "typing" }, (payload) => {
        if (payload.payload?.user_id !== currentUserId) {
          setIsOtherTyping(true);
          setTimeout(() => setIsOtherTyping(false), 3000);
        }
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [commitId, currentUserId]);

  /* Broadcast typing event (debounced by nature of keystrokes) */
  const broadcastTyping = useCallback(() => {
    if (!currentUserId) return;
    const supabase = createClient();
    supabase.channel(`typing:${commitId}`).send({
      type: "broadcast",
      event: "typing",
      payload: { user_id: currentUserId },
    });
  }, [commitId, currentUserId]);

  /* Submit comment */
  async function handleSubmit(e: FormEvent) {
    e.preventDefault();

    const trimmed = body.trim();
    if (!trimmed || !currentUserId) return;

    setSubmitting(true);

    try {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("comments")
        .insert({
          commit_id: commitId,
          user_id: currentUserId,
          body: trimmed,
        } as never)
        .select("*, profile:profiles(display_name, avatar_url)")
        .single();

      if (error) {
        console.error("Failed to post comment:", error.message);
        setSubmitting(false);
        return;
      }

      setBody("");
      onCommentAdded?.(data as unknown as CommentWithProfile);
    } catch (err) {
      console.error("Unexpected error posting comment:", err);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex flex-col">
      {/* Header */}
      <div className="flex items-center gap-2">
        <span className="text-xs uppercase tracking-wider text-text-tertiary">
          Comments
        </span>
        {comments.length > 0 && (
          <span className="inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-bg-active px-1 text-[10px] font-mono text-text-tertiary">
            {comments.length}
          </span>
        )}
      </div>

      {/* Comment list */}
      <div className="mt-3 flex flex-col">
        <AnimatePresence initial={false}>
          {comments.map((comment) => (
            <CommentItem key={comment.id} comment={comment} />
          ))}
        </AnimatePresence>
        <div ref={listEndRef} />
      </div>

      {/* Typing indicator */}
      <AnimatePresence>
        {isOtherTyping && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
          >
            <TypingIndicator />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Input area */}
      <form onSubmit={handleSubmit} className="mt-3 flex items-end gap-2">
        <textarea
          ref={textareaRef}
          value={body}
          onChange={(e) => {
            setBody(e.target.value);
            broadcastTyping();
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              handleSubmit(e);
            }
          }}
          placeholder="Add a comment..."
          rows={1}
          className="min-h-[36px] flex-1 resize-none rounded-lg border border-border-primary bg-bg-elevated px-3 py-2 text-[13px] text-text-primary placeholder:text-text-tertiary outline-none transition-colors duration-150 focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/40"
        />
        <button
          type="submit"
          disabled={!body.trim() || submitting}
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-blue-500 text-white transition-colors duration-150 hover:bg-blue-600 disabled:pointer-events-none disabled:opacity-40"
          aria-label="Post comment"
        >
          <Send size={12} />
        </button>
      </form>
    </div>
  );
}
