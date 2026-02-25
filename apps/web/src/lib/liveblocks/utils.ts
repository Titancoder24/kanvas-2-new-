/* ── Liveblocks utility functions ────────────────── */

/**
 * 12-color palette chosen for high contrast on dark backgrounds.
 * Deterministically assigned to each user via a simple hash.
 */
const USER_COLORS = [
  "#ef4444", // red
  "#f97316", // orange
  "#f59e0b", // amber
  "#22c55e", // green
  "#10b981", // emerald
  "#06b6d4", // cyan
  "#3b82f6", // blue
  "#6366f1", // indigo
  "#8b5cf6", // violet
  "#a855f7", // purple
  "#ec4899", // pink
  "#f43f5e", // rose
] as const;

/**
 * Deterministic color from a user ID.
 *
 * Hashes the string using a simple djb2-style algorithm
 * and maps it into the 12-color palette above.
 */
export function getUserColor(userId: string): string {
  let hash = 0;
  for (let i = 0; i < userId.length; i++) {
    hash = userId.charCodeAt(i) + ((hash << 5) - hash);
  }
  const index = Math.abs(hash) % USER_COLORS.length;
  return USER_COLORS[index] ?? USER_COLORS[0]!;
}

/**
 * Returns 1-2 uppercase initials from a display name.
 *
 * - "Alice Bob"  -> "AB"
 * - "Charlie"    -> "CH"
 * - ""           -> "?"
 */
export function getInitials(displayName: string): string {
  const trimmed = displayName.trim();
  if (trimmed.length === 0) return "?";

  const words = trimmed.split(/\s+/);
  if (words.length >= 2) {
    return `${words[0]![0] ?? ""}${words[1]![0] ?? ""}`.toUpperCase();
  }

  // Single word: take first two characters
  return trimmed.slice(0, 2).toUpperCase();
}

/**
 * Linear interpolation between `current` and `target`.
 *
 * @param current  - The current value.
 * @param target   - The target value.
 * @param factor   - Interpolation factor (0 = no movement, 1 = instant snap).
 */
export function lerpPosition(
  current: number,
  target: number,
  factor: number,
): number {
  return current + (target - current) * factor;
}
