import { redirect, notFound } from "next/navigation";
import type { Metadata } from "next";

import { createClient } from "@/lib/supabase/server";
import type { Project, Commit, Comment } from "@/lib/supabase/types";
import Canvas from "@/components/canvas/canvas";

/* ── Metadata ──────────────────────────────────── */
export async function generateMetadata({
  params,
}: {
  params: { id: string };
}): Promise<Metadata> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("projects")
    .select("name")
    .eq("id", params.id)
    .is("deleted_at", null)
    .single();

  const name = (data as { name: string } | null)?.name;

  return {
    title: name ? `${name} — Kanvas` : "Project — Kanvas",
  };
}

/* ── Page ──────────────────────────────────────── */
export default async function ProjectPage({
  params,
}: {
  params: { id: string };
}) {
  const supabase = await createClient();

  /* ── Authenticate ────────────────────────────── */
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  /* ── Fetch project ───────────────────────────── */
  const { data: projectData, error: projectError } = await supabase
    .from("projects")
    .select("*")
    .eq("id", params.id)
    .is("deleted_at", null)
    .single();

  if (projectError || !projectData) {
    notFound();
  }

  // TypeScript narrowing doesn't survive notFound() — assert the type
  const project = projectData as Project;

  /* ── Verify access ───────────────────────────── */
  const hasAccess = await verifyProjectAccess(
    supabase,
    user.id,
    project.id,
    project.owner_id,
    project.organization_id,
    project.is_public
  );

  if (!hasAccess) {
    notFound();
  }

  /* ── Fetch commits ───────────────────────────── */
  const { data: rawCommits } = await supabase
    .from("commits")
    .select("*")
    .eq("project_id", project.id)
    .order("created_at", { ascending: true });

  const commitsList = (rawCommits ?? []) as Commit[];

  /* ── Fetch comments ──────────────────────────── */
  const commitIds = commitsList.map((c) => c.id);

  const { data: rawComments } =
    commitIds.length > 0
      ? await supabase
          .from("comments")
          .select("*")
          .in("commit_id", commitIds)
          .is("deleted_at", null)
          .order("created_at", { ascending: true })
      : { data: [] };

  const commentsList = (rawComments ?? []) as Comment[];

  /* ── Render (full viewport, breaks out of app layout) ── */
  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-bg-base">
      <Canvas
        project={project}
        commits={commitsList}
        comments={commentsList}
      />
    </div>
  );
}

/* ── Access verification ───────────────────────── */

type SupabaseClient = Awaited<ReturnType<typeof createClient>>;

async function verifyProjectAccess(
  supabase: SupabaseClient,
  userId: string,
  projectId: string,
  ownerId: string,
  organizationId: string | null,
  isPublic: boolean
): Promise<boolean> {
  // Public projects are accessible to all authenticated users
  if (isPublic) return true;

  // Owner always has access
  if (userId === ownerId) return true;

  // Check project membership
  const { data: membership } = await supabase
    .from("project_members")
    .select("user_id")
    .eq("project_id", projectId)
    .eq("user_id", userId)
    .single();

  if (membership) return true;

  // Check organization membership (org members can access org projects)
  if (organizationId) {
    const { data: orgMembership } = await supabase
      .from("organization_members")
      .select("user_id")
      .eq("organization_id", organizationId)
      .eq("user_id", userId)
      .single();

    if (orgMembership) return true;
  }

  return false;
}
