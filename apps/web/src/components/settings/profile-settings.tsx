"use client";

import { useState, useCallback, type FormEvent } from "react";
import { Key, RefreshCw, Upload, Check } from "lucide-react";
import clsx from "clsx";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { createClient } from "@/lib/supabase/client";
import type { Profile } from "@/lib/supabase/types";

interface ProfileSettingsProps {
  profile: Profile;
  email: string;
}

export function ProfileSettings({ profile, email }: ProfileSettingsProps) {
  const supabase = createClient();

  const [displayName, setDisplayName] = useState(profile.display_name);
  const [username, setUsername] = useState(profile.username ?? "");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // MCP API key
  const [keyPrefix] = useState(profile.mcp_api_key_prefix);
  const [regenerating, setRegenerating] = useState(false);
  const [showRegenConfirm, setShowRegenConfirm] = useState(false);
  const [newKey, setNewKey] = useState<string | null>(null);

  const handleSave = useCallback(
    async (e: FormEvent) => {
      e.preventDefault();
      setSaving(true);
      setError(null);
      setSaved(false);

      const { error: updateError } = await supabase
        .from("profiles")
        .update({
          display_name: displayName.trim(),
          username: username.trim() || null,
          updated_at: new Date().toISOString(),
        } as never)
        .eq("id", profile.id);

      if (updateError) {
        setError(updateError.message);
      } else {
        setSaved(true);
        setTimeout(() => setSaved(false), 2000);
      }
      setSaving(false);
    },
    [supabase, profile.id, displayName, username]
  );

  const handleRegenerateKey = useCallback(async () => {
    setRegenerating(true);
    setNewKey(null);

    try {
      const res = await fetch("/api/mcp/regenerate-key", { method: "POST" });
      if (!res.ok) {
        const body = await res.json();
        setError(body.error ?? "Failed to regenerate key");
      } else {
        const body = await res.json();
        setNewKey(body.apiKey);
      }
    } catch {
      setError("Failed to regenerate key");
    }

    setRegenerating(false);
    setShowRegenConfirm(false);
  }, []);

  return (
    <div className="space-y-8">
      {/* ── Profile form ─────────────────────────────────── */}
      <form onSubmit={handleSave} className="space-y-6">
        <SectionHeading
          title="Profile information"
          description="Update your personal details."
        />

        {/* Avatar placeholder */}
        <div className="flex items-center gap-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-bg-elevated border border-border-primary text-text-tertiary">
            {profile.avatar_url ? (
              <img
                src={profile.avatar_url}
                alt=""
                className="h-16 w-16 rounded-full object-cover"
              />
            ) : (
              <span className="text-lg font-semibold">
                {displayName.charAt(0).toUpperCase()}
              </span>
            )}
          </div>
          <div>
            <Button type="button" variant="secondary" size="sm">
              <Upload size={14} />
              Upload avatar
            </Button>
            <p className="mt-1 text-xs text-text-tertiary">
              JPG, PNG or GIF. Max 2 MB.
            </p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Display name"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder="Your name"
            required
          />
          <Input
            label="Username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="username"
            hint="Letters, numbers, hyphens only."
          />
        </div>

        <Input label="Email" value={email} disabled hint="Managed by your authentication provider." />

        {error && (
          <p className="text-sm text-semantic-red" role="alert">
            {error}
          </p>
        )}

        <div className="flex items-center gap-3">
          <Button type="submit" loading={saving}>
            Save changes
          </Button>
          {saved && (
            <span className="inline-flex items-center gap-1 text-sm text-semantic-green">
              <Check size={14} /> Saved
            </span>
          )}
        </div>
      </form>

      <Divider />

      {/* ── MCP API key section ──────────────────────────── */}
      <div className="space-y-4">
        <SectionHeading
          title="MCP API key"
          description="Use this key to authenticate MCP agent connections."
        />

        <div className="flex items-center gap-3">
          <div className="flex h-11 flex-1 items-center rounded-lg border border-border-primary bg-bg-elevated px-3">
            <Key size={14} className="mr-2 text-text-tertiary" />
            <code className="text-sm text-text-secondary font-mono">
              {newKey ?? `${keyPrefix}${"*".repeat(24)}`}
            </code>
          </div>
        </div>

        {newKey && (
          <p className="text-xs text-semantic-amber">
            Copy this key now. It will not be shown again.
          </p>
        )}

        {!showRegenConfirm ? (
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setShowRegenConfirm(true)}
          >
            <RefreshCw size={14} />
            Regenerate key
          </Button>
        ) : (
          <div className="flex items-center gap-3 rounded-lg border border-semantic-amber/30 bg-semantic-amber/5 p-3">
            <p className="flex-1 text-sm text-text-secondary">
              This will invalidate your current key. All existing integrations
              will stop working.
            </p>
            <Button
              variant="danger"
              size="sm"
              onClick={handleRegenerateKey}
              loading={regenerating}
            >
              Confirm
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowRegenConfirm(false)}
            >
              Cancel
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}

/* ── Helpers ───────────────────────────────────────────────── */

function SectionHeading({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div>
      <h3 className="text-base font-medium text-text-primary">{title}</h3>
      <p className="mt-0.5 text-sm text-text-secondary">{description}</p>
    </div>
  );
}

function Divider() {
  return <hr className="border-border-primary" />;
}
