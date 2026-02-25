"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell } from "lucide-react";

import type { Profile } from "@/lib/supabase/types";

interface AppHeaderProps {
  profile: Profile | null;
  hasUnreadNotifications?: boolean;
}

const NAV_LINKS = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/settings", label: "Settings" },
  { href: "/docs", label: "Docs" },
] as const;

function PlanBadge({ plan }: { plan: string }) {
  const label = plan.charAt(0).toUpperCase() + plan.slice(1);
  const colorClasses =
    plan === "free"
      ? "bg-bg-elevated text-text-secondary"
      : plan === "pro"
        ? "bg-blue-500/15 text-blue-400"
        : "bg-accent-muted text-blue-400";

  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium leading-none ${colorClasses}`}
    >
      {label}
    </span>
  );
}

function UserAvatar({ profile }: { profile: Profile | null }) {
  if (profile?.avatar_url) {
    return (
      <img
        src={profile.avatar_url}
        alt={profile.display_name}
        className="h-8 w-8 rounded-full object-cover"
      />
    );
  }

  const initials = profile?.display_name
    ? profile.display_name
        .split(" ")
        .map((w) => w[0])
        .join("")
        .slice(0, 2)
        .toUpperCase()
    : "?";

  return (
    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-bg-elevated text-xs font-medium text-text-secondary">
      {initials}
    </div>
  );
}

export function AppHeader({ profile, hasUnreadNotifications = false }: AppHeaderProps) {
  const pathname = usePathname();

  return (
    <header className="flex h-12 shrink-0 items-center justify-between border-b border-border-primary bg-bg-surface px-4">
      {/* Left section: logo + nav */}
      <div className="flex items-center gap-6">
        {/* Logo */}
        <Link href="/dashboard" className="flex items-center gap-2.5">
          <div className="flex h-7 w-7 items-center justify-center rounded-md bg-blue-500">
            <span className="text-xs font-bold tracking-tight text-white">K</span>
          </div>
          <span className="text-sm font-semibold tracking-tight text-text-primary">
            Kanvas
          </span>
        </Link>

        {/* Nav links */}
        <nav className="flex items-center gap-1">
          {NAV_LINKS.map((link) => {
            const isActive =
              link.href === "/dashboard"
                ? pathname === "/dashboard" || pathname.startsWith("/dashboard/")
                : pathname.startsWith(link.href);

            return (
              <Link
                key={link.href}
                href={link.href}
                className={`rounded-md px-2.5 py-1.5 text-[13px] font-medium transition-colors duration-150 ${
                  isActive
                    ? "text-text-primary"
                    : "text-text-secondary hover:text-text-primary"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Right section: notifications, plan, avatar */}
      <div className="flex items-center gap-3">
        {/* Notification bell */}
        <button
          type="button"
          className="relative flex h-8 w-8 items-center justify-center rounded-md text-text-secondary transition-colors duration-150 hover:bg-bg-hover hover:text-text-primary"
          aria-label="Notifications"
        >
          <Bell size={16} />
          {hasUnreadNotifications && (
            <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-semantic-red" />
          )}
        </button>

        {/* Plan badge */}
        {profile && <PlanBadge plan={profile.plan} />}

        {/* User avatar */}
        <UserAvatar profile={profile} />
      </div>
    </header>
  );
}
