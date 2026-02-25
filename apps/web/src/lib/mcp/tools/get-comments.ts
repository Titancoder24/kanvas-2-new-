import { createAdminClient } from "@/lib/supabase/admin";
import type { GetCommentsParams } from "@/lib/mcp/validation";

/**
 * kanvas_get_comments
 *
 * Get all team comments on commits within a project, optionally filtered
 * to a single commit. Returns comments with author display names.
 */
export async function getComments(
  params: GetCommentsParams,
  userId: string
): Promise<Record<string, unknown>> {
  const supabase = createAdminClient();
  const { project_id, commit_id } = params;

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

  const hasAccess = await checkReadAccess(
    supabase,
    project_id,
    project.owner_id,
    project.organization_id,
    userId,
    project.is_public
  );
  if (!hasAccess) {
    throw new Error("You do not have access to this project");
  }

  // ── 2. Determine which commit IDs to fetch comments for ───────────
  let commitIds: string[];

  if (commit_id) {
    // Validate the commit belongs to this project
    const { data: commit, error: commitError } = await supabase
      .from("commits")
      .select("id")
      .eq("id", commit_id)
      .eq("project_id", project_id)
      .maybeSingle();

    if (commitError || !commit) {
      throw new Error(`Commit not found in this project: ${commit_id}`);
    }

    commitIds = [commit_id];
  } else {
    // Fetch all commit IDs for the project
    const { data: commits, error: commitsError } = await supabase
      .from("commits")
      .select("id")
      .eq("project_id", project_id);

    if (commitsError) {
      throw new Error(`Failed to fetch commits: ${commitsError.message}`);
    }

    commitIds = (commits ?? []).map((c) => c.id);
  }

  if (commitIds.length === 0) {
    return { comments: [] };
  }

  // ── 3. Fetch comments with author profiles ────────────────────────
  const { data: comments, error: commentsError } = await supabase
    .from("comments")
    .select(
      "id, commit_id, user_id, body, is_ai_generated, created_at, profiles!comments_user_id_fkey(display_name, avatar_url)"
    )
    .in("commit_id", commitIds)
    .is("deleted_at", null)
    .order("created_at", { ascending: true });

  if (commentsError) {
    throw new Error(`Failed to fetch comments: ${commentsError.message}`);
  }

  return {
    comments: (comments ?? []).map((c) => ({
      id: c.id,
      commit_id: c.commit_id,
      user_id: c.user_id,
      body: c.body,
      is_ai_generated: c.is_ai_generated,
      author_name:
        (
          c.profiles as {
            display_name: string;
            avatar_url: string | null;
          } | null
        )?.display_name ?? "Unknown",
      author_avatar_url:
        (
          c.profiles as {
            display_name: string;
            avatar_url: string | null;
          } | null
        )?.avatar_url ?? null,
      created_at: c.created_at,
    })),
  };
}

/**
 * Check whether a user has read access to a project.
 */
async function checkReadAccess(
  supabase: ReturnType<typeof createAdminClient>,
  projectId: string,
  ownerId: string,
  organizationId: string | null,
  userId: string,
  isPublic: boolean
): Promise<boolean> {
  if (isPublic) return true;
  if (ownerId === userId) return true;

  const { data: pm } = await supabase
    .from("project_members")
    .select("user_id")
    .eq("project_id", projectId)
    .eq("user_id", userId)
    .maybeSingle();

  if (pm) return true;

  if (organizationId) {
    const { data: om } = await supabase
      .from("organization_members")
      .select("user_id")
      .eq("organization_id", organizationId)
      .eq("user_id", userId)
      .maybeSingle();

    if (om) return true;
  }

  return false;
}
