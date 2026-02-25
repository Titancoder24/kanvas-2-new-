"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { MoreHorizontal, Pencil, Copy, Archive, Trash2 } from "lucide-react";

interface ProjectCardMenuProps {
  projectId: string;
  onRename: (projectId: string) => void;
  onDuplicate: (projectId: string) => void;
  onArchive: (projectId: string) => void;
  onDelete: (projectId: string) => void;
}

interface MenuItem {
  label: string;
  icon: React.ReactNode;
  action: () => void;
  destructive?: boolean;
}

export function ProjectCardMenu({
  projectId,
  onRename,
  onDuplicate,
  onArchive,
  onDelete,
}: ProjectCardMenuProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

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
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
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

  const items: MenuItem[] = [
    {
      label: "Rename",
      icon: <Pencil size={14} />,
      action: () => onRename(projectId),
    },
    {
      label: "Duplicate",
      icon: <Copy size={14} />,
      action: () => onDuplicate(projectId),
    },
    {
      label: "Archive",
      icon: <Archive size={14} />,
      action: () => onArchive(projectId),
    },
    {
      label: "Delete",
      icon: <Trash2 size={14} />,
      action: () => onDelete(projectId),
      destructive: true,
    },
  ];

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setOpen((prev) => !prev);
        }}
        className="flex h-7 w-7 items-center justify-center rounded-md text-text-tertiary transition-colors duration-150 hover:bg-bg-hover hover:text-text-secondary"
        aria-label="Project actions"
      >
        <MoreHorizontal size={16} />
      </button>

      {open && (
        <div className="absolute right-0 top-full z-50 mt-1 min-w-[160px] rounded-lg border border-border-primary bg-bg-elevated py-1 shadow-elevated animate-scale-in">
          {items.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                item.action();
                setOpen(false);
              }}
              className={`flex w-full items-center gap-2.5 px-3 py-2 text-left text-sm transition-colors duration-150 hover:bg-bg-hover ${
                item.destructive
                  ? "text-semantic-red hover:text-semantic-red"
                  : "text-text-secondary hover:text-text-primary"
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
