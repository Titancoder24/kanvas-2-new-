"use client";

import { useState, useRef, useEffect, useCallback, memo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Eye } from "lucide-react";
import { useOthers, useSelf } from "@/lib/liveblocks/config";
import { getInitials } from "@/lib/liveblocks/utils";

/* ── Constants ─────────────────────────────────── */

const MAX_VISIBLE_AVATARS = 3;
const AVATAR_SIZE = 28;

/* ── Types ─────────────────────────────────────── */

interface PresenceUser {
  connectionId: number;
  displayName: string;
  color: string;
  isAway: boolean;
}

interface PresenceAvatarsProps {
  onFollowUser?: (connectionId: number) => void;
}

/* ── Single avatar circle ──────────────────────── */

function AvatarCircle({
  user,
  size = AVATAR_SIZE,
}: {
  user: PresenceUser;
  size?: number;
}) {
  return (
    <div
      className="flex shrink-0 items-center justify-center rounded-full border-2 border-bg-surface text-[10px] font-semibold text-white transition-opacity duration-normal"
      style={{
        width: size,
        height: size,
        backgroundColor: user.color,
        opacity: user.isAway ? 0.5 : 1,
        boxShadow: `0 0 0 2px ${user.color}40`,
      }}
      title={user.displayName}
    >
      {getInitials(user.displayName)}
    </div>
  );
}

/* ── Overflow popover ──────────────────────────── */

function OverflowPopover({
  users,
  onClose,
  onFollow,
}: {
  users: PresenceUser[];
  onClose: () => void;
  onFollow?: (connectionId: number) => void;
}) {
  const popoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (
        popoverRef.current &&
        !popoverRef.current.contains(e.target as Node)
      ) {
        onClose();
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [onClose]);

  return (
    <motion.div
      ref={popoverRef}
      initial={{ opacity: 0, y: -4, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -4, scale: 0.95 }}
      transition={{ duration: 0.15, ease: "easeOut" }}
      className="absolute right-0 top-full z-50 mt-2 min-w-[200px] rounded-lg border border-border-primary bg-bg-surface py-1.5 shadow-elevated"
    >
      <div className="px-3 py-1.5">
        <span className="text-[11px] font-medium uppercase tracking-wider text-text-tertiary">
          Online members
        </span>
      </div>

      {users.map((user) => (
        <div
          key={user.connectionId}
          className="flex items-center gap-2.5 px-3 py-1.5 transition-colors duration-fast hover:bg-bg-hover"
        >
          <AvatarCircle user={user} size={22} />

          <span
            className="flex-1 truncate text-[12px] font-medium text-text-primary"
            style={{ opacity: user.isAway ? 0.5 : 1 }}
          >
            {user.displayName}
            {user.isAway && (
              <span className="ml-1.5 text-[10px] text-text-tertiary">
                (away)
              </span>
            )}
          </span>

          {onFollow && (
            <button
              type="button"
              className="flex h-5 items-center gap-1 rounded px-1.5 text-[10px] font-medium text-text-tertiary transition-colors duration-fast hover:bg-bg-active hover:text-text-secondary"
              onClick={() => {
                onFollow(user.connectionId);
                onClose();
              }}
            >
              <Eye size={10} />
              Follow
            </button>
          )}
        </div>
      ))}
    </motion.div>
  );
}

/* ── Main presence avatars ─────────────────────── */

function PresenceAvatars({ onFollowUser }: PresenceAvatarsProps) {
  const [showPopover, setShowPopover] = useState(false);
  const others = useOthers();
  const self = useSelf();

  /* Build user list from Liveblocks presence */
  const users: PresenceUser[] = others.map((other) => ({
    connectionId: other.connectionId,
    displayName: other.presence.displayName,
    color: other.presence.color,
    isAway: other.presence.isAway,
  }));

  /* Include self at the start */
  const allUsers: PresenceUser[] = self
    ? [
        {
          connectionId: self.connectionId,
          displayName: `${self.presence.displayName} (you)`,
          color: self.presence.color,
          isAway: false,
        },
        ...users,
      ]
    : users;

  const visibleUsers = users.slice(0, MAX_VISIBLE_AVATARS);
  const overflowCount = users.length - MAX_VISIBLE_AVATARS;

  const handleTogglePopover = useCallback(() => {
    setShowPopover((prev) => !prev);
  }, []);

  const handleClosePopover = useCallback(() => {
    setShowPopover(false);
  }, []);

  if (users.length === 0) {
    return null;
  }

  return (
    <div className="relative flex items-center">
      {/* Avatar stack */}
      <div className="flex -space-x-1.5">
        {visibleUsers.map((user) => (
          <AvatarCircle key={user.connectionId} user={user} />
        ))}
      </div>

      {/* Overflow pill */}
      {overflowCount > 0 && (
        <button
          type="button"
          className="ml-1.5 flex h-6 items-center rounded-full bg-bg-elevated px-2 text-[11px] font-medium text-text-secondary transition-colors duration-fast hover:bg-bg-hover hover:text-text-primary"
          onClick={handleTogglePopover}
        >
          +{overflowCount} more
        </button>
      )}

      {/* Popover */}
      <AnimatePresence>
        {showPopover && (
          <OverflowPopover
            users={allUsers}
            onClose={handleClosePopover}
            onFollow={onFollowUser}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

export default memo(PresenceAvatars);
