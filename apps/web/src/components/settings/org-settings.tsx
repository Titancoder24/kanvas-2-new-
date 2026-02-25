"use client";

import { useState, useCallback, useMemo, type FormEvent } from "react";
import {
  Plus,
  Users,
  Crown,
  ShieldCheck,
  Pencil,
  Eye,
  Trash2,
  Send,
  Building2,
  Check,
} from "lucide-react";
import clsx from "clsx";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { createClient } from "@/lib/supabase/client";
import type { Organization, OrgRole } from "@/lib/supabase/types";

/* ── Types ──────────────────────────────────────────────── */

interface OrgMemberRow {
  user_id: string;
  role: OrgRole;
  display_name: string;
  avatar_url: string | null;
  email?: string;
}

interface OrgSettingsProps {
  organizations: Organization[];
  orgRoleMap: Record<string, string>;
}

const ROLE_ICONS: Record<OrgRole, React.ReactNode> = {
  owner: <Crown size={12} />,
  admin: <ShieldCheck size={12} />,
  editor: <Pencil size={12} />,
  viewer: <Eye size={12} />,
};

const ROLE_COLORS: Record<OrgRole, string> = {
  owner: "bg-semantic-amber/10 text-semantic-amber border-semantic-amber/20",
  admin: "bg-blue-500/10 text-blue-400 border-blue-500/20",
  editor: "bg-semantic-green/10 text-semantic-green border-semantic-green/20",
  viewer: "bg-bg-elevated text-text-secondary border-border-primary",
};

/* ── Component ──────────────────────────────────────────── */

