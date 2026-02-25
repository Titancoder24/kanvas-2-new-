import { NextRequest, NextResponse } from "next/server";

import { authenticateRequest } from "@/lib/mcp/auth";
import {
  handleMcpRequest,
  parseJsonRpcRequest,
  getServerInfo,
} from "@/lib/mcp/server";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Json } from "@/lib/supabase/types";

// ── Rate Limiting ───────────────────────────────────────────────────────
// In-memory sliding-window rate limiter. Will be replaced with Upstash later.

const RATE_LIMIT_WINDOW_MS = 60 * 1000; // 1 minute
const RATE_LIMIT_MAX_REQUESTS = 60; // 60 requests per window

interface RateLimitEntry {
  timestamps: number[];
}

const rateLimitMap = new Map<string, RateLimitEntry>();

function isRateLimited(apiKeyPrefix: string): boolean {
  const now = Date.now();
  const windowStart = now - RATE_LIMIT_WINDOW_MS;

  let entry = rateLimitMap.get(apiKeyPrefix);
  if (!entry) {
    entry = { timestamps: [] };
    rateLimitMap.set(apiKeyPrefix, entry);
  }

  // Remove timestamps outside the window
  entry.timestamps = entry.timestamps.filter((t) => t > windowStart);

  if (entry.timestamps.length >= RATE_LIMIT_MAX_REQUESTS) {
    return true;
  }

  entry.timestamps.push(now);
  return false;
}

// Periodically clean up stale entries (every 5 minutes)
if (typeof globalThis !== "undefined") {
  const CLEANUP_INTERVAL_MS = 5 * 60 * 1000;
  const cleanupKey = "__mcp_rate_limit_cleanup__";

  // Avoid multiple intervals in dev with HMR
  if (!(globalThis as Record<string, unknown>)[cleanupKey]) {
    (globalThis as Record<string, unknown>)[cleanupKey] = setInterval(() => {
      const cutoff = Date.now() - RATE_LIMIT_WINDOW_MS;
      for (const [key, entry] of rateLimitMap.entries()) {
        entry.timestamps = entry.timestamps.filter((t) => t > cutoff);
        if (entry.timestamps.length === 0) {
          rateLimitMap.delete(key);
        }
      }
    }, CLEANUP_INTERVAL_MS);
  }
}

// ── Helpers ─────────────────────────────────────────────────────────────

/**
 * Extract the API key from the catch-all path segments.
 * The URL shape is /api/mcp/<api-key> — the `[...path]` param
 * captures everything after /api/mcp/.
 */
function extractApiKey(params: { path: string[] }): string | null {
  // The API key is the first (and typically only) path segment
  const segments = params.path;
  if (!segments || segments.length === 0) {
    return null;
  }
  return segments[0] ?? null;
}

/**
 * Log a tool call to the audit_logs table.
 */
async function logToolCall(
  userId: string,
  toolName: string,
  resourceId: string | null,
  request: NextRequest,
  metadata: Record<string, Json> = {}
): Promise<void> {
  try {
    const supabase = createAdminClient();
    await supabase.from("audit_logs").insert({
      user_id: userId,
      action: `mcp.${toolName}`,
      resource_type: "mcp_tool_call",
      resource_id: resourceId,
      ip_address:
        request.headers.get("x-forwarded-for") ??
        request.headers.get("x-real-ip") ??
        null,
      user_agent: request.headers.get("user-agent") ?? null,
      metadata: metadata as Json,
    });
  } catch {
    // Audit logging is best-effort; never block the main request.
  }
}

// ── GET Handler ─────────────────────────────────────────────────────────

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
): Promise<NextResponse> {
  const resolvedParams = await params;
  const apiKey = extractApiKey(resolvedParams);

  if (!apiKey) {
    return NextResponse.json(
      { error: "Missing API key in URL path" },
      { status: 401 }
    );
  }

  const auth = await authenticateRequest(apiKey);
  if (!auth) {
    return NextResponse.json(
      { error: "Invalid API key" },
      { status: 401 }
    );
  }

  // Rate limit check
  const keyPrefix = apiKey.slice(0, 8);
  if (isRateLimited(keyPrefix)) {
    return NextResponse.json(
      { error: "Rate limit exceeded. Maximum 60 requests per minute." },
      { status: 429 }
    );
  }

  const info = getServerInfo();
  return NextResponse.json(info, { status: 200 });
}

// ── POST Handler ────────────────────────────────────────────────────────

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
): Promise<NextResponse> {
  const resolvedParams = await params;
  const apiKey = extractApiKey(resolvedParams);

  if (!apiKey) {
    return NextResponse.json(
      {
        jsonrpc: "2.0",
        id: null,
        error: {
          code: -32600,
          message: "Missing API key in URL path",
        },
      },
      { status: 401 }
    );
  }

  // ── Authentication ──────────────────────────────────────────────
  const auth = await authenticateRequest(apiKey);
  if (!auth) {
    return NextResponse.json(
      {
        jsonrpc: "2.0",
        id: null,
        error: {
          code: -32600,
          message: "Invalid API key",
        },
      },
      { status: 401 }
    );
  }

  // ── Rate limiting ───────────────────────────────────────────────
  const keyPrefix = apiKey.slice(0, 8);
  if (isRateLimited(keyPrefix)) {
    return NextResponse.json(
      {
        jsonrpc: "2.0",
        id: null,
        error: {
          code: -32600,
          message: "Rate limit exceeded. Maximum 60 requests per minute.",
        },
      },
      { status: 429 }
    );
  }

  // ── Parse request body ──────────────────────────────────────────
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      {
        jsonrpc: "2.0",
        id: null,
        error: {
          code: -32700,
          message: "Parse error: invalid JSON",
        },
      },
      { status: 400 }
    );
  }

  // ── Parse and validate JSON-RPC request ─────────────────────────
  const parsed = parseJsonRpcRequest(body);

  if ("error" in parsed) {
    return NextResponse.json(parsed.error, { status: 400 });
  }

  const rpcRequest = parsed.request;

  // ── Handle the MCP request ──────────────────────────────────────
  const response = await handleMcpRequest(rpcRequest, auth.userId);

  // ── Audit logging ───────────────────────────────────────────────
  const toolName =
    rpcRequest.method === "tools/call"
      ? ((rpcRequest.params as Record<string, unknown> | undefined)?.name as string) ??
        "unknown"
      : rpcRequest.method;

  const resourceId =
    rpcRequest.method === "tools/call"
      ? ((
          (rpcRequest.params as Record<string, unknown> | undefined)
            ?.arguments as Record<string, unknown> | undefined
        )?.project_id as string) ?? null
      : null;

  // Fire-and-forget audit log
  void logToolCall(auth.userId, toolName, resourceId, request, {
    method: rpcRequest.method,
    hasError: !!response.error,
    errorMessage: response.error?.message ?? null,
  });

  // ── Return the response ─────────────────────────────────────────
  const httpStatus = response.error ? getHttpStatusForError(response.error.code) : 200;

  return NextResponse.json(response, { status: httpStatus });
}

// ── HTTP status mapping for JSON-RPC error codes ────────────────────────

function getHttpStatusForError(code: number): number {
  switch (code) {
    case -32700: // Parse error
      return 400;
    case -32600: // Invalid request
      return 400;
    case -32601: // Method not found
      return 404;
    case -32602: // Invalid params
      return 422;
    case -32603: // Internal error
      return 500;
    default:
      return 500;
  }
}
