"use client";

import { useState, useCallback, type FormEvent } from "react";
import {
  Lock,
  Monitor,
  Smartphone,
  Shield,
  Clock,
  Check,
} from "lucide-react";
import clsx from "clsx";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { createClient } from "@/lib/supabase/client";
import type { AuditLog } from "@/lib/supabase/types";

interface SecuritySettingsProps {
  auditLogs: AuditLog[];
}

export function SecuritySettings({ auditLogs }: SecuritySettingsProps) {
  return (
    <div className="space-y-8">
      <ChangePasswordSection />
      <Divider />
      <ActiveSessionsSection />
      <Divider />
      <TwoFactorSection />
      <Divider />
      <AuditLogSection auditLogs={auditLogs} />
    </div>
  );
}

/* ── Change password ───────────────────────────────────── */

function ChangePasswordSection() {
  const supabase = createClient();

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleSubmit = useCallback(
    async (e: FormEvent) => {
      e.preventDefault();
      setError(null);
      setSuccess(false);

      if (newPassword !== confirmPassword) {
        setError("Passwords do not match.");
        return;
      }

      if (newPassword.length < 8) {
        setError("Password must be at least 8 characters.");
        return;
      }

      setSaving(true);

      const { error: updateError } = await supabase.auth.updateUser({
        password: newPassword,
      });

      if (updateError) {
        setError(updateError.message);
      } else {
        setSuccess(true);
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
        setTimeout(() => setSuccess(false), 3000);
      }

      setSaving(false);
    },
    [supabase, newPassword, confirmPassword]
  );

  return (
    <div className="space-y-4">
      <SectionHeading
        icon={<Lock size={16} />}
        title="Change password"
        description="Update your account password."
      />

      <form onSubmit={handleSubmit} className="max-w-md space-y-4">
        <Input
          label="Current password"
          type="password"
          value={currentPassword}
          onChange={(e) => setCurrentPassword(e.target.value)}
          required
        />
        <Input
          label="New password"
          type="password"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          hint="Minimum 8 characters."
          required
        />
        <Input
          label="Confirm new password"
          type="password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          required
        />

        {error && (
          <p className="text-sm text-semantic-red" role="alert">
            {error}
          </p>
        )}

        <div className="flex items-center gap-3">
          <Button type="submit" loading={saving}>
            Update password
          </Button>
          {success && (
            <span className="inline-flex items-center gap-1 text-sm text-semantic-green">
              <Check size={14} /> Password updated
            </span>
          )}
        </div>
      </form>
    </div>
  );
}

/* ── Active sessions ───────────────────────────────────── */

function ActiveSessionsSection() {
  const sessions = [
    {
      id: "current",
      device: "Current session",
      icon: <Monitor size={16} />,
      location: "Detected from browser",
      lastActive: "Now",
      isCurrent: true,
    },
  ];

  return (
    <div className="space-y-4">
      <SectionHeading
        icon={<Monitor size={16} />}
        title="Active sessions"
        description="Devices where you are currently signed in."
      />

      <div className="space-y-2">
        {sessions.map((session) => (
          <div
            key={session.id}
            className="flex items-center gap-3 rounded-lg border border-border-primary bg-bg-surface px-4 py-3"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-bg-elevated text-text-tertiary">
              {session.icon}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-text-primary">
                {session.device}
              </p>
              <p className="text-xs text-text-tertiary">
                {session.location}
              </p>
            </div>
            <span className="text-xs text-text-tertiary">
              {session.lastActive}
            </span>
            {session.isCurrent && (
              <span className="rounded-md bg-semantic-green/10 px-2 py-0.5 text-2xs font-medium text-semantic-green border border-semantic-green/20">
                Current
              </span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

/* ── Two-factor auth ───────────────────────────────────── */

function TwoFactorSection() {
  return (
    <div className="space-y-4">
      <SectionHeading
        icon={<Smartphone size={16} />}
        title="Two-factor authentication"
        description="Add an extra layer of security to your account."
      />

      <div className="flex items-center gap-3 rounded-lg border border-border-primary bg-bg-surface px-4 py-4">
        <Shield size={20} className="text-text-tertiary" />
        <div className="flex-1">
          <p className="text-sm text-text-primary">
            Two-factor authentication is not yet enabled.
          </p>
          <p className="text-xs text-text-tertiary">
            Authenticator app and SMS support are coming soon.
          </p>
        </div>
        <span className="rounded-md bg-semantic-amber/10 px-2 py-0.5 text-2xs font-medium text-semantic-amber border border-semantic-amber/20">
          Coming soon
        </span>
      </div>
    </div>
  );
}

/* ── Audit log viewer ──────────────────────────────────── */

function AuditLogSection({ auditLogs }: { auditLogs: AuditLog[] }) {
  return (
    <div className="space-y-4">
      <SectionHeading
        icon={<Clock size={16} />}
        title="Audit log"
        description="Recent security-related events on your account."
      />

      {auditLogs.length === 0 ? (
        <p className="text-sm text-text-tertiary">No audit log entries yet.</p>
      ) : (
        <div className="overflow-hidden rounded-lg border border-border-primary">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-border-primary bg-bg-surface">
                <th className="px-4 py-2.5 font-medium text-text-secondary">
                  Action
                </th>
                <th className="px-4 py-2.5 font-medium text-text-secondary">
                  Resource
                </th>
                <th className="px-4 py-2.5 font-medium text-text-secondary text-right">
                  Timestamp
                </th>
              </tr>
            </thead>
            <tbody>
              {auditLogs.map((log) => (
                <tr
                  key={log.id}
                  className="border-b border-border-primary last:border-0 hover:bg-bg-hover transition-colors duration-150"
                >
                  <td className="px-4 py-2.5 text-text-primary">
                    <code className="rounded bg-bg-elevated px-1.5 py-0.5 text-xs font-mono">
                      {log.action}
                    </code>
                  </td>
                  <td className="px-4 py-2.5 text-text-secondary">
                    {log.resource_type}
                    {log.resource_id && (
                      <span className="ml-1 text-text-tertiary">
                        ({log.resource_id.slice(0, 8)})
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-2.5 text-text-tertiary text-right whitespace-nowrap">
                    {new Date(log.created_at).toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

/* ── Shared helpers ────────────────────────────────────── */

function SectionHeading({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="flex items-start gap-2">
      <span className="mt-0.5 text-text-tertiary">{icon}</span>
      <div>
        <h3 className="text-base font-medium text-text-primary">{title}</h3>
        <p className="mt-0.5 text-sm text-text-secondary">{description}</p>
      </div>
    </div>
  );
}

function Divider() {
  return <hr className="border-border-primary" />;
}