export function OrgSettings({ organizations, orgRoleMap }: OrgSettingsProps) {
  const supabase = createClient();

  const [orgs, setOrgs] = useState(organizations);
  const [selectedOrgId, setSelectedOrgId] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);

  return (
    <div className="space-y-8">
      {/* ── Header ───────────────────────────────────── */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-base font-medium text-text-primary">
            Organizations
          </h3>
          <p className="mt-0.5 text-sm text-text-secondary">
            Manage the organizations you belong to.
          </p>
        </div>
        <Button size="sm" onClick={() => setShowCreate(true)}>
          <Plus size={14} />
          New organization
        </Button>
      </div>

      {/* ── Create form ──────────────────────────────── */}
      {showCreate && (
        <CreateOrgForm
          onCreated={(org) => {
            setOrgs((prev) => [...prev, org]);
            setShowCreate(false);
          }}
          onCancel={() => setShowCreate(false)}
        />
      )}

      {/* ── Org list ─────────────────────────────────── */}
      {orgs.length === 0 && !showCreate ? (
        <EmptyState />
      ) : (
        <div className="space-y-3">
          {orgs.map((org) => {
            const role = (orgRoleMap[org.id] ?? "viewer") as OrgRole;
            const isExpanded = selectedOrgId === org.id;
            const canManage = role === "owner" || role === "admin";

            return (
              <div
                key={org.id}
                className="rounded-lg border border-border-primary bg-bg-surface overflow-hidden"
              >
                {/* Org row */}
                <button
                  type="button"
                  onClick={() =>
                    setSelectedOrgId(isExpanded ? null : org.id)
                  }
                  className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors duration-150 hover:bg-bg-hover"
                >
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-bg-elevated text-text-tertiary">
                    <Building2 size={16} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-text-primary truncate">
                      {org.name}
                    </p>
                    <p className="text-xs text-text-tertiary">{org.slug}</p>
                  </div>
                  <RoleBadge role={role} />
                </button>

                {/* Expanded details */}
                {isExpanded && canManage && (
                  <OrgDetail org={org} role={role} />
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ── Create organization form ─────────────────────────── */

function CreateOrgForm({
  onCreated,
  onCancel,
}: {
  onCreated: (org: Organization) => void;
  onCancel: () => void;
}) {
  const supabase = createClient();
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const slug = useMemo(
    () =>
      name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, ""),
    [name]
  );

  const handleSubmit = useCallback(
    async (e: FormEvent) => {
      e.preventDefault();
      if (!name.trim()) return;

      setSaving(true);
      setError(null);

      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        setError("You must be signed in.");
        setSaving(false);
        return;
      }

      const { data: orgData, error: insertError } = await supabase
        .from("organizations")
        .insert({
          name: name.trim(),
          slug,
          owner_id: user.id,
        } as never)
        .select()
        .single();

      if (insertError) {
        setError(insertError.message);
        setSaving(false);
        return;
      }

      const org = orgData as unknown as Organization;

      // Add creator as owner member
      await supabase.from("organization_members").insert({
        organization_id: org.id,
        user_id: user.id,
        role: "owner",
      } as never);

      onCreated(org);
      setSaving(false);
    },
    [supabase, name, slug, onCreated]
  );

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-lg border border-border-primary bg-bg-surface p-4 space-y-4"
    >
      <h4 className="text-sm font-medium text-text-primary">
        Create a new organization
      </h4>
      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          label="Organization name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Acme Inc."
          required
        />
        <Input label="Slug" value={slug} disabled hint="Auto-generated from name." />
      </div>
      {error && (
        <p className="text-sm text-semantic-red" role="alert">
          {error}
        </p>
      )}
      <div className="flex gap-2">
        <Button type="submit" size="sm" loading={saving}>
          Create
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

/* ── Organization detail panel ────────────────────────── */

function OrgDetail({ org, role }: { org: Organization; role: OrgRole }) {
  const supabase = createClient();

  const [members, setMembers] = useState<OrgMemberRow[]>([]);
  const [loadingMembers, setLoadingMembers] = useState(true);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<"admin" | "editor" | "viewer">(
    "viewer"
  );
  const [inviting, setInviting] = useState(false);
  const [inviteSuccess, setInviteSuccess] = useState(false);
  const [inviteError, setInviteError] = useState<string | null>(null);

  // Fetch members on mount
  useState(() => {
    (async () => {
      const { data } = await supabase
        .from("organization_members")
        .select("user_id, role")
        .eq("organization_id", org.id);

      const rows = data as Array<{ user_id: string; role: string }> | null;

      if (rows && rows.length > 0) {
        const userIds = rows.map((m) => m.user_id);
        const { data: profileData } = await supabase
          .from("profiles")
          .select("id, display_name, avatar_url")
          .in("id", userIds);

        const profiles = profileData as Array<{ id: string; display_name: string; avatar_url: string | null }> | null;

        const profileMap = new Map(
          (profiles ?? []).map((p) => [p.id, p])
        );

        setMembers(
          rows.map((m) => ({
            user_id: m.user_id,
            role: m.role as OrgRole,
            display_name:
              profileMap.get(m.user_id)?.display_name ?? "Unknown",
            avatar_url: profileMap.get(m.user_id)?.avatar_url ?? null,
          }))
        );
      }

      setLoadingMembers(false);
    })();
  });

  const handleRemoveMember = useCallback(
    async (userId: string) => {
      await supabase
        .from("organization_members")
        .delete()
        .eq("organization_id", org.id)
        .eq("user_id", userId);

      setMembers((prev) => prev.filter((m) => m.user_id !== userId));
    },
    [supabase, org.id]
  );

  const handleInvite = useCallback(
    async (e: FormEvent) => {
      e.preventDefault();
      if (!inviteEmail.trim()) return;

      setInviting(true);
      setInviteError(null);
      setInviteSuccess(false);

      try {
        const res = await fetch("/api/organizations/invite", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            organizationId: org.id,
            email: inviteEmail.trim(),
            role: inviteRole,
          }),
        });

        if (!res.ok) {
          const body = await res.json();
          setInviteError(body.error ?? "Failed to send invitation.");
        } else {
          setInviteSuccess(true);
          setInviteEmail("");
          setTimeout(() => setInviteSuccess(false), 3000);
        }
      } catch {
        setInviteError("Failed to send invitation.");
      }

      setInviting(false);
    },
    [org.id, inviteEmail, inviteRole]
  );

  return (
    <div className="border-t border-border-primary px-4 py-4 space-y-5">
      {/* Members list */}
      <div>
        <h5 className="mb-2 text-sm font-medium text-text-primary flex items-center gap-1.5">
          <Users size={14} /> Members
        </h5>

        {loadingMembers ? (
          <p className="text-sm text-text-tertiary">Loading...</p>
        ) : members.length === 0 ? (
          <p className="text-sm text-text-tertiary">No members yet.</p>
        ) : (
          <div className="space-y-1.5">
            {members.map((member) => (
              <div
                key={member.user_id}
                className="flex items-center gap-3 rounded-md px-3 py-2 hover:bg-bg-hover transition-colors duration-150"
              >
                <div className="flex h-7 w-7 items-center justify-center rounded-full bg-bg-elevated text-xs font-medium text-text-secondary">
                  {member.avatar_url ? (
                    <img
                      src={member.avatar_url}
                      alt=""
                      className="h-7 w-7 rounded-full object-cover"
                    />
                  ) : (
                    member.display_name.charAt(0).toUpperCase()
                  )}
                </div>
                <span className="flex-1 text-sm text-text-primary truncate">
                  {member.display_name}
                </span>
                <RoleBadge role={member.role} />
                {member.role !== "owner" && role === "owner" && (
                  <button
                    type="button"
                    onClick={() => handleRemoveMember(member.user_id)}
                    className="text-text-tertiary hover:text-semantic-red transition-colors duration-150"
                    aria-label={`Remove ${member.display_name}`}
                  >
                    <Trash2 size={14} />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Invite form */}
      <form onSubmit={handleInvite} className="space-y-3">
        <h5 className="text-sm font-medium text-text-primary">
          Invite a member
        </h5>
        <div className="flex gap-2">
          <div className="flex-1">
            <Input
              type="email"
              placeholder="colleague@company.com"
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              required
            />
          </div>
          <select
            value={inviteRole}
            onChange={(e) =>
              setInviteRole(e.target.value as "admin" | "editor" | "viewer")
            }
            className={clsx(
              "h-11 rounded-lg border border-border-primary bg-bg-elevated px-3 text-sm text-text-primary",
              "outline-none transition-colors duration-150",
              "focus:border-blue-500/50 focus:ring-2 focus:ring-blue-500/40"
            )}
          >
            <option value="admin">Admin</option>
            <option value="editor">Editor</option>
            <option value="viewer">Viewer</option>
          </select>
          <Button type="submit" size="md" loading={inviting}>
            <Send size={14} />
            Send invite
          </Button>
        </div>
        {inviteError && (
          <p className="text-sm text-semantic-red" role="alert">
            {inviteError}
          </p>
        )}
        {inviteSuccess && (
          <p className="text-sm text-semantic-green flex items-center gap-1">
            <Check size={14} /> Invitation sent.
          </p>
        )}
      </form>
    </div>
  );
}

/* ── Shared sub-components ────────────────────────────── */

function RoleBadge({ role }: { role: OrgRole }) {
  return (
    <span
      className={clsx(
        "inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-medium capitalize",
        ROLE_COLORS[role]
      )}
    >
      {ROLE_ICONS[role]}
      {role}
    </span>
  );
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border-primary bg-bg-surface px-6 py-12 text-center">
      <Building2 size={32} className="mb-3 text-text-tertiary" />
      <p className="text-sm font-medium text-text-primary">
        No organizations yet
      </p>
      <p className="mt-1 text-xs text-text-secondary">
        Create an organization to collaborate with your team.
      </p>
    </div>
  );
}
