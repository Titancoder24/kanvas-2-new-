"use client";

import { useState, useEffect, useCallback, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  ClipboardCopy,
  Check,
  Terminal,
  Code2,
  MessageSquare,
  Sparkles,
  ArrowRight,
  Plus,
  AlertTriangle,
  Github,
  ExternalLink,
} from "lucide-react";
import clsx from "clsx";

import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CodeBlock } from "@/components/ui/code-block";
import { Tabs } from "@/components/ui/tabs";
import type { Tab } from "@/components/ui/tabs";
import type { Profile, Project } from "@/lib/supabase/types";

/* ═══════════════════════════════════════════════════════════════════════════
   Constants
   ═══════════════════════════════════════════════════════════════════════════ */

const STEPS = [
  { id: 1, label: "Copy URL" },
  { id: 2, label: "Connect AI" },
  { id: 3, label: "First project" },
] as const;

const AI_TOOL_TABS: Tab[] = [
  { id: "claude-desktop", label: "Claude Desktop", icon: <Sparkles size={15} /> },
  { id: "cursor", label: "Cursor", icon: <Code2 size={15} /> },
  { id: "claude-code", label: "Claude Code", icon: <Terminal size={15} /> },
  { id: "chatgpt", label: "ChatGPT", icon: <MessageSquare size={15} /> },
];

/* ═══════════════════════════════════════════════════════════════════════════
   Helper: copy to clipboard
   ═══════════════════════════════════════════════════════════════════════════ */

async function copyToClipboard(text: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand("copy");
    document.body.removeChild(textarea);
  }
}

/* ═══════════════════════════════════════════════════════════════════════════
   Progress Indicator
   ═══════════════════════════════════════════════════════════════════════════ */

