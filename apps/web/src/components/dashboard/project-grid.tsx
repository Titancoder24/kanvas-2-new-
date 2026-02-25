"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { GitCommit, GitBranch, Plus, Layers } from "lucide-react";

import type { Project } from "@/lib/supabase/types";
import { relativeTime } from "@/lib/utils/relative-time";
import { ProjectCardMenu } from "@/components/dashboard/project-card-menu";
import { NewProjectModal } from "@/components/dashboard/new-project-modal";
import { OrgSelector, type OrgWithMemberCount } from "@/components/dashboard/org-selector";

export interface ProjectWithMeta extends Project {
  branch_count: number;
  members: { id: string; avatar_url: string | null; display_name: string }[];
}

interface ProjectGridProps {
  projects: ProjectWithMeta[];
  organizations: OrgWithMemberCount[];
}

export function ProjectGrid({ projects, organizations }: ProjectGridProps) {
  const [selectedOrgId, setSelectedOrgId] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  const filteredProjects = useMemo(() => {
    if (selectedOrgId === null) {
      return projects.filter((p) => p.organization_id === null);
    }
    return projects.filter((p) => p.organization_id === selectedOrgId);
  }, [projects, selectedOrgId]);

  function handleRename(projectId: string) {
    // Rename logic will be implemented with inline editing
    console.log("Rename project:", projectId);
  }

  function handleDuplicate(projectId: string) {
    console.log("Duplicate project:", projectId);
  }

  function handleArchive(projectId: string) {
    console.log("Archive project:", projectId);
  }

  function handleDelete(projectId: string) {
    console.log("Delete project:", projectId);
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Toolbar row */}
      <div className="flex items-center justify-between">
        <OrgSelector
          organizations={organizations}
          selectedOrgId={selectedOrgId}
          onSelect={setSelectedOrgId}
        />
        <p className="text-sm text-text-tertiary">
          {filteredProjects.length}{" "}
          {filteredProjects.length === 1 ? "project" : "projects"}
        </p>
      </div>

      {/* Grid */}
      <div className="grid gap-5" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))" }}>
        {/* New Project card */}
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="group flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-border-primary bg-transparent transition-all duration-200 hover:border-blue-500/30 hover:bg-bg-card/50"
          style={{ minHeight: "240px" }}
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-bg-elevated text-text-tertiary transition-colors duration-200 group-hover:bg-blue-500/15 group-hover:text-blue-400">
            <Plus size={20} />
          </div>
          <span className="mt-3 text-sm font-medium text-text-secondary transition-colors duration-200 group-hover:text-text-primary">
            New project
          </span>
        </button>

        {/* Project cards */}
        {filteredProjects.map((project) => (
          <ProjectCard
            key={project.id}
            project={project}
            onRename={handleRename}
            onDuplicate={handleDuplicate}
            onArchive={handleArchive}
            onDelete={handleDelete}
          />
        ))}
      </div>

      {/* New project modal */}
      <NewProjectModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        organizationId={selectedOrgId}
      />
    </div>
  );
}

/* ── Project Card ──────────────────────────────────────── */

interface ProjectCardProps {
  project: ProjectWithMeta;
  onRename: (id: string) => void;
  onDuplicate: (id: string) => void;
  onArchive: (id: string) => void;
  onDelete: (id: string) => void;
}

function ProjectCard({
  project,
  onRename,
  onDuplicate,
  onArchive,
  onDelete,
}: ProjectCardProps) {
  const MAX_VISIBLE_AVATARS = 4;
  const visibleMembers = project.members.slice(0, MAX_VISIBLE_AVATARS);
  const extraCount = Math.max(0, project.members.length - MAX_VISIBLE_AVATARS);

  return (
    <Link
      href={`/project/${project.id}`}
      className="group flex flex-col overflow-hidden rounded-xl border border-border-primary bg-bg-card shadow-card transition-all duration-200 hover:border-[rgba(255,255,255,0.12)] hover:shadow-card-hover"
    >
      {/* Thumbnail area */}
      <div className="flex h-[160px] items-center justify-center bg-bg-elevated">
        <Layers size={32} className="text-text-tertiary/40" />
      </div>

      {/* Content */}
      <div className="flex flex-1 flex-col gap-3 p-4">
        {/* Title row */}
        <div className="flex items-start justify-between gap-2">
          <h3 className="truncate text-[15px] font-semibold text-text-primary">
            {project.name}
          </h3>
          <ProjectCardMenu
            projectId={project.id}
            onRename={onRename}
            onDuplicate={onDuplicate}
            onArchive={onArchive}
            onDelete={onDelete}
          />
        </div>

        {/* Timestamp */}
        <p className="font-mono text-xs text-text-tertiary">
          {relativeTime(project.updated_at)}
        </p>

        {/* Stats row */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            {/* Commit count */}
            <span className="flex items-center gap-1 text-xs text-text-tertiary">
              <GitCommit size={13} />
              {project.commit_count}
            </span>

            {/* Branch count */}
            <span className="flex items-center gap-1 text-xs text-text-tertiary">
              <GitBranch size={13} />
              {project.branch_count}
            </span>
          </div>

          {/* Member avatars */}
          {project.members.length > 0 && (
            <div className="flex items-center -space-x-1.5">
              {visibleMembers.map((member) => (
                <MemberAvatar
                  key={member.id}
                  avatarUrl={member.avatar_url}
                  displayName={member.display_name}
                />
              ))}
              {extraCount > 0 && (
                <div className="flex h-6 w-6 items-center justify-center rounded-full border-2 border-bg-card bg-bg-elevated text-2xs font-medium text-text-tertiary">
                  +{extraCount}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </Link>
  );
}

/* ── Member Avatar ─────────────────────────────────────── */

function MemberAvatar({
  avatarUrl,
  displayName,
}: {
  avatarUrl: string | null;
  displayName: string;
}) {
  if (avatarUrl) {
    return (
      <img
        src={avatarUrl}
        alt={displayName}
        className="h-6 w-6 rounded-full border-2 border-bg-card object-cover"
      />
    );
  }

  const initials = displayName
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="flex h-6 w-6 items-center justify-center rounded-full border-2 border-bg-card bg-bg-elevated text-2xs font-medium text-text-secondary">
      {initials}
    </div>
  );
}
