import { createAdminClient } from "@/lib/supabase/admin";
import type { GetContextParams } from "@/lib/mcp/validation";

/**
 * kanvas_get_context
 *
 * Get the complete context of a Kanvas project including all commits,
 * branches, comments, and project metadata.
 */
export async function getContext(
  params: GetContextParams,
  userId: string
): Promise<Record<string, unknown>> {
  const supabase = createAdminClient();
  const { project_id } = params;

  // ── 1. Fetch the project ──────────────────────────────────────────
  const { data: project, error: projectError } = await supabase
    .from("projects")
    .select("*")
    .eq("id", project_id)
    .is("deleted_at", null)
    .maybeSingle();

  if (projectError) {
    throw new Error(`Failed to fetch project: ${projectError.message}`);
  }
  if (!project) {
    throw new Error(`Project not found: ${project_id}`);
  }

  // ── 2. Validate the user has access ───────────────────────────────
  // User has access if they own it, or are a project member, or the
  // project belongs to an org and the user is an org member.
  const hasAccess = await checkProjectAccess(supabase, project_id, project.owner_id, project.organization_id, userId, project.is_public);
  if (!hasAccess) {
    throw new Error("You do not have access to this project");
  }

  // ── 3. Fetch commits (metadata only, no HTML preview) ────────────
  const { data: commits, error: commitsError } = await supabase
    .from("commits")
    .select(
      "id, project_id, parent_id, created_by, agent, agent_model, branch, message, description, files_changed, lines_added, lines_removed, is_merge, merge_from_branch, canvas_x, canvas_y, metadata, created_at"
    )
    .eq("project_id", project_id)
    .order("created_at", { ascending: true });

  if (commitsError) {
    throw new Error(`Failed to fetch commits: ${commitsError.message}`);
  }

  // ── 4. Derive branches from commits ───────────────────────────────
  const branchSet = new Set<string>();
  for (const commit of commits ?? []) {
    branchSet.add(commit.branch);
  }
  const branches = Array.from(branchSet).sort();

  // ── 5. Fetch comments with author names ───────────────────────────
  const { data: comments, error: commentsError } = await supabase
    .from("comments")
    .select("id, commit_id, user_id, body, is_ai_generated, created_at, deleted_at, profiles!comments_user_id_fkey(display_name, avatar_url)")
    .eq("commit_id", project_id) // Will be re-filtered below
    .is("deleted_at", null);

  // Because we cannot filter comments by project_id directly (comments
  // reference commit_id), we fetch all comments for commits in this project.
  const commitIds = (commits ?? []).map((c) => c.id);

  const { data: projectComments, error: projectCommentsError } = await supabase
    .from("comments")
    .select("id, commit_id, user_id, body, is_ai_generated, created_at, profiles!comments_user_id_fkey(display_name, avatar_url)")
    .in("commit_id", commitIds.length > 0 ? commitIds : ["__none__"])
    .is("deleted_at", null)
    .order("created_at", { ascending: true });

  if (projectCommentsError) {
    throw new Error(`Failed to fetch comments: ${projectCommentsError.message}`);
  }

  // ── 6. Fetch project members ──────────────────────────────────────
  const { data: members, error: membersError } = await supabase
    .from("project_members")
    .select("user_id, role, joined_at, profiles!project_members_user_id_fkey(display_name, avatar_url)")
    .eq("project_id", project_id);

  if (membersError) {
    throw new Error(`Failed to fetch members: ${membersError.message}`);
  }

  // ── 7. Assemble response ──────────────────────────────────────────
  return {
    project: {
      id: project.id,
      name: project.name,
      description: project.description,
      repo_url: project.repo_url,
      is_public: project.is_public,
      commit_count: project.commit_count,
      created_at: project.created_at,
      updated_at: project.updated_at,
    },
    branches,
    commits: commits ?? [],
    comments: (projectComments ?? []).map((c) => ({
      id: c.id,
      commit_id: c.commit_id,
      user_id: c.user_id,
      body: c.body,
      is_ai_generated: c.is_ai_generated,
      author_name: (c.profiles as { display_name: string; avatar_url: string | null } | null)?.display_name ?? "Unknown",
      created_at: c.created_at,
    })),
    members: (members ?? []).map((m) => ({
      user_id: m.user_id,
      role: m.role,
      display_name: (m.profiles as { display_name: string; avatar_url: string | null } | null)?.display_name ?? "Unknown",
      avatar_url: (m.profiles as { display_name: string; avatar_url: string | null } | null)?.avatar_url,
      joined_at: m.joined_at,
    })),
  };
}

/**
 * Check whether a user has access to a project.
 */
async function checkProjectAccess(
  supabase: ReturnType<typeof createAdminClient>,
  projectId: string,
  ownerId: string,
  organizationId: string | null,
  userId: string,
  isPublic: boolean
): Promise<boolean> {
  // Public projects are readable by anyone
  if (isPublic) return true;

  // Owner always has access
  if (ownerId === userId) return true;

  // Check project_members
  const { data: pm } = await supabase
    .from("project_members")
    .select("user_id")
    .eq("project_id", projectId)
    .eq("user_id", userId)
    .maybeSingle();

  if (pm) return true;

  // Check organization membership if project is under an org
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
