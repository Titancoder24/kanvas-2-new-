import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";
import type {
  Profile,
  Organization,
  OrganizationMember,
} from "@/lib/supabase/types";
import { SettingsShell } from "@/components/settings/settings-shell";

export const metadata = {
  title: "Settings",
};

export default async function SettingsPage() {
  const supabase = await createClient();

  // ── Authenticate ────────────────────────────────────
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  // ── Fetch profile ───────────────────────────────────
  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  if (!profile) {
    redirect("/login");
  }

  // ── Fetch user's organization memberships ───────────
  const { data: orgMembershipsData } = await supabase
    .from("organization_members")
    .select("organization_id, role")
    .eq("user_id", user.id);

  const orgMemberships = (orgMembershipsData ?? []) as Pick<
    OrganizationMember,
    "organization_id" | "role"
  >[];

  const orgIds = orgMemberships.map((om) => om.organization_id);

  let organizations: Organization[] = [];
  if (orgIds.length > 0) {
    const { data } = await supabase
      .from("organizations")
      .select("*")
      .in("id", orgIds)
      .is("deleted_at", null)
      .order("name", { ascending: true });
    organizations = (data ?? []) as Organization[];
  }

  // Build a map of orgId -> user's role
  const orgRoleMap: Record<string, string> = {};
  for (const om of orgMemberships) {
    orgRoleMap[om.organization_id] = om.role;
  }

  // ── Fetch audit logs ────────────────────────────────
  const { data: auditLogs } = await supabase
    .from("audit_logs")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(50);

  return (
    <div className="mx-auto w-full max-w-4xl px-6 py-8">
      <div className="mb-8">
        <h1 className="text-2xl font-semibold tracking-tight text-text-primary">
          Settings
        </h1>
        <p className="mt-1 text-sm text-text-secondary">
          Manage your account, organizations, and preferences
        </p>
      </div>

      <SettingsShell
        profile={profile as Profile}
        email={user.email ?? ""}
        organizations={organizations}
        orgRoleMap={orgRoleMap}
        auditLogs={auditLogs ?? []}
      />
    </div>
  );
}
