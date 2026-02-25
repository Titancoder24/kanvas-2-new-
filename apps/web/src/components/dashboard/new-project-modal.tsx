"use client";

import { useState, useEffect, useCallback, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { ProjectInsert } from "@/lib/supabase/types";

interface NewProjectModalProps {
  open: boolean;
  onClose: () => void;
  organizationId: string | null;
}

export function NewProjectModal({
  open,
  onClose,
  organizationId,
}: NewProjectModalProps) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [repoUrl, setRepoUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleEscape = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === "Escape" && open) {
        onClose();
      }
    },
    [open, onClose],
  );

  useEffect(() => {
    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [handleEscape]);

  // Lock body scroll when modal is open
  useEffect(() => {
    if (open) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  function resetForm() {
    setName("");
    setDescription("");
    setRepoUrl("");
    setError(null);
    setLoading(false);
  }

  function handleClose() {
    resetForm();
    onClose();
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const trimmedName = name.trim();
    if (!trimmedName) {
      setError("Project name is required.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        setError("You must be signed in to create a project.");
        setLoading(false);
        return;
      }

      const insertPayload: ProjectInsert = {
        name: trimmedName,
        description: description.trim() || null,
        repo_url: repoUrl.trim() || null,
        owner_id: user.id,
        organization_id: organizationId,
      };

      const { data, error: insertError } = await supabase
        .from("projects")
        .insert(insertPayload as never)
        .select("id")
        .single();

      if (insertError) {
        setError(insertError.message);
        setLoading(false);
        return;
      }

      const projectId = (data as { id: string } | null)?.id;
      if (!projectId) {
        setError("Failed to create project.");
        setLoading(false);
        return;
      }

      resetForm();
      onClose();
      router.push(`/project/${projectId}`);
      router.refresh();
    } catch {
      setError("An unexpected error occurred. Please try again.");
      setLoading(false);
    }
  }

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          {/* Overlay */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="absolute inset-0 bg-[rgba(3,7,18,0.7)]"
            onClick={handleClose}
          />

          {/* Modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="relative w-full max-w-[480px] rounded-xl border border-border-primary bg-bg-elevated p-6 shadow-modal"
          >
            {/* Header */}
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-text-primary">
                Create new project
              </h2>
              <button
                type="button"
                onClick={handleClose}
                className="flex h-7 w-7 items-center justify-center rounded-md text-text-tertiary transition-colors duration-150 hover:bg-bg-hover hover:text-text-secondary"
                aria-label="Close"
              >
                <X size={16} />
              </button>
            </div>

            {/* Error */}
            {error && (
              <div
                className="mt-4 rounded-lg border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-400"
                role="alert"
              >
                {error}
              </div>
            )}

            {/* Form */}
            <form onSubmit={handleSubmit} className="mt-5 flex flex-col gap-4">
              <Input
                label="Project name"
                type="text"
                placeholder="My awesome project"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                autoFocus
              />

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="project-description"
                  className="text-sm font-medium text-text-secondary"
                >
                  Description{" "}
                  <span className="text-text-tertiary">(optional)</span>
                </label>
                <textarea
                  id="project-description"
                  placeholder="What is this project about?"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={3}
                  className="w-full resize-none rounded-lg border border-border-primary bg-bg-elevated px-3 py-2.5 text-sm text-text-primary placeholder:text-text-tertiary outline-none transition-colors duration-150 focus:border-blue-500/50 focus:ring-2 focus:ring-blue-500/40"
                />
              </div>

              <Input
                label="GitHub repo URL"
                type="url"
                placeholder="https://github.com/user/repo"
                value={repoUrl}
                onChange={(e) => setRepoUrl(e.target.value)}
                hint="Optional. Link a GitHub repository to this project."
              />

              {/* Actions */}
              <div className="mt-2 flex items-center justify-end gap-3">
                <Button
                  type="button"
                  variant="secondary"
                  size="md"
                  onClick={handleClose}
                  disabled={loading}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="md"
                  loading={loading}
                >
                  Create project
                </Button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
