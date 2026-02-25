"use client";

import { useState } from "react";
import { User, Building2, CreditCard, Shield, Database } from "lucide-react";

import { Tabs } from "@/components/ui/tabs";
import type { Profile, Organization, AuditLog } from "@/lib/supabase/types";
import { ProfileSettings } from "@/components/settings/profile-settings";
import { OrgSettings } from "@/components/settings/org-settings";
import { BillingSettings } from "@/components/settings/billing-settings";
import { SecuritySettings } from "@/components/settings/security-settings";
import { DataPrivacySettings } from "@/components/settings/data-privacy-settings";

interface SettingsShellProps {
  profile: Profile;
  email: string;
  organizations: Organization[];
  orgRoleMap: Record<string, string>;
  auditLogs: AuditLog[];
}

const SETTINGS_TABS = [
  { id: "profile", label: "Profile", icon: <User size={15} /> },
  { id: "organizations", label: "Organizations", icon: <Building2 size={15} /> },
  { id: "billing", label: "Billing", icon: <CreditCard size={15} /> },
  { id: "security", label: "Security", icon: <Shield size={15} /> },
  { id: "data-privacy", label: "Data & Privacy", icon: <Database size={15} /> },
];

export function SettingsShell({
  profile,
  email,
  organizations,
  orgRoleMap,
  auditLogs,
}: SettingsShellProps) {
  const [activeTab, setActiveTab] = useState("profile");

  return (
    <Tabs tabs={SETTINGS_TABS} activeTab={activeTab} onChange={setActiveTab}>
      {activeTab === "profile" && (
        <ProfileSettings profile={profile} email={email} />
      )}
      {activeTab === "organizations" && (
        <OrgSettings organizations={organizations} orgRoleMap={orgRoleMap} />
      )}
      {activeTab === "billing" && (
        <BillingSettings profile={profile} />
      )}
      {activeTab === "security" && (
        <SecuritySettings auditLogs={auditLogs} />
      )}
      {activeTab === "data-privacy" && (
        <DataPrivacySettings profile={profile} />
      )}
    </Tabs>
  );
}
