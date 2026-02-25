import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";
import { ProjectGrid, type ProjectWithMeta } from "@/components/dashboard/project-grid";
import type { OrgWithMemberCount } from "@/components/dashboard/org-selector";
import type {
  Project,
  ProjectMember,
  Organization,
  OrganizationMember,
  Commit,
} from "@/lib/supabase/types";

export const metadata = {
  title: "Dashboard",
};

interface MemberProfile {
  id: string;
  display_name: string;
  avatar_url: string | null;
}

export default async function DashboardPage() {
  const supabase = await createClient();

  // ── Authenticate ────────────────────────────────────
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  // ── Fetch projects owned by the user ────────────────
  const { data: rawProjectsData } = await supabase
    .from("projects")
    .select("*")
    .eq("owner_id", user.id)
    .is("deleted_at", null)
    .order("updated_at", { ascending: false });

  const rawProjects = (rawProjectsData ?? []) as Project[];

  // ── Fetch project members for each project ──────────
  const projectIds = rawProjects.map((p) => p.id);

  let projectMembers: Pick<ProjectMember, "project_id" | "user_id">[] = [];
  if (projectIds.length > 0) {
    const { data } = await supabase
      .from("project_members")
      .select("project_id, user_id")
      .in("project_id", projectIds);
    projectMembers = (data ?? []) as Pick<ProjectMember, "project_id" | "user_id">[];
  }

  // Get unique member user IDs to fetch their profiles
  const memberUserIds = [...new Set(projectMembers.map((pm) => pm.user_id))];

  let memberProfiles: MemberProfile[] = [];
  if (memberUserIds.length > 0) {
    const { data } = await supabase
      .from("profiles")
      .select("id, display_name, avatar_url")
      .in("id", memberUserIds);
    memberProfiles = (data ?? []) as MemberProfile[];
  }

  const profileMap = new Map(
    memberProfiles.map((p) => [p.id, p]),
  );

  // ── Fetch distinct branch counts per project ────────
  let commitData: Pick<Commit, "project_id" | "branch">[] = [];
  if (projectIds.length > 0) {
    const { data } = await supabase
      .from("commits")
      .select("project_id, branch")
      .in("project_id", projectIds);
    commitData = (data ?? []) as Pick<Commit, "project_id" | "branch">[];
  }

  const branchCountMap = new Map<string, Set<string>>();
  for (const commit of commitData) {
    if (!branchCountMap.has(commit.project_id)) {
      branchCountMap.set(commit.project_id, new Set());
    }
    branchCountMap.get(commit.project_id)!.add(commit.branch);
  }

  // ── Assemble enriched projects ──────────────────────
  const projects: ProjectWithMeta[] = rawProjects.map((project) => {
    const memberIds = projectMembers
      .filter((pm) => pm.project_id === project.id)
      .map((pm) => pm.user_id);

    const members = memberIds
      .map((uid) => profileMap.get(uid))
      .filter((p): p is MemberProfile => p !== undefined)
      .map((profile) => ({
        id: profile.id,
        avatar_url: profile.avatar_url,
        display_name: profile.display_name,
      }));

    const branchCount = branchCountMap.get(project.id)?.size ?? 1;

    return {
      ...project,
      branch_count: branchCount,
      members,
    };
  });

  // ── Fetch organizations user belongs to ─────────────
  const { data: orgMembershipsData } = await supabase
    .from("organization_members")
    .select("organization_id")
    .eq("user_id", user.id);

  const orgMemberships = (orgMembershipsData ?? []) as Pick<OrganizationMember, "organization_id">[];
  const orgIds = orgMemberships.map((om) => om.organization_id);

  let rawOrgs: Organization[] = [];
  if (orgIds.length > 0) {
    const { data } = await supabase
      .from("organizations")
      .select("*")
      .in("id", orgIds)
      .is("deleted_at", null)
      .order("name", { ascending: true });
    rawOrgs = (data ?? []) as Organization[];
  }

  // Fetch member counts for each org
  let allOrgMembers: Pick<OrganizationMember, "organization_id">[] = [];
  if (orgIds.length > 0) {
    const { data } = await supabase
      .from("organization_members")
      .select("organization_id")
      .in("organization_id", orgIds);
    allOrgMembers = (data ?? []) as Pick<OrganizationMember, "organization_id">[];
  }

  const orgMemberCountMap = new Map<string, number>();
  for (const om of allOrgMembers) {
    orgMemberCountMap.set(
      om.organization_id,
      (orgMemberCountMap.get(om.organization_id) ?? 0) + 1,
    );
  }

  const organizations: OrgWithMemberCount[] = rawOrgs.map((org) => ({
    ...org,
    member_count: orgMemberCountMap.get(org.id) ?? 0,
  }));

  // ── Render ──────────────────────────────────────────
  return (
    <div className="mx-auto w-full max-w-7xl px-6 py-8">
      <div className="mb-8">
        <h1 className="text-2xl font-semibold tracking-tight text-text-primary">
          Dashboard
        </h1>
        <p className="mt-1 text-sm text-text-secondary">
          Your projects and workspaces
        </p>
      </div>

      <ProjectGrid projects={projects} organizations={organizations} />
    </div>
  );
}
