import { createAdminClient } from "@/lib/supabase/admin";
import type { CreateCommitParams } from "@/lib/mcp/validation";

/**
 * Horizontal spacing between commit nodes on the canvas (px).
 */
const COMMIT_SPACING_X = 280;

/**
 * Vertical spacing between branches on the canvas (px).
 */
const BRANCH_SPACING_Y = 160;

/**
 * Starting X position for the first commit on a branch.
 */
const BASE_X = 100;

/**
 * Starting Y position for the first branch.
 */
const BASE_Y = 100;

/**
 * kanvas_create_commit
 *
 * Create a new visual commit on the Kanvas canvas. Stores the HTML
 * preview in Supabase Storage and inserts the commit row into the database.
 */
export async function createCommit(
  params: CreateCommitParams,
  userId: string
): Promise<Record<string, unknown>> {
  const supabase = createAdminClient();
  const {
    project_id,
    message,
    description,
    branch,
    parent_id,
    html_preview,
    files_changed,
    lines_added,
    lines_removed,
  } = params;

  // ── 1. Validate project exists and user has access ────────────────
  const { data: project, error: projectError } = await supabase
    .from("projects")
    .select("id, owner_id, organization_id, is_public")
    .eq("id", project_id)
    .is("deleted_at", null)
    .maybeSingle();

  if (projectError) {
    throw new Error(`Failed to fetch project: ${projectError.message}`);
  }
  if (!project) {
    throw new Error(`Project not found: ${project_id}`);
  }

  const hasAccess = await checkWriteAccess(
    supabase,
    project_id,
    project.owner_id,
    project.organization_id,
    userId
  );
  if (!hasAccess) {
    throw new Error("You do not have write access to this project");
  }

  // ── 2. Resolve parent commit ──────────────────────────────────────
  let resolvedParentId: string | null = parent_id ?? null;

  if (!resolvedParentId) {
    // Find the latest commit on this branch
    const { data: latestCommit } = await supabase
      .from("commits")
      .select("id")
      .eq("project_id", project_id)
      .eq("branch", branch)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    resolvedParentId = latestCommit?.id ?? null;
  }

  // If parent_id was explicitly provided, validate it exists
  if (parent_id) {
    const { data: parentCommit, error: parentError } = await supabase
      .from("commits")
      .select("id")
      .eq("id", parent_id)
      .eq("project_id", project_id)
      .maybeSingle();

    if (parentError || !parentCommit) {
      throw new Error(`Parent commit not found: ${parent_id}`);
    }
  }

  // ── 3. Calculate canvas position ──────────────────────────────────
  const { x, y } = await calculateCanvasPosition(
    supabase,
    project_id,
    branch
  );

  // ── 4. Generate commit ID and store HTML preview ──────────────────
  const commitId = crypto.randomUUID();
  const storagePath = `previews/${project_id}/${commitId}.html`;

  const htmlBuffer = new TextEncoder().encode(html_preview);

  const { error: uploadError } = await supabase.storage
    .from("previews")
    .upload(storagePath, htmlBuffer, {
      contentType: "text/html",
      upsert: false,
    });

  if (uploadError) {
    throw new Error(`Failed to upload HTML preview: ${uploadError.message}`);
  }

  // ── 5. Insert the commit row ──────────────────────────────────────
  const { data: commit, error: insertError } = await supabase
    .from("commits")
    .insert({
      id: commitId,
      project_id,
      parent_id: resolvedParentId,
      created_by: userId,
      agent: "mcp",
      agent_model: null,
      branch,
      message,
      description: description ?? null,
      html_preview_path: storagePath,
      html_preview_size_bytes: htmlBuffer.byteLength,
      files_changed: files_changed ?? [],
      lines_added: lines_added ?? 0,
      lines_removed: lines_removed ?? 0,
      is_merge: false,
      merge_from_branch: null,
      canvas_x: x,
      canvas_y: y,
      metadata: {},
    })
    .select("*")
    .single();

  if (insertError) {
    // Attempt to clean up the uploaded file on insert failure
    await supabase.storage.from("previews").remove([storagePath]);
    throw new Error(`Failed to create commit: ${insertError.message}`);
  }

  // ── 6. Increment the project's commit_count ───────────────────────
  // Best-effort; if the RPC doesn't exist yet we silently continue.
  try {
    await supabase.rpc("increment_commit_count" as never, {
      p_project_id: project_id,
    } as never);
  } catch {
    // Ignore — the count is non-critical.
  }

  return {
    id: commit.id,
    project_id: commit.project_id,
    parent_id: commit.parent_id,
    branch: commit.branch,
    message: commit.message,
    description: commit.description,
    html_preview_path: commit.html_preview_path,
    html_preview_size_bytes: commit.html_preview_size_bytes,
    files_changed: commit.files_changed,
    lines_added: commit.lines_added,
    lines_removed: commit.lines_removed,
    canvas_x: commit.canvas_x,
    canvas_y: commit.canvas_y,
    created_by: commit.created_by,
    agent: commit.agent,
    created_at: commit.created_at,
  };
}

