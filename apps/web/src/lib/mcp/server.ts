import { z } from "zod";

import {
  getContextSchema,
  createCommitSchema,
  getCommentsSchema,
  addCommentSchema,
} from "@/lib/mcp/validation";
import { getContext } from "@/lib/mcp/tools/get-context";
import { createCommit } from "@/lib/mcp/tools/create-commit";
import { getComments } from "@/lib/mcp/tools/get-comments";
import { addComment } from "@/lib/mcp/tools/add-comment";

// ── JSON-RPC 2.0 Types ─────────────────────────────────────────────────

export interface JsonRpcRequest {
  jsonrpc: "2.0";
  id: string | number | null;
  method: string;
  params?: Record<string, unknown>;
}

export interface JsonRpcResponse {
  jsonrpc: "2.0";
  id: string | number | null;
  result?: unknown;
  error?: {
    code: number;
    message: string;
    data?: unknown;
  };
}

// ── JSON-RPC Error Codes ────────────────────────────────────────────────

const PARSE_ERROR = -32700;
const INVALID_REQUEST = -32600;
const METHOD_NOT_FOUND = -32601;
const INVALID_PARAMS = -32602;
const INTERNAL_ERROR = -32603;

// ── MCP Server Info ─────────────────────────────────────────────────────

const SERVER_INFO = {
  name: "kanvas",
  version: "1.0.0",
};

const CAPABILITIES = {
  tools: {},
};

// ── Tool Definitions ────────────────────────────────────────────────────

interface ToolDefinition {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
}

/**
 * Convert a Zod schema to a JSON Schema object suitable for MCP tool listings.
 */
function zodToJsonSchema(schema: z.ZodObject<z.ZodRawShape>): Record<string, unknown> {
  const shape = schema.shape;
  const properties: Record<string, unknown> = {};
  const required: string[] = [];

  for (const [key, value] of Object.entries(shape)) {
    const zodField = value as z.ZodTypeAny;
    const fieldDef = zodFieldToJsonSchema(zodField);
    properties[key] = fieldDef;

    // A field is required if it is not optional and has no default
    if (!zodField.isOptional() && !(zodField instanceof z.ZodDefault)) {
      required.push(key);
    }
  }

  return {
    type: "object",
    properties,
    ...(required.length > 0 ? { required } : {}),
  };
}

function zodFieldToJsonSchema(field: z.ZodTypeAny): Record<string, unknown> {
  // Unwrap ZodOptional
  if (field instanceof z.ZodOptional) {
    return zodFieldToJsonSchema(field.unwrap());
  }

  // Unwrap ZodDefault
  if (field instanceof z.ZodDefault) {
    return zodFieldToJsonSchema(field._def.innerType as z.ZodTypeAny);
  }

  // Unwrap ZodEffects (refinements)
  if (field instanceof z.ZodEffects) {
    return zodFieldToJsonSchema(field._def.schema as z.ZodTypeAny);
  }

  if (field instanceof z.ZodString) {
    const result: Record<string, unknown> = { type: "string" };
    for (const check of field._def.checks) {
      if (check.kind === "uuid") {
        result.format = "uuid";
      }
      if (check.kind === "max") {
        result.maxLength = check.value;
      }
      if (check.kind === "min") {
        result.minLength = check.value;
      }
    }
    return result;
  }

  if (field instanceof z.ZodNumber) {
    return { type: "number" };
  }

  if (field instanceof z.ZodBoolean) {
    return { type: "boolean" };
  }

  if (field instanceof z.ZodArray) {
    return {
      type: "array",
      items: zodFieldToJsonSchema(field._def.type as z.ZodTypeAny),
    };
  }

  // Fallback
  return {};
}

const TOOLS: ToolDefinition[] = [
  {
    name: "kanvas_get_context",
    description:
      "Get the complete context of the current Kanvas project including all commits, branches, comments, and project metadata.",
    inputSchema: zodToJsonSchema(getContextSchema),
  },
  {
    name: "kanvas_create_commit",
    description: "Create a new visual commit on the Kanvas canvas.",
    inputSchema: zodToJsonSchema(createCommitSchema),
  },
  {
    name: "kanvas_get_comments",
    description: "Get all team comments on commits.",
    inputSchema: zodToJsonSchema(getCommentsSchema),
  },
  {
    name: "kanvas_add_comment",
    description: "Leave a comment on a commit node.",
    inputSchema: zodToJsonSchema(addCommentSchema),
  },
];

// ── Tool Routing ────────────────────────────────────────────────────────

type ToolHandler = (
  params: Record<string, unknown>,
  userId: string
) => Promise<Record<string, unknown>>;

