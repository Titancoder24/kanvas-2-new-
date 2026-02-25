"use client";

import { useState, useCallback, type ReactNode } from "react";
import { ClipboardCopy, Check } from "lucide-react";
import clsx from "clsx";

interface CodeBlockProps {
  code: string;
  language?: string;
  className?: string;
  /** Render a custom label in the top-left corner instead of the language tag. */
  label?: ReactNode;
}

function CodeBlock({ code, language, className, label }: CodeBlockProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Fallback for older browsers
      const textarea = document.createElement("textarea");
      textarea.value = code;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    }
  }, [code]);

  return (
    <div
      className={clsx(
        "group relative rounded-lg border border-[rgba(255,255,255,0.08)] bg-[#030712]",
        className
      )}
    >
      {/* Header row */}
      {(label || language) && (
        <div className="flex items-center justify-between border-b border-[rgba(255,255,255,0.06)] px-4 py-2">
          <span className="text-2xs font-medium uppercase tracking-wider text-text-tertiary">
            {label ?? language}
          </span>
          <button
            type="button"
            onClick={handleCopy}
            className={clsx(
              "inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs transition-colors duration-150",
              copied
                ? "text-semantic-green"
                : "text-text-tertiary hover:text-text-secondary"
            )}
            aria-label={copied ? "Copied" : "Copy to clipboard"}
          >
            {copied ? (
              <>
                <Check size={13} aria-hidden="true" />
                Copied
              </>
            ) : (
              <>
                <ClipboardCopy size={13} aria-hidden="true" />
                Copy
              </>
            )}
          </button>
        </div>
      )}

      {/* Code content */}
      <div className="overflow-x-auto p-4">
        <pre className="font-mono text-sm leading-relaxed text-text-primary selection:bg-blue-500/30">
          <code>{code}</code>
        </pre>
      </div>

      {/* Floating copy button when no header */}
      {!label && !language && (
        <button
          type="button"
          onClick={handleCopy}
          className={clsx(
            "absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs transition-all duration-150",
            "opacity-0 group-hover:opacity-100 focus:opacity-100",
            copied
              ? "text-semantic-green"
              : "text-text-tertiary hover:text-text-secondary"
          )}
          aria-label={copied ? "Copied" : "Copy to clipboard"}
        >
          {copied ? (
            <>
              <Check size={13} aria-hidden="true" />
              Copied
            </>
          ) : (
            <>
              <ClipboardCopy size={13} aria-hidden="true" />
              Copy
            </>
          )}
        </button>
      )}
    </div>
  );
}

export { CodeBlock };
export type { CodeBlockProps };
