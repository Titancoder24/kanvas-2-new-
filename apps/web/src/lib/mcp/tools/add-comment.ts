import { createAdminClient } from "@/lib/supabase/admin";
import type { AddCommentParams } from "@/lib/mcp/validation";

/**
 * kanvas_add_comment
 *
 * Leave a comment on a commit node. Comments created via the MCP API
 * are automatically marked as AI-generated.
 */
export async function addComment(
  params: AddCommentParams,
  userId: string
): Promise<Record<string, unknown>> {
  const supabase = createAdminClient();
  const { project_id, commit_id, body } = params;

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

  const hasAccess = await checkCommentAccess(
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

  // ── 2. Validate the commit belongs to this project ────────────────
  const { data: commit, error: commitError } = await supabase
    .from("commits")
    .select("id")
    .eq("id", commit_id)
    .eq("project_id", project_id)
    .maybeSingle();

  if (commitError || !commit) {
    throw new Error(`Commit not found in this project: ${commit_id}`);
  }

  // ── 3. Insert the comment ─────────────────────────────────────────
  const { data: comment, error: insertError } = await supabase
    .from("comments")
    .insert({
      commit_id,
      user_id: userId,
      body,
      is_ai_generated: true,
    })
    .select("id, commit_id, user_id, body, is_ai_generated, created_at")
    .single();

  if (insertError) {
    throw new Error(`Failed to create comment: ${insertError.message}`);
  }

  return {
    id: comment.id,
    commit_id: comment.commit_id,
    user_id: comment.user_id,
    body: comment.body,
    is_ai_generated: comment.is_ai_generated,
    created_at: comment.created_at,
  };
}

/**
 * Check whether a user can comment on a project.
 * Any authenticated user with read access to the project can comment.
 */
async function checkCommentAccess(
  supabase: ReturnType<typeof createAdminClient>,
  projectId: string,
  ownerId: string,
  organizationId: string | null,
  userId: string,
  isPublic: boolean
): Promise<boolean> {
  // Public projects allow comments from authenticated users
  if (isPublic) return true;

  // Owner always has access
  if (ownerId === userId) return true;

  // Check project membership
  const { data: pm } = await supabase
    .from("project_members")
    .select("user_id")
    .eq("project_id", projectId)
    .eq("user_id", userId)
    .maybeSingle();

  if (pm) return true;

  // Check org membership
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