function ProgressIndicator({
  currentStep,
}: {
  currentStep: number;
}) {
  return (
    <div className="flex items-center justify-center gap-0" aria-label="Onboarding progress">
      {STEPS.map((step, index) => {
        const isCompleted = currentStep > step.id;
        const isActive = currentStep === step.id;
        const isUpcoming = currentStep < step.id;

        return (
          <div key={step.id} className="flex items-center">
            {/* Dot */}
            <div
              className={clsx(
                "flex h-8 w-8 items-center justify-center rounded-full text-xs font-semibold transition-all duration-300",
                isCompleted && "bg-blue-500 text-white",
                isActive && "bg-blue-500 text-white shadow-glow-blue",
                isUpcoming && "border border-[rgba(255,255,255,0.12)] bg-bg-elevated text-text-tertiary"
              )}
              aria-current={isActive ? "step" : undefined}
            >
              {isCompleted ? (
                <Check size={14} strokeWidth={3} aria-hidden="true" />
              ) : (
                step.id
              )}
            </div>

            {/* Connector line */}
            {index < STEPS.length - 1 && (
              <div
                className={clsx(
                  "h-px w-12 transition-colors duration-300",
                  currentStep > step.id ? "bg-blue-500" : "bg-[rgba(255,255,255,0.08)]"
                )}
                aria-hidden="true"
              />
            )}
          </div>
        );
      })}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
   Step 1: Copy Your MCP Server URL
   ═══════════════════════════════════════════════════════════════════════════ */

function StepCopyUrl({
  mcpUrl,
  onContinue,
}: {
  mcpUrl: string;
  onContinue: () => void;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = useCallback(async () => {
    await copyToClipboard(mcpUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }, [mcpUrl]);

  return (
    <div className="animate-fade-in flex flex-col">
      <h1 className="text-2xl font-semibold tracking-tight text-text-primary">
        Your MCP Server URL
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-text-secondary">
        This is the unique endpoint that connects your AI tools to Kanvas.
        Every commit, branch, and design change flows through this URL.
      </p>

      {/* URL display */}
      <div className="mt-8">
        <div className="group relative rounded-lg border border-[rgba(255,255,255,0.08)] bg-[#030712]">
          <div className="overflow-x-auto p-5">
            <pre className="font-mono text-sm leading-relaxed text-blue-400 selection:bg-blue-500/30">
              <code>{mcpUrl}</code>
            </pre>
          </div>

          {/* Copy button */}
          <button
            type="button"
            onClick={handleCopy}
            className={clsx(
              "absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition-all duration-150",
              copied
                ? "border-green-500/30 bg-green-500/10 text-green-400"
                : "border-[rgba(255,255,255,0.08)] bg-bg-elevated text-text-secondary hover:border-[rgba(255,255,255,0.15)] hover:text-text-primary"
            )}
            aria-label={copied ? "Copied" : "Copy to clipboard"}
          >
            {copied ? (
              <>
                <Check size={13} strokeWidth={2.5} aria-hidden="true" />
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
      </div>

      {/* Security warning */}
      <div className="mt-4 flex items-start gap-2.5 rounded-lg border border-amber-500/20 bg-amber-500/5 px-4 py-3">
        <AlertTriangle
          size={15}
          className="mt-0.5 flex-shrink-0 text-amber-400"
          aria-hidden="true"
        />
        <p className="text-xs leading-relaxed text-amber-200/80">
          Keep this private. Anyone with this URL can read and write to your projects.
        </p>
      </div>

      {/* Continue */}
      <Button
        variant="primary"
        size="lg"
        className="mt-8 self-end"
        onClick={onContinue}
      >
        Continue
        <ArrowRight size={16} aria-hidden="true" />
      </Button>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
   Step 2: Connect Your AI Tool
   ═══════════════════════════════════════════════════════════════════════════ */

function getClaudeDesktopConfig(mcpUrl: string): string {
  return JSON.stringify(
    {
      mcpServers: {
        kanvas: {
          url: mcpUrl,
        },
      },
    },
    null,
    2
  );
}

function getCursorConfig(mcpUrl: string): string {
  return JSON.stringify(
    {
      "mcp.servers": {
        kanvas: {
          url: mcpUrl,
        },
      },
    },
    null,
    2
  );
}

function getClaudeCodeCommand(mcpUrl: string): string {
  return `claude mcp add --scope project --transport http kanvas "${mcpUrl}"`;
}

function getChatGptInstructions(mcpUrl: string): string {
  return `MCP Server URL:\n${mcpUrl}\n\nAction endpoint:\n${mcpUrl}`;
}

function StepConnectAI({
  mcpUrl,
  onContinue,
  onBack,
}: {
  mcpUrl: string;
  onContinue: () => void;
  onBack: () => void;
}) {
  const [activeTab, setActiveTab] = useState("claude-desktop");

  return (
    <div className="animate-fade-in flex flex-col">
      <h1 className="text-2xl font-semibold tracking-tight text-text-primary">
        Connect Your AI Tool
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-text-secondary">
        Add Kanvas as an MCP server in your preferred AI tool.
        This takes about 30 seconds.
      </p>

      <div className="mt-8">
        <Tabs tabs={AI_TOOL_TABS} activeTab={activeTab} onChange={setActiveTab}>
          {/* Claude Desktop */}
          {activeTab === "claude-desktop" && (
            <div className="flex flex-col gap-5">
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-text-tertiary">
                  Prerequisites
                </h3>
                <p className="mt-2 text-sm text-text-secondary">
                  Claude Desktop app installed.{" "}
                  <a
                    href="https://claude.ai/download"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-blue-400 transition-colors hover:text-blue-500"
                  >
                    Download
                    <ExternalLink size={12} aria-hidden="true" />
                  </a>
                </p>
              </div>

              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-text-tertiary">
                  Configuration
                </h3>
                <p className="mt-2 text-sm text-text-secondary">
                  Open <span className="font-mono text-text-primary">Settings</span>{" "}
                  &rarr; <span className="font-mono text-text-primary">Developer</span>{" "}
                  &rarr; <span className="font-mono text-text-primary">Edit Config</span>.
                  Paste the following:
                </p>
                <div className="mt-3">
                  <CodeBlock
                    code={getClaudeDesktopConfig(mcpUrl)}
                    language="json"
                  />
                </div>
              </div>

              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-text-tertiary">
                  Steps
                </h3>
                <ol className="mt-2 flex flex-col gap-2 text-sm text-text-secondary">
                  <li className="flex items-start gap-2.5">
                    <span className="flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-bg-elevated text-2xs font-semibold text-text-tertiary">
                      1
                    </span>
                    Open Claude Desktop and go to Settings
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-bg-elevated text-2xs font-semibold text-text-tertiary">
                      2
                    </span>
                    Navigate to Developer &rarr; Edit Config
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-bg-elevated text-2xs font-semibold text-text-tertiary">
                      3
                    </span>
                    Paste the JSON config above and save
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-bg-elevated text-2xs font-semibold text-text-tertiary">
                      4
                    </span>
                    Restart Claude Desktop to apply changes
                  </li>
                </ol>
              </div>
            </div>
          )}

          {/* Cursor */}
          {activeTab === "cursor" && (
            <div className="flex flex-col gap-5">
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-text-tertiary">
                  Prerequisites
                </h3>
                <p className="mt-2 text-sm text-text-secondary">
                  Cursor IDE installed with MCP support enabled.{" "}
                  <a
                    href="https://cursor.sh"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-blue-400 transition-colors hover:text-blue-500"
                  >
                    Download Cursor
                    <ExternalLink size={12} aria-hidden="true" />
                  </a>
                </p>
              </div>

              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-text-tertiary">
                  Configuration
                </h3>
                <p className="mt-2 text-sm text-text-secondary">
                  Open <span className="font-mono text-text-primary">Settings</span>{" "}
                  &rarr; <span className="font-mono text-text-primary">MCP</span>.
                  Add the following server configuration:
                </p>
                <div className="mt-3">
                  <CodeBlock
                    code={getCursorConfig(mcpUrl)}
                    language="json"
                  />
                </div>
              </div>

              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-text-tertiary">
                  Steps
                </h3>
                <ol className="mt-2 flex flex-col gap-2 text-sm text-text-secondary">
                  <li className="flex items-start gap-2.5">
                    <span className="flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-bg-elevated text-2xs font-semibold text-text-tertiary">
                      1
                    </span>
                    Open Cursor Settings (Cmd/Ctrl + ,)
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-bg-elevated text-2xs font-semibold text-text-tertiary">
                      2
                    </span>
                    Navigate to the MCP section
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-bg-elevated text-2xs font-semibold text-text-tertiary">
                      3
                    </span>
                    Add a new MCP server with the config above
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-bg-elevated text-2xs font-semibold text-text-tertiary">
                      4
                    </span>
                    The server will connect automatically
                  </li>
                </ol>
              </div>
            </div>
          )}

          {/* Claude Code */}
          {activeTab === "claude-code" && (
            <div className="flex flex-col gap-5">
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-text-tertiary">
                  Prerequisites
                </h3>
                <p className="mt-2 text-sm text-text-secondary">
                  Claude Code CLI installed.{" "}
                  <a
                    href="https://docs.anthropic.com/en/docs/claude-code"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-blue-400 transition-colors hover:text-blue-500"
                  >
                    Install Claude Code
                    <ExternalLink size={12} aria-hidden="true" />
                  </a>
                </p>
              </div>

              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-text-tertiary">
                  Command
                </h3>
                <p className="mt-2 text-sm text-text-secondary">
                  Run this command in your project directory:
                </p>
                <div className="mt-3">
                  <CodeBlock
                    code={getClaudeCodeCommand(mcpUrl)}
                    language="bash"
                  />
                </div>
              </div>

              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-text-tertiary">
                  Steps
                </h3>
                <ol className="mt-2 flex flex-col gap-2 text-sm text-text-secondary">
                  <li className="flex items-start gap-2.5">
                    <span className="flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-bg-elevated text-2xs font-semibold text-text-tertiary">
                      1
                    </span>
                    Open your terminal in your project root
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-bg-elevated text-2xs font-semibold text-text-tertiary">
                      2
                    </span>
                    Paste and run the command above
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-bg-elevated text-2xs font-semibold text-text-tertiary">
                      3
                    </span>
                    Kanvas will be available as a tool in your next Claude Code session
                  </li>
                </ol>
              </div>
            </div>
          )}

          {/* ChatGPT */}
          {activeTab === "chatgpt" && (
            <div className="flex flex-col gap-5">
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-text-tertiary">
                  Prerequisites
                </h3>
                <p className="mt-2 text-sm text-text-secondary">
                  A ChatGPT Plus or Team subscription with access to custom GPTs and actions.
                </p>
              </div>

              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-text-tertiary">
                  Server Details
                </h3>
                <p className="mt-2 text-sm text-text-secondary">
                  Use these values when configuring your custom GPT action:
                </p>
                <div className="mt-3">
                  <CodeBlock
                    code={getChatGptInstructions(mcpUrl)}
                    language="text"
                  />
                </div>
              </div>

              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-text-tertiary">
                  Steps
                </h3>
                <ol className="mt-2 flex flex-col gap-2 text-sm text-text-secondary">
                  <li className="flex items-start gap-2.5">
                    <span className="flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-bg-elevated text-2xs font-semibold text-text-tertiary">
                      1
                    </span>
                    Go to ChatGPT &rarr; Explore GPTs &rarr; Create
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-bg-elevated text-2xs font-semibold text-text-tertiary">
                      2
                    </span>
                    Under Configure, click Add Actions
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-bg-elevated text-2xs font-semibold text-text-tertiary">
                      3
                    </span>
                    Set the server URL to your MCP endpoint above
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-bg-elevated text-2xs font-semibold text-text-tertiary">
                      4
                    </span>
                    Import the schema from the endpoint and save
                  </li>
                </ol>
              </div>
            </div>
          )}
        </Tabs>
      </div>

      {/* Navigation */}
      <div className="mt-8 flex items-center justify-between">
        <button
          type="button"
          onClick={onBack}
          className="text-sm font-medium text-text-secondary transition-colors hover:text-text-primary"
        >
          Back
        </button>
        <Button variant="primary" size="lg" onClick={onContinue}>
          Continue
          <ArrowRight size={16} aria-hidden="true" />
        </Button>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
   Step 3: Create Your First Project
   ═══════════════════════════════════════════════════════════════════════════ */

function StepCreateProject({
  onBack,
}: {
  onBack: () => void;
}) {
  const router = useRouter();
  const [projectName, setProjectName] = useState("");
  const [repoUrl, setRepoUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const trimmedName = projectName.trim();
    if (!trimmedName) {
      setError("Project name is required.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const supabase = createClient();

      // Get current user
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        setError("You must be signed in. Please refresh and try again.");
        return;
      }

      // Create the project
      const { data: project, error: projectError } = await supabase
        .from("projects")
        .insert({
          owner_id: user.id,
          name: trimmedName,
          repo_url: repoUrl.trim() || null,
        } as unknown as never)
        .select("id")
        .single();

      if (projectError) {
        setError(projectError.message);
        return;
      }

      const projectData = project as unknown as Pick<Project, "id">;

      // Mark onboarding as complete
      await supabase
        .from("profiles")
        .update({ onboarding_complete: true } as unknown as never)
        .eq("id", user.id);

      // Redirect to the new project
      router.push(`/project/${projectData.id}`);
    } catch {
      setError("An unexpected error occurred. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="animate-fade-in flex flex-col">
      <h1 className="text-2xl font-semibold tracking-tight text-text-primary">
        Create Your First Project
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-text-secondary">
        Projects are where your AI agents commit code, designs, and assets.
        You can always create more later.
      </p>

      {error && (
        <div
          className="mt-5 rounded-lg border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-400"
          role="alert"
        >
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-8 flex flex-col gap-4" noValidate>
        <Input
          label="Project name"
          type="text"
          placeholder="my-app"
          value={projectName}
          onChange={(e) => {
            setProjectName(e.target.value);
            if (error) setError(null);
          }}
          autoFocus
          required
        />

        <Input
          label="GitHub repository (optional)"
          type="url"
          placeholder="https://github.com/username/repo"
          value={repoUrl}
          onChange={(e) => setRepoUrl(e.target.value)}
          icon={<Github size={16} aria-hidden="true" />}
          hint="Link a repo to sync commits automatically."
        />

        {/* Navigation */}
        <div className="mt-4 flex items-center justify-between">
          <button
            type="button"
            onClick={onBack}
            className="text-sm font-medium text-text-secondary transition-colors hover:text-text-primary"
          >
            Back
          </button>
          <Button
            type="submit"
            variant="primary"
            size="lg"
            loading={loading}
          >
            <Plus size={16} aria-hidden="true" />
            Create project
          </Button>
        </div>
      </form>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
   Main Onboarding Page
   ═══════════════════════════════════════════════════════════════════════════ */

export default function OnboardingPage() {
  const [currentStep, setCurrentStep] = useState(1);
  const [mcpUrl, setMcpUrl] = useState<string>("");
  const [loadingProfile, setLoadingProfile] = useState(true);

  useEffect(() => {
    async function fetchProfile() {
      try {
        const supabase = createClient();
        const {
          data: { user },
        } = await supabase.auth.getUser();

        if (!user) {
          setMcpUrl("https://kanvas.app/api/mcp/your-api-key");
          setLoadingProfile(false);
          return;
        }

        const { data } = await supabase
          .from("profiles")
          .select("mcp_api_key_prefix")
          .eq("id", user.id)
          .single();

        const profile = data as unknown as Pick<Profile, "mcp_api_key_prefix"> | null;

        if (profile?.mcp_api_key_prefix) {
          setMcpUrl(
            `https://kanvas.app/api/mcp/${profile.mcp_api_key_prefix}${"*".repeat(20)}`
          );
        } else {
          setMcpUrl("https://kanvas.app/api/mcp/your-api-key");
        }
      } catch {
        setMcpUrl("https://kanvas.app/api/mcp/your-api-key");
      } finally {
        setLoadingProfile(false);
      }
    }

    fetchProfile();
  }, []);

  if (loadingProfile) {
    return (
      <div className="flex flex-1 items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-blue-500 border-t-transparent" />
          <p className="text-sm text-text-secondary">Loading your account...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col items-center px-4 py-12">
      {/* Progress */}
      <ProgressIndicator currentStep={currentStep} />

      {/* Step labels */}
      <div className="mt-3 flex items-center gap-8">
        {STEPS.map((step) => (
          <span
            key={step.id}
            className={clsx(
              "text-xs font-medium transition-colors duration-300",
              currentStep === step.id
                ? "text-text-primary"
                : currentStep > step.id
                  ? "text-blue-400"
                  : "text-text-tertiary"
            )}
          >
            {step.label}
          </span>
        ))}
      </div>

      {/* Step content */}
      <div className="mt-12 w-full max-w-xl">
        {currentStep === 1 && (
          <StepCopyUrl
            mcpUrl={mcpUrl}
            onContinue={() => setCurrentStep(2)}
          />
        )}
        {currentStep === 2 && (
          <StepConnectAI
            mcpUrl={mcpUrl}
            onContinue={() => setCurrentStep(3)}
            onBack={() => setCurrentStep(1)}
          />
        )}
        {currentStep === 3 && (
          <StepCreateProject onBack={() => setCurrentStep(2)} />
        )}
      </div>
    </div>
  );
}