const toolHandlers: Record<string, { schema: z.ZodSchema; handler: ToolHandler }> = {
  kanvas_get_context: {
    schema: getContextSchema,
    handler: async (params, userId) => {
      const validated = getContextSchema.parse(params);
      return getContext(validated, userId);
    },
  },
  kanvas_create_commit: {
    schema: createCommitSchema,
    handler: async (params, userId) => {
      const validated = createCommitSchema.parse(params);
      return createCommit(validated, userId);
    },
  },
  kanvas_get_comments: {
    schema: getCommentsSchema,
    handler: async (params, userId) => {
      const validated = getCommentsSchema.parse(params);
      return getComments(validated, userId);
    },
  },
  kanvas_add_comment: {
    schema: addCommentSchema,
    handler: async (params, userId) => {
      const validated = addCommentSchema.parse(params);
      return addComment(validated, userId);
    },
  },
};

// ── MCP Server Handler ──────────────────────────────────────────────────

/**
 * Handle a single JSON-RPC request and return a JSON-RPC response.
 */
export async function handleMcpRequest(
  request: JsonRpcRequest,
  userId: string
): Promise<JsonRpcResponse> {
  const { id, method, params } = request;

  switch (method) {
    // ── initialize ────────────────────────────────────────────────
    case "initialize": {
      return {
        jsonrpc: "2.0",
        id,
        result: {
          protocolVersion: "2024-11-05",
          serverInfo: SERVER_INFO,
          capabilities: CAPABILITIES,
        },
      };
    }

    // ── tools/list ────────────────────────────────────────────────
    case "tools/list": {
      return {
        jsonrpc: "2.0",
        id,
        result: {
          tools: TOOLS,
        },
      };
    }

    // ── tools/call ────────────────────────────────────────────────
    case "tools/call": {
      const toolName = (params as Record<string, unknown> | undefined)?.name as
        | string
        | undefined;
      const toolArgs = ((params as Record<string, unknown> | undefined)?.arguments ??
        {}) as Record<string, unknown>;

      if (!toolName) {
        return makeError(id, INVALID_PARAMS, "Missing tool name in params.name");
      }

      const toolEntry = toolHandlers[toolName];
      if (!toolEntry) {
        return makeError(
          id,
          METHOD_NOT_FOUND,
          `Unknown tool: ${toolName}. Available tools: ${TOOLS.map((t) => t.name).join(", ")}`
        );
      }

      try {
        const result = await toolEntry.handler(toolArgs, userId);
        return {
          jsonrpc: "2.0",
          id,
          result: {
            content: [
              {
                type: "text",
                text: JSON.stringify(result, null, 2),
              },
            ],
          },
        };
      } catch (err) {
        if (err instanceof z.ZodError) {
          return makeError(id, INVALID_PARAMS, formatZodError(err));
        }
        const message =
          err instanceof Error ? err.message : "Unknown error occurred";
        return makeError(id, INTERNAL_ERROR, message);
      }
    }

    // ── ping ──────────────────────────────────────────────────────
    case "ping": {
      return {
        jsonrpc: "2.0",
        id,
        result: {},
      };
    }

    // ── Unknown method ────────────────────────────────────────────
    default: {
      return makeError(id, METHOD_NOT_FOUND, `Unknown method: ${method}`);
    }
  }
}

/**
 * Parse raw JSON into a validated JsonRpcRequest.
 * Returns an error response if the input is not valid JSON-RPC 2.0.
 */
export function parseJsonRpcRequest(
  body: unknown
): { request: JsonRpcRequest } | { error: JsonRpcResponse } {
  if (!body || typeof body !== "object") {
    return {
      error: makeError(null, PARSE_ERROR, "Invalid JSON-RPC request body"),
    };
  }

  const obj = body as Record<string, unknown>;

  if (obj.jsonrpc !== "2.0") {
    return {
      error: makeError(null, INVALID_REQUEST, 'jsonrpc field must be "2.0"'),
    };
  }

  if (!("method" in obj) || typeof obj.method !== "string") {
    return {
      error: makeError(null, INVALID_REQUEST, "method field must be a string"),
    };
  }

  const id = (obj.id as string | number | null) ?? null;

  return {
    request: {
      jsonrpc: "2.0",
      id,
      method: obj.method,
      params: (obj.params as Record<string, unknown>) ?? undefined,
    },
  };
}

/**
 * Build the server capabilities response for GET requests.
 */
export function getServerInfo(): Record<string, unknown> {
  return {
    name: SERVER_INFO.name,
    version: SERVER_INFO.version,
    protocolVersion: "2024-11-05",
    capabilities: CAPABILITIES,
    tools: TOOLS,
  };
}

// ── Utilities ───────────────────────────────────────────────────────────

function makeError(
  id: string | number | null,
  code: number,
  message: string,
  data?: unknown
): JsonRpcResponse {
  return {
    jsonrpc: "2.0",
    id,
    error: {
      code,
      message,
      ...(data !== undefined ? { data } : {}),
    },
  };
}

function formatZodError(err: z.ZodError): string {
  return err.errors
    .map((e) => `${e.path.join(".")}: ${e.message}`)
    .join("; ");
}
