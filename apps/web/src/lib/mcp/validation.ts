import { z } from "zod";

// ── Maximum HTML preview size: 100 KB ────────────────────────────────
const MAX_HTML_PREVIEW_BYTES = 100 * 1024;

/**
 * Validate that an HTML string is plausible markup and does not contain
 * external script sources (inline scripts are allowed).
 */
function isValidHtml(html: string): boolean {
  // Must contain a DOCTYPE or <html tag
  const hasDoctype = /<!doctype\s+html/i.test(html);
  const hasHtmlTag = /<html[\s>]/i.test(html);
  if (!hasDoctype && !hasHtmlTag) {
    return false;
  }

  // Reject external <script src="..."> tags — inline scripts are fine
  const externalScriptPattern = /<script[^>]+src\s*=/i;
  if (externalScriptPattern.test(html)) {
    return false;
  }

  return true;
}

// ── Tool parameter schemas ───────────────────────────────────────────

export const getContextSchema = z.object({
  project_id: z.string().uuid("project_id must be a valid UUID"),
});
export type GetContextParams = z.infer<typeof getContextSchema>;

export const createCommitSchema = z.object({
  project_id: z.string().uuid("project_id must be a valid UUID"),
  message: z
    .string()
    .min(1, "message is required")
    .max(72, "message must be 72 characters or fewer"),
  description: z.string().optional(),
  branch: z.string().min(1).default("main"),
  parent_id: z.string().uuid("parent_id must be a valid UUID").optional(),
  html_preview: z
    .string()
    .min(1, "html_preview is required")
    .refine(
      (val) => new TextEncoder().encode(val).byteLength <= MAX_HTML_PREVIEW_BYTES,
      `html_preview must be under ${MAX_HTML_PREVIEW_BYTES / 1024}KB`
    )
    .refine(isValidHtml, "html_preview must contain a DOCTYPE or <html> tag and must not include external script sources"),
  files_changed: z.array(z.string()).optional(),
  lines_added: z.number().int().nonnegative().optional(),
  lines_removed: z.number().int().nonnegative().optional(),
});
export type CreateCommitParams = z.infer<typeof createCommitSchema>;

export const getCommentsSchema = z.object({
  project_id: z.string().uuid("project_id must be a valid UUID"),
  commit_id: z.string().uuid("commit_id must be a valid UUID").optional(),
});
export type GetCommentsParams = z.infer<typeof getCommentsSchema>;

export const addCommentSchema = z.object({
  project_id: z.string().uuid("project_id must be a valid UUID"),
  commit_id: z.string().uuid("commit_id must be a valid UUID"),
  body: z.string().min(1, "body is required").max(4000, "body must be 4000 characters or fewer"),
});
export type AddCommentParams = z.infer<typeof addCommentSchema>;
