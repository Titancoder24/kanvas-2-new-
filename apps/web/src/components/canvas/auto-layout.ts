/**
 * Auto-layout engine for the project canvas.
 *
 * Pure function — no React, no side-effects.
 * Takes an array of commits (with branch / parent info) and returns a
 * map of commitId → { x, y } canvas coordinates.
 *
 * Layout rules:
 *  - Main branch flows left-to-right, 320px horizontal spacing.
 *  - Feature branches offset 200px above or below (alternating).
 *  - Merge nodes snap back to the main lane.
 *  - New commits never move positions already assigned.
 */

/* ── Constants ─────────────────────────────────── */
const HORIZONTAL_GAP = 320;
const BRANCH_OFFSET_Y = 200;
const MAIN_Y = 0;

/* ── Types ─────────────────────────────────────── */
export interface LayoutCommit {
  id: string;
  parent_id: string | null;
  branch: string;
  is_merge: boolean;
  merge_from_branch: string | null;
  created_at: string;
}

export interface NodePosition {
  x: number;
  y: number;
}

export type LayoutMap = Map<string, NodePosition>;

/* ── Helpers ───────────────────────────────────── */

/** Build a lookup from id → commit and from id → children. */
function buildGraph(commits: LayoutCommit[]) {
  const byId = new Map<string, LayoutCommit>();
  const children = new Map<string, string[]>();

  for (const c of commits) {
    byId.set(c.id, c);
    if (c.parent_id) {
      const existing = children.get(c.parent_id) ?? [];
      existing.push(c.id);
      children.set(c.parent_id, existing);
    }
  }

  return { byId, children };
}

/** Topologically sort commits (root-first). */
function topoSort(commits: LayoutCommit[]): LayoutCommit[] {
  const { byId, children } = buildGraph(commits);

  const visited = new Set<string>();
  const sorted: LayoutCommit[] = [];

  // Find roots (no parent, or parent not in this set)
  const roots = commits.filter(
    (c) => c.parent_id === null || !byId.has(c.parent_id)
  );

  // Sort roots by created_at so earliest comes first
  roots.sort(
    (a, b) =>
      new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
  );

  function visit(id: string) {
    if (visited.has(id)) return;
    visited.add(id);
    const commit = byId.get(id);
    if (commit) sorted.push(commit);

    const kids = children.get(id) ?? [];
    // Sort children by created_at for deterministic ordering
    kids.sort((a, b) => {
      const ca = byId.get(a);
      const cb = byId.get(b);
      if (!ca || !cb) return 0;
      return (
        new Date(ca.created_at).getTime() - new Date(cb.created_at).getTime()
      );
    });
    for (const kid of kids) {
      visit(kid);
    }
  }

  for (const root of roots) {
    visit(root.id);
  }

  // Catch any disconnected nodes
  for (const c of commits) {
    if (!visited.has(c.id)) {
      visit(c.id);
    }
  }

  return sorted;
}

/* ── Main layout function ──────────────────────── */

export function computeAutoLayout(commits: LayoutCommit[]): LayoutMap {
  if (commits.length === 0) return new Map();

  const sorted = topoSort(commits);
  const positions: LayoutMap = new Map();

  // Track the next x-index per branch (horizontal slot counter)
  const branchSlot = new Map<string, number>();
  // Track the y-lane per branch
  const branchLane = new Map<string, number>();
  // Alternate feature branches above / below main
  let nextLaneDirection = 1; // 1 = below, -1 = above
  // Global x-slot counter (so branches don't overlap horizontally)
  let globalSlot = 0;

  // Determine main branch name: the branch with the most commits, or "main"
  const branchCounts = new Map<string, number>();
  for (const c of sorted) {
    branchCounts.set(c.branch, (branchCounts.get(c.branch) ?? 0) + 1);
  }
  let mainBranch = "main";
  let maxCount = 0;
  for (const [branch, count] of branchCounts) {
    if (count > maxCount) {
      maxCount = count;
      mainBranch = branch;
    }
  }

  branchLane.set(mainBranch, MAIN_Y);

  for (const commit of sorted) {
    const { id, branch, is_merge, parent_id } = commit;

    // Already positioned (e.g., from a previous run that pinned positions)
    if (positions.has(id)) continue;

    // Determine the y-lane for this branch
    if (!branchLane.has(branch)) {
      branchLane.set(branch, BRANCH_OFFSET_Y * nextLaneDirection);
      nextLaneDirection = nextLaneDirection > 0 ? -1 : nextLaneDirection - 1 < -1 ? 1 : nextLaneDirection * -1;
      // Proper alternation: 1, -1, 2, -2, 3, -3 ...
    }

    let y = branchLane.get(branch) ?? MAIN_Y;

    // Merge nodes return to the main lane
    if (is_merge) {
      y = branchLane.get(mainBranch) ?? MAIN_Y;
    }

    // Determine x position
    let slot: number;

    if (parent_id && positions.has(parent_id)) {
      // Place after parent
      const parentPos = positions.get(parent_id)!;
      const parentSlot = Math.round(parentPos.x / HORIZONTAL_GAP);
      const currentBranchSlot = branchSlot.get(branch) ?? 0;
      slot = Math.max(parentSlot + 1, currentBranchSlot, globalSlot);
    } else {
      // Root node or orphan
      const currentBranchSlot = branchSlot.get(branch) ?? 0;
      slot = Math.max(currentBranchSlot, globalSlot);
    }

    // For main-branch nodes, always advance globalSlot
    if (branch === mainBranch || is_merge) {
      globalSlot = slot + 1;
    }

    branchSlot.set(branch, slot + 1);

    positions.set(id, {
      x: slot * HORIZONTAL_GAP,
      y,
    });
  }

  return positions;
}

/* ── Re-export convenience ─────────────────────── */

/**
 * Alternate entry: accepts the full commit rows, extracts only the
 * fields needed for layout, and returns a plain object keyed by id.
 */
export function computeLayout(
  commits: LayoutCommit[]
): Record<string, NodePosition> {
  const map = computeAutoLayout(commits);
  const result: Record<string, NodePosition> = {};
  for (const [id, pos] of map) {
    result[id] = pos;
  }
  return result;
}