// ── Helpers ─────────────────────────────────────────────────────────────

/**
 * Calculate the canvas position (x, y) for a new commit on the given branch.
 *
 * Layout strategy:
 * - Each branch occupies a horizontal lane at a distinct Y coordinate.
 * - New commits are appended to the right of the last commit on the branch.
 * - New branches are placed below existing branches.
 */
async function calculateCanvasPosition(
  supabase: ReturnType<typeof createAdminClient>,
  projectId: string,
  branch: string
): Promise<{ x: number; y: number }> {
  // Fetch all existing commits to determine layout
  const { data: existingCommits } = await supabase
    .from("commits")
    .select("branch, canvas_x, canvas_y")
    .eq("project_id", projectId);

  const commits = existingCommits ?? [];

  if (commits.length === 0) {
    // First commit in the project
    return { x: BASE_X, y: BASE_Y };
  }

  // Group commits by branch
  const branchMap = new Map<string, { maxX: number; y: number }>();

  for (const c of commits) {
    const existing = branchMap.get(c.branch);
    if (!existing) {
      branchMap.set(c.branch, { maxX: c.canvas_x, y: c.canvas_y });
    } else {
      if (c.canvas_x > existing.maxX) {
        existing.maxX = c.canvas_x;
      }
    }
  }

  const branchInfo = branchMap.get(branch);

  if (branchInfo) {
    // Existing branch — place to the right of the last commit
    return {
      x: branchInfo.maxX + COMMIT_SPACING_X,
      y: branchInfo.y,
    };
  }

  // New branch — place below all existing branches
  let maxY = BASE_Y;
  for (const info of branchMap.values()) {
    if (info.y > maxY) {
      maxY = info.y;
    }
  }

  return {
    x: BASE_X,
    y: maxY + BRANCH_SPACING_Y,
  };
}

/**
 * Check whether a user has write access to a project.
 * Write access requires ownership, or editor/admin project membership,
 * or org membership with an appropriate role.
 */
async function checkWriteAccess(
  supabase: ReturnType<typeof createAdminClient>,
  projectId: string,
  ownerId: string,
  organizationId: string | null,
  userId: string
): Promise<boolean> {
  // Owner always has write access
  if (ownerId === userId) return true;

  // Check project_members with write-capable roles
  const { data: pm } = await supabase
    .from("project_members")
    .select("user_id, role")
    .eq("project_id", projectId)
    .eq("user_id", userId)
    .maybeSingle();

  if (pm && (pm.role === "admin" || pm.role === "editor")) {
    return true;
  }

  // Check organization membership if project is under an org
  if (organizationId) {
    const { data: om } = await supabase
      .from("organization_members")
      .select("user_id, role")
      .eq("organization_id", organizationId)
      .eq("user_id", userId)
      .maybeSingle();

    if (om && (om.role === "owner" || om.role === "admin" || om.role === "editor")) {
      return true;
    }
  }

  return false;
}
