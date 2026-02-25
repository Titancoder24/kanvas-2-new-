"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { Building2, User, ChevronDown, Users } from "lucide-react";

import type { Organization } from "@/lib/supabase/types";

export interface OrgWithMemberCount extends Organization {
  member_count: number;
}

interface OrgSelectorProps {
  organizations: OrgWithMemberCount[];
  selectedOrgId: string | null;
  onSelect: (orgId: string | null) => void;
}

export function OrgSelector({ organizations, selectedOrgId, onSelect }: OrgSelectorProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const selectedOrg = organizations.find((o) => o.id === selectedOrgId) ?? null;
  const label = selectedOrg ? selectedOrg.name : "Personal";

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === "Escape" && open) {
        setOpen(false);
      }
    },
    [open],
  );

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [handleKeyDown]);

  return (
    <div ref={containerRef} className="relative">
      {/* Trigger */}
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="flex items-center gap-2 rounded-lg border border-border-primary bg-bg-card px-3 py-2 text-sm text-text-primary transition-colors duration-150 hover:border-border-focus hover:bg-bg-elevated"
      >
        {selectedOrg ? (
          <Building2 size={14} className="text-text-secondary" />
        ) : (
          <User size={14} className="text-text-secondary" />
        )}
        <span className="max-w-[180px] truncate font-medium">{label}</span>
        <ChevronDown
          size={14}
          className={`text-text-tertiary transition-transform duration-150 ${open ? "rotate-180" : ""}`}
        />
      </button>

      {/* Dropdown */}
      {open && (
        <div className="absolute left-0 top-full z-50 mt-1.5 min-w-[240px] rounded-lg border border-border-primary bg-bg-elevated py-1 shadow-elevated animate-scale-in">
          {/* Personal workspace */}
          <button
            type="button"
            onClick={() => {
              onSelect(null);
              setOpen(false);
            }}
            className={`flex w-full items-center gap-3 px-3 py-2 text-left text-sm transition-colors duration-150 hover:bg-bg-hover ${
              selectedOrgId === null ? "text-text-primary" : "text-text-secondary"
            }`}
          >
            <User size={14} />
            <div className="flex flex-1 flex-col">
              <span className="font-medium">Personal</span>
              <span className="text-2xs text-text-tertiary">Your private workspace</span>
            </div>
            {selectedOrgId === null && (
              <div className="h-1.5 w-1.5 rounded-full bg-blue-500" />
            )}
          </button>

          {organizations.length > 0 && (
            <div className="my-1 border-t border-border-secondary" />
          )}

          {/* Organizations */}
          {organizations.map((org) => (
            <button
              key={org.id}
              type="button"
              onClick={() => {
                onSelect(org.id);
                setOpen(false);
              }}
              className={`flex w-full items-center gap-3 px-3 py-2 text-left text-sm transition-colors duration-150 hover:bg-bg-hover ${
                selectedOrgId === org.id ? "text-text-primary" : "text-text-secondary"
              }`}
            >
              <Building2 size={14} />
              <div className="flex flex-1 flex-col">
                <span className="font-medium">{org.name}</span>
                <div className="flex items-center gap-2 text-2xs text-text-tertiary">
                  <span className="inline-flex items-center gap-0.5">
                    <Users size={10} />
                    {org.member_count}
                  </span>
                  <PlanPill plan={org.plan} />
                </div>
              </div>
              {selectedOrgId === org.id && (
                <div className="h-1.5 w-1.5 rounded-full bg-blue-500" />
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function PlanPill({ plan }: { plan: string }) {
  const label = plan.charAt(0).toUpperCase() + plan.slice(1);

  const colorClasses =
    plan === "free"
      ? "bg-bg-hover text-text-tertiary"
      : plan === "pro"
        ? "bg-blue-500/15 text-blue-400"
        : plan === "team"
          ? "bg-accent-muted text-blue-400"
          : "bg-accent-muted text-blue-400";

  return (
    <span className={`rounded-full px-1.5 py-px text-2xs font-medium leading-none ${colorClasses}`}>
      {label}
    </span>
  );
}
