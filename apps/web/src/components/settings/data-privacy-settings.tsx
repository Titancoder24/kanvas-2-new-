"use client";

import { useState, useCallback, type FormEvent } from "react";
import {
  Download,
  Trash2,
  AlertTriangle,
  FileText,
  Cookie,
  Clock,
  Loader2,
} from "lucide-react";
import clsx from "clsx";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Profile } from "@/lib/supabase/types";

interface DataPrivacySettingsProps {
  profile: Profile;
}

export function DataPrivacySettings({ profile }: DataPrivacySettingsProps) {
  return (
    <div className="space-y-8">
      <DataExportSection />
      <Divider />
      <DataRetentionSection />
      <Divider />
      <CookiePreferencesSection />
      <Divider />
      <DeleteAccountSection />
    </div>
  );
}

/* ── Data export ───────────────────────────────────────── */

function DataExportSection() {
  const [exporting, setExporting] = useState(false);
  const [exported, setExported] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleExport = useCallback(async () => {
    setExporting(true);
    setError(null);
    setExported(false);

    try {
      const res = await fetch("/api/data-export");

      if (!res.ok) {
        const body = await res.json();
        setError(body.error ?? "Failed to export data.");
        setExporting(false);
        return;
      }

      // Trigger download
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `kanvas-data-export-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      setExported(true);
    } catch {
      setError("Failed to export data.");
    }

    setExporting(false);
  }, []);

  return (
    <div className="space-y-4">
      <SectionHeading
        icon={<Download size={16} />}
        title="Export my data"
        description="Download a copy of all your data in JSON format. This includes your profile, projects, commits, and comments."
      />

      <div className="flex items-center gap-3">
        <Button
          variant="secondary"
          size="sm"
          loading={exporting}
          onClick={handleExport}
        >
          <Download size={14} />
          Export my data
        </Button>
        {exported && (
          <span className="text-sm text-semantic-green">
            Download started.
          </span>
        )}
        {error && (
          <span className="text-sm text-semantic-red">{error}</span>
        )}
      </div>

      <p className="text-xs text-text-tertiary">
        Under GDPR Article 20, you have the right to receive your personal data
        in a structured, commonly used, and machine-readable format.
      </p>
    </div>
  );
}

/* ── Data retention policy ─────────────────────────────── */

function DataRetentionSection() {
  const retentionPolicies = [
    {
      category: "Account data",
      retention: "Retained until account deletion",
      description: "Profile information, email, display name",
    },
    {
      category: "Projects & commits",
      retention: "Retained until project or account deletion",
      description: "Canvas data, commit history, file snapshots",
    },
    {
      category: "Audit logs",
      retention: "90 days",
      description: "Security events, API access logs",
    },
    {
      category: "Deleted account data",
      retention: "30 days after deletion",
      description: "Soft-deleted data before permanent removal",
    },
  ];

  return (
    <div className="space-y-4">
      <SectionHeading
        icon={<Clock size={16} />}
        title="Data retention"
        description="How long we keep your data."
      />

      <div className="space-y-2">
        {retentionPolicies.map((policy) => (
          <div
            key={policy.category}
            className="flex items-start gap-3 rounded-lg border border-border-primary bg-bg-surface px-4 py-3"
          >
            <FileText size={14} className="mt-0.5 text-text-tertiary flex-shrink-0" />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-text-primary">
                {policy.category}
              </p>
              <p className="text-xs text-text-tertiary">
                {policy.description}
              </p>
            </div>
            <span className="text-xs text-text-secondary whitespace-nowrap">
              {policy.retention}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ── Cookie preferences ────────────────────────────────── */

function CookiePreferencesSection() {
  return (
    <div className="space-y-4">
      <SectionHeading
        icon={<Cookie size={16} />}
        title="Cookie preferences"
        description="Manage how cookies are used on your account."
      />

      <div className="rounded-lg border border-border-primary bg-bg-surface px-4 py-4">
        <div className="space-y-3">
          <CookieToggle
            name="Essential cookies"
            description="Required for authentication and core functionality."
            enabled
            locked
          />
          <CookieToggle
            name="Analytics cookies"
            description="Help us understand how you use Kanvas."
            enabled={false}
            locked={false}
          />
          <CookieToggle
            name="Marketing cookies"
            description="Used to personalize advertising."
            enabled={false}
            locked={false}
          />
        </div>
      </div>
    </div>
  );
}

function CookieToggle({
  name,
  description,
  enabled,
  locked,
}: {
  name: string;
  description: string;
  enabled: boolean;
  locked: boolean;
}) {
  const [isOn, setIsOn] = useState(enabled);

  return (
    <div className="flex items-center justify-between gap-4 py-1">
      <div>
        <p className="text-sm text-text-primary">{name}</p>
        <p className="text-xs text-text-tertiary">{description}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={isOn}
        disabled={locked}
        onClick={() => !locked && setIsOn(!isOn)}
        className={clsx(
          "relative inline-flex h-6 w-10 flex-shrink-0 rounded-full transition-colors duration-200",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40",
          isOn ? "bg-blue-500" : "bg-bg-elevated border border-border-primary",
          locked && "opacity-50 cursor-not-allowed"
        )}
      >
        <span
          className={clsx(
            "pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow-sm transition-transform duration-200",
            isOn ? "translate-x-[18px]" : "translate-x-0.5",
            "mt-0.5"
          )}
        />
      </button>
    </div>
  );
}

/* ── Delete account ────────────────────────────────────── */

function DeleteAccountSection() {
  const [showConfirm, setShowConfirm] = useState(false);
  const [confirmText, setConfirmText] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isConfirmed = confirmText === "DELETE";

  const handleDelete = useCallback(async () => {
    if (!isConfirmed) return;

    setDeleting(true);
    setError(null);

    try {
      const res = await fetch("/api/account/delete", { method: "POST" });

      if (!res.ok) {
        const body = await res.json();
        setError(body.error ?? "Failed to delete account.");
        setDeleting(false);
        return;
      }

      // Redirect to homepage after deletion
      window.location.href = "/";
    } catch {
      setError("Failed to delete account.");
      setDeleting(false);
    }
  }, [isConfirmed]);

  return (
    <div className="space-y-4">
      <SectionHeading
        icon={<Trash2 size={16} />}
        title="Delete account"
        description="Permanently delete your account and all associated data. This action cannot be undone."
      />

      {!showConfirm ? (
        <Button
          variant="danger"
          size="sm"
          onClick={() => setShowConfirm(true)}
        >
          <Trash2 size={14} />
          Delete my account
        </Button>
      ) : (
        <div className="rounded-lg border border-semantic-red/30 bg-semantic-red/5 p-4 space-y-4">
          <div className="flex items-start gap-3">
            <AlertTriangle
              size={20}
              className="mt-0.5 flex-shrink-0 text-semantic-red"
            />
            <div>
              <p className="text-sm font-medium text-text-primary">
                Are you absolutely sure?
              </p>
              <p className="mt-1 text-sm text-text-secondary">
                This will permanently delete your account, all projects,
                commits, comments, and remove you from all organizations.
                This action cannot be undone.
              </p>
            </div>
          </div>

          <div className="max-w-sm">
            <Input
              label='Type "DELETE" to confirm'
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              placeholder="DELETE"
            />
          </div>

          {error && (
            <p className="text-sm text-semantic-red" role="alert">
              {error}
            </p>
          )}

          <div className="flex gap-2">
            <Button
              variant="danger"
              size="sm"
              disabled={!isConfirmed}
              loading={deleting}
              onClick={handleDelete}
            >
              Permanently delete account
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setShowConfirm(false);
                setConfirmText("");
                setError(null);
              }}
            >
              Cancel
            </Button>
          </div>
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
