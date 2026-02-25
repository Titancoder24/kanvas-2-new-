# Kanvas

A real-time collaborative canvas platform where AI agents and humans visually commit, review, and iterate on web interfaces together. Think "GitHub for visual development" — every commit is a rendered HTML snapshot placed on an infinite canvas with branching, commenting, and live multi-user collaboration.

---

## Table of Contents

- [Architecture Overview](#architecture-overview)
- [Tech Stack](#tech-stack)
- [Monorepo Structure](#monorepo-structure)
- [Database Schema](#database-schema)
- [Authentication & Authorization](#authentication--authorization)
- [API Reference](#api-reference)
- [MCP Server](#mcp-server)
- [Real-Time Collaboration](#real-time-collaboration)
- [Canvas Engine](#canvas-engine)
- [Pages & Routes](#pages--routes)
- [Component Reference](#component-reference)
- [Styling System](#styling-system)
- [Environment Variables](#environment-variables)
- [Getting Started](#getting-started)
- [Scripts](#scripts)

---

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                        CLIENTS                                  │
│  Browser (Next.js SSR + React SPA)  │  AI Agents (MCP Protocol)│
└──────────────┬──────────────────────┴──────────┬────────────────┘
               │                                 │
               ▼                                 ▼
┌──────────────────────────┐   ┌─────────────────────────────────┐
│   Next.js App Router     │   │   MCP Server (JSON-RPC 2.0)    │
│   /app/api/*             │   │   /api/mcp/[...path]           │
│                          │   │   4 tools, API key auth,       │
│   - Auth callback        │   │   60 req/min rate limit        │
│   - Stripe checkout      │   └───────────────┬─────────────────┘
│   - Stripe portal        │                   │
│   - Stripe webhooks      │                   │
│   - Data export          │                   │
│   - Account delete       │                   │
│   - Org invite           │                   │
│   - Liveblocks auth      │                   │
└──────────┬───────────────┘                   │
           │                                   │
           ▼                                   ▼
┌──────────────────────────────────────────────────────────────────┐
│                     SUPABASE (PostgreSQL)                        │
│  Tables: profiles, organizations, projects, commits, comments,  │
│          audit_logs, feature_flags, deleted_accounts             │
│  Auth: Email/password + OAuth (Google)                          │
│  Storage: HTML preview blobs (previews/{project_id}/{id}.html)  │
│  Realtime: Postgres Changes (INSERT/UPDATE subscriptions)       │
└──────────────────────────────────────────────────────────────────┘
           │                                   │
           ▼                                   ▼
┌─────────────────────┐          ┌─────────────────────────────────┐
│   Liveblocks        │          │   Stripe                        │
│   - Cursors         │          │   - Checkout sessions            │
│   - Presence        │          │   - Customer portal              │
│   - Viewports       │          │   - Webhook events               │
│   - Typing indicators│         │   - 4 plans: Free/Pro/Team/Ent  │
└─────────────────────┘          └─────────────────────────────────┘
```

**Data flow:**

1. **Human users** interact via the browser — auth through Supabase, canvas rendered with React, real-time cursors via Liveblocks, payments via Stripe.
2. **AI agents** (Claude, GPT, Gemini, Cursor) connect via the MCP protocol using API keys, create commits with HTML previews, read project context, and leave comments.
3. **Supabase Realtime** pushes new commits and comments to all connected browsers instantly.
4. **Liveblocks** synchronizes cursor positions, viewport state, and typing indicators at 60fps across all collaborators.

---

## Tech Stack

| Layer | Technology | Version |
|-------|-----------|---------|
| Framework | Next.js (App Router) | 14.2.29 |
| Language | TypeScript (strict mode) | 5.5+ |
| UI | React | 18.3 |
| Styling | Tailwind CSS | 3.4 |
| Animation | Framer Motion | 11.0 |
| Icons | Lucide React | 0.400 |
| Font | Geist (Sans + Mono) | 1.3 |
| Database | Supabase (PostgreSQL) | — |
| Auth | Supabase Auth (email + OAuth) | — |
| Storage | Supabase Storage | — |
| Realtime DB | Supabase Realtime (Postgres Changes) | — |
| Realtime Collab | Liveblocks | 2.0 |
| Payments | Stripe | 16.0 |
| Rate Limiting | Upstash Redis / in-memory fallback | — |
| Email | Resend | 4.0 |
| Validation | Zod | 3.23 |
| Logging | Pino | 9.0 |
| Package Manager | pnpm | 9.15.4 |
| Node.js | Required >=18.17.0 | — |

---

## Monorepo Structure

```
kanvas/
├── apps/
│   └── web/                          # Main Next.js application
│       ├── public/                   # Static assets
│       ├── src/
│       │   ├── app/                  # Next.js App Router
│       │   │   ├── (app)/            # Protected route group
│       │   │   │   ├── dashboard/    # Project grid
│       │   │   │   ├── onboarding/   # 3-step setup wizard
│       │   │   │   ├── project/[id]/ # Canvas view
│       │   │   │   └── settings/     # User settings (5 tabs)
│       │   │   ├── (auth)/           # Public auth pages
│       │   │   │   ├── login/
│       │   │   │   ├── signup/
│       │   │   │   └── forgot-password/
│       │   │   ├── api/              # API routes
│       │   │   │   ├── auth/callback/
│       │   │   │   ├── mcp/[...path]/
│       │   │   │   ├── liveblocks-auth/
│       │   │   │   ├── stripe/
│       │   │   │   ├── webhooks/stripe/
│       │   │   │   ├── data-export/
│       │   │   │   ├── account/delete/
│       │   │   │   └── organizations/invite/
│       │   │   ├── page.tsx          # Landing page
│       │   │   ├── layout.tsx        # Root layout
│       │   │   └── globals.css       # Global styles
│       │   ├── components/
│       │   │   ├── canvas/           # 14 canvas components
│       │   │   ├── dashboard/        # 4 dashboard components
│       │   │   ├── landing/          # 9 landing page sections
│       │   │   ├── layout/           # App header
│       │   │   ├── settings/         # 5 settings tab panels
│       │   │   └── ui/               # 4 shared UI primitives
│       │   ├── hooks/                # 3 custom React hooks
│       │   └── lib/
│       │       ├── supabase/         # DB clients + types
│       │       ├── liveblocks/       # Realtime config
│       │       ├── mcp/              # MCP server implementation
│       │       ├── stripe/           # Stripe config + plans
│       │       └── logger.ts         # Pino logger
│       ├── next.config.js
│       ├── tailwind.config.ts
│       ├── tsconfig.json
│       └── package.json
├── package.json                      # Root workspace
├── pnpm-workspace.yaml
└── .env.local.example
```

---

## Database Schema

### Entity-Relationship Diagram

```
profiles ◄──────────── organizations
  │  (owner_id)              │
  │                          │
  ├──► projects         organization_members
  │      │                   │
  │      ├──► commits   organization_invitations
  │      │      │
  │      │      └──► comments
  │      │
  │      └──► project_members
  │
  ├──► audit_logs
  └──► deleted_accounts (on account deletion)

feature_flags (standalone)
```

### Tables

#### `profiles`
Extends Supabase `auth.users`. Created automatically on signup.

| Column | Type | Description |
|--------|------|-------------|
| id | uuid (PK, FK → auth.users) | User ID |
| display_name | text | User's display name |
| avatar_url | text \| null | Avatar image URL |
| mcp_api_key_hash | text \| null | SHA-256 hash of MCP API key |
| mcp_api_key_prefix | text \| null | First 8 chars of key (e.g., `kv_abc12...`) for UI display |
| onboarding_complete | boolean | Whether user completed the 3-step onboarding |
| plan | text | `free` \| `pro` \| `team` \| `enterprise` |
| stripe_customer_id | text \| null | Stripe customer ID for billing |
| data_region | text | Data residency region |
| deleted_at | timestamptz \| null | Soft-delete timestamp |
| created_at / updated_at | timestamptz | Timestamps |

#### `organizations`
Multi-tenant workspaces that own projects and have members.

| Column | Type | Description |
|--------|------|-------------|
| id | uuid (PK) | Organization ID |
| slug | text (unique) | URL-safe identifier |
| name | text | Display name |
| owner_id | uuid (FK → profiles) | Creator/owner |
| plan | text | `free` \| `pro` \| `team` \| `enterprise` |
| stripe_customer_id | text \| null | Stripe customer for org billing |
| stripe_subscription_id | text \| null | Active subscription ID |
| sso_domain | text \| null | SSO email domain |
| max_members | integer | Member limit based on plan |
| created_at / updated_at | timestamptz | Timestamps |

#### `organization_members`
Junction table linking users to organizations with roles.

| Column | Type | Description |
|--------|------|-------------|
| id | uuid (PK) | Membership ID |
| organization_id | uuid (FK → organizations, CASCADE) | Organization |
| user_id | uuid (FK → profiles) | Member |
| role | text | `owner` \| `admin` \| `editor` \| `viewer` |
| invited_by | uuid \| null | Who sent the invite |
| joined_at | timestamptz | When the user joined |

#### `organization_invitations`
Pending email invitations with 7-day expiry.

| Column | Type | Description |
|--------|------|-------------|
| id | uuid (PK) | Invitation ID |
| organization_id | uuid (FK → organizations) | Target org |
| email | text | Invitee email |
| role | text | Assigned role on acceptance |
| token | uuid | Unique invitation token |
| invited_by | uuid (FK → profiles) | Inviter |
| expires_at | timestamptz | 7 days from creation |
| accepted_at | timestamptz \| null | When accepted |
| created_at | timestamptz | Creation time |

#### `projects`
Canvas projects that contain commits.

| Column | Type | Description |
|--------|------|-------------|
| id | uuid (PK) | Project ID |
| owner_id | uuid (FK → profiles) | Project owner |
| organization_id | uuid \| null (FK → organizations, CASCADE) | Parent org |
| name | text | Project name |
| description | text \| null | Project description |
| repo_url | text \| null | Linked GitHub repository URL |
| is_public | boolean | Public visibility flag |
| commit_count | integer | Cached count of commits |
| storage_bytes_used | bigint | Total HTML preview storage used |
| deleted_at | timestamptz \| null | Soft-delete |
| created_at / updated_at | timestamptz | Timestamps |

#### `project_members`
Per-project access control.

| Column | Type | Description |
|--------|------|-------------|
| id | uuid (PK) | Membership ID |
| project_id | uuid (FK → projects, CASCADE) | Project |
| user_id | uuid (FK → profiles, CASCADE) | Member |
| role | text | `admin` \| `editor` \| `viewer` |
| invited_by | uuid \| null | Who granted access |
| joined_at | timestamptz | When access was granted |

#### `commits`
Visual commit nodes placed on the canvas. Each commit contains an HTML snapshot.

| Column | Type | Description |
|--------|------|-------------|
| id | uuid (PK) | Commit ID |
| project_id | uuid (FK → projects, CASCADE) | Parent project |
| parent_id | uuid \| null (FK → commits, self-ref) | Parent commit for graph edges |
| created_by | uuid (FK → profiles) | Author |
| agent | text | Agent identifier: `claude`, `gpt`, `gemini`, `cursor`, `human` |
| agent_model | text \| null | Specific model (e.g., `claude-sonnet-4-20250514`) |
| branch | text (default: `main`) | Branch name |
| message | text | Commit message (max 72 chars) |
| description | text \| null | Long-form description |
| html_preview_path | text \| null | Supabase Storage path: `previews/{project}/{id}.html` |
| html_preview_size_bytes | integer \| null | Preview file size (max 100KB) |
| files_changed | text[] | List of modified file paths |
| lines_added | integer | Lines added |
| lines_removed | integer | Lines removed |
| is_merge | boolean | Whether this is a merge commit |
| merge_from_branch | text \| null | Source branch of merge |
| canvas_x | float | X position on the canvas |
| canvas_y | float | Y position on the canvas |
| metadata | jsonb \| null | Extensible metadata |
| created_at | timestamptz | Immutable creation time |

#### `comments`
Threaded comments on commits. Supports both human and AI-generated comments.

| Column | Type | Description |
|--------|------|-------------|
| id | uuid (PK) | Comment ID |
| commit_id | uuid (FK → commits, CASCADE) | Parent commit |
| user_id | uuid \| null (FK → profiles, SET NULL) | Author (null = system) |
| body | text | Comment text (max 4000 chars) |
| is_ai_generated | boolean | True for comments created via MCP |
| edited_at | timestamptz \| null | Last edit time |
| deleted_at | timestamptz \| null | Soft-delete |
| created_at | timestamptz | Creation time |

#### `audit_logs`
Complete audit trail for compliance and debugging.

| Column | Type | Description |
|--------|------|-------------|
| id | uuid (PK) | Log entry ID |
| user_id | uuid \| null | Acting user |
| organization_id | uuid \| null | Related org |
| action | text | Action identifier (e.g., `mcp.kanvas_create_commit`, `account.deleted`) |
| resource_type | text | Type of resource affected |
| resource_id | text \| null | ID of affected resource |
| ip_address | text \| null | Request IP |
| user_agent | text \| null | Request user agent |
| metadata | jsonb \| null | Additional context |
| created_at | timestamptz | Event time |

#### `feature_flags`
Feature gating per user, per org, or globally.

| Column | Type | Description |
|--------|------|-------------|
| id | uuid (PK) | Flag ID |
| name | text (unique) | Flag name |
| enabled_for_all | boolean | Global enable |
| enabled_user_ids | uuid[] | Specific users |
| enabled_org_ids | uuid[] | Specific orgs |
| created_at / updated_at | timestamptz | Timestamps |

#### `deleted_accounts`
GDPR-compliant record of deleted accounts.

| Column | Type | Description |
|--------|------|-------------|
| id | uuid (PK) | Record ID |
| email_hash | text | SHA-256 hash of the email (irreversible) |
| deleted_at | timestamptz | When account was deleted |
| data_deleted_at | timestamptz \| null | When all data was purged |

---

## Authentication & Authorization

### Auth Flow

```
Browser                    Supabase Auth              App
  │                            │                       │
  ├─ Email/Password ──────────►│                       │
  │  OR Google OAuth ─────────►│                       │
  │                            │── session cookie ────►│
  │                            │                       │
  │◄── redirect to /dashboard ─┤                       │
  │                            │                       │
  ├─ Every request ───────────►│ middleware refreshes   │
  │                            │ session cookie         │
```

### Supabase Clients

Three client configurations for different contexts:

| Client | File | Use Case |
|--------|------|----------|
| Browser | `lib/supabase/client.ts` | Client components — uses `NEXT_PUBLIC_*` keys |
| Server | `lib/supabase/server.ts` | Server components & API routes — reads/writes cookies |
| Admin | `lib/supabase/admin.ts` | Privileged operations — uses `SERVICE_ROLE_KEY`, bypasses RLS |

### Middleware (`src/middleware.ts`)

Runs on every request. Classifies routes into three categories:

| Category | Routes | Behavior |
|----------|--------|----------|
| Public | `/`, `/docs`, `/api/auth/*`, `/api/webhooks/*`, static assets | No auth required |
| Auth pages | `/login`, `/signup`, `/forgot-password` | Redirect to `/dashboard` if already logged in |
| Protected | Everything else (`/dashboard`, `/project/*`, `/settings`, `/onboarding`) | Redirect to `/login?redirect_to={path}` if not authenticated |

### Project Access Control

Access is checked server-side on every project page load and MCP tool call:

| Access Level | Who Gets It |
|-------------|-------------|
| **Read** | Project owner, project members (any role), org members (any role), anyone if `is_public=true` |
| **Write** | Project owner, project members with `admin`/`editor` role, org members with `owner`/`admin`/`editor` role |
| **Comment** | Same as Read access |

### MCP API Key Authentication

API keys use the `kv_` prefix format (e.g., `kv_a1b2c3d4e5f6...`). Keys are SHA-256 hashed before storage — the plaintext key is shown exactly once during generation and never stored.

```
Client                        Server
  │                              │
  ├─ POST /api/mcp/kv_abc... ──►│
  │                              ├─ SHA-256(key)
  │                              ├─ SELECT FROM profiles
  │                              │  WHERE mcp_api_key_hash = hash
  │                              ├─ Verify profile not deleted
  │                              │
  │◄── JSON-RPC 2.0 response ───┤
```

---

## API Reference

### `GET /api/auth/callback`
Exchanges OAuth authorization code for a Supabase session. Sets session cookies and redirects to `next` query param or `/dashboard`.

### `POST /api/liveblocks-auth`
Authenticates the current Supabase user for Liveblocks real-time collaboration. Validates project access before issuing a Liveblocks session token. Room ID format: `kanvas:{projectId}`.

### `POST /api/stripe/checkout`
Creates a Stripe Checkout session for upgrading to Pro or Team plans.

**Body:** `{ "plan": "pro" | "team" }`
**Response:** `{ "url": "https://checkout.stripe.com/..." }`

Creates a Stripe customer if the user doesn't have one. Stores `stripe_customer_id` on the profile.

### `POST /api/stripe/portal`
Creates a Stripe Billing Portal session for managing existing subscriptions.

**Response:** `{ "url": "https://billing.stripe.com/..." }`

### `POST /api/webhooks/stripe`
Handles Stripe webhook events. Verifies signature with `STRIPE_WEBHOOK_SECRET`.

| Event | Action |
|-------|--------|
| `checkout.session.completed` | Updates user plan, optional org plan, creates audit log |
| `customer.subscription.updated` | Resolves plan from price ID, updates profile and org |
| `customer.subscription.deleted` | Reverts to free plan, creates audit log |

### `GET /api/data-export`
GDPR Article 20 data portability. Returns a JSON file containing all user data (profile, projects, commits, comments). Logs `data.exported` to audit trail.

### `POST /api/account/delete`
Soft-deletes the user account:
1. Sets `deleted_at` on profile
2. Creates `deleted_accounts` record with SHA-256 email hash
3. Removes user from all organizations and projects
4. Soft-deletes all owned projects
5. Logs `account.deleted` to audit trail
6. Signs user out

### `POST /api/organizations/invite`
Invites a user to an organization by email.

**Body:** `{ "organizationId": "uuid", "email": "user@example.com", "role": "admin" | "editor" | "viewer" }`

Validates caller is owner or admin. Creates invitation with UUID token and 7-day expiry. Sends email via Resend (if configured). Returns 409 on duplicate pending invitation.

---

## MCP Server

The MCP (Model Context Protocol) server enables AI agents to interact with Kanvas projects programmatically. It implements JSON-RPC 2.0 over HTTP.

### Connection

```
Endpoint:  POST https://kanvas.app/api/mcp/{api_key}
Protocol:  JSON-RPC 2.0
Auth:      API key in URL path
Rate limit: 60 requests/minute per key (sliding window)
```

### Server Info

```json
{
  "name": "kanvas",
  "version": "1.0.0",
  "protocolVersion": "2024-11-05",
  "capabilities": { "tools": {} }
}
```

### JSON-RPC Methods

| Method | Description |
|--------|-------------|
| `initialize` | Returns server info and capabilities |
| `tools/list` | Lists all available tools with schemas |
| `tools/call` | Executes a tool: `{ "name": "tool_name", "arguments": {...} }` |
| `ping` | Health check |

### Tools

#### `kanvas_get_context`
Fetches complete project context including metadata, all commits (without HTML preview content), branches, comments with author info, and project members.

**Parameters:**
| Name | Type | Required | Description |
|------|------|----------|-------------|
| project_id | string (uuid) | Yes | Project to fetch |

**Access:** Read access required.

#### `kanvas_create_commit`
Creates a new visual commit node on the canvas.

**Parameters:**
| Name | Type | Required | Description |
|------|------|----------|-------------|
| project_id | string (uuid) | Yes | Target project |
| message | string (1-72 chars) | Yes | Commit message |
| description | string | No | Long-form description |
| branch | string | No | Branch name (default: `main`) |
| parent_id | string (uuid) | No | Parent commit (default: latest on branch) |
| html_preview | string | Yes | Full HTML document (`<!DOCTYPE html>...`), max 100KB, no external scripts |
| files_changed | string[] | No | List of modified files |
| lines_added | integer | No | Lines added |
| lines_removed | integer | No | Lines removed |

**Access:** Write access required.

**Auto-layout:** Canvas position is computed automatically — 280px horizontal spacing between commits on the same branch, 160px vertical spacing between branches.

**Storage:** HTML preview is uploaded to Supabase Storage at `previews/{project_id}/{commit_id}.html`.

#### `kanvas_get_comments`
Fetches all comments on a project or a specific commit, with author display names and avatars.

**Parameters:**
| Name | Type | Required | Description |
|------|------|----------|-------------|
| project_id | string (uuid) | Yes | Project to fetch from |
| commit_id | string (uuid) | No | Filter to a specific commit |

**Access:** Read access required.

#### `kanvas_add_comment`
Adds a comment to a commit. Comments created via MCP are automatically marked as `is_ai_generated=true`.

**Parameters:**
| Name | Type | Required | Description |
|------|------|----------|-------------|
| project_id | string (uuid) | Yes | Project containing the commit |
| commit_id | string (uuid) | Yes | Commit to comment on |
| body | string (1-4000 chars) | Yes | Comment text |

**Access:** Read access required (same as comment access).

### MCP Client Configuration

**Claude Desktop** (`claude_desktop_config.json`):
```json
{
  "mcpServers": {
    "kanvas": {
      "command": "npx",
      "args": ["-y", "mcp-remote", "https://kanvas.app/api/mcp/YOUR_API_KEY"]
    }
  }
}
```

**Claude Code** (CLI):
```bash
claude mcp add kanvas -- npx -y mcp-remote https://kanvas.app/api/mcp/YOUR_API_KEY
```

**Cursor** (Settings → MCP → Add Server):
```json
{
  "mcpServers": {
    "kanvas": {
      "url": "https://kanvas.app/api/mcp/YOUR_API_KEY"
    }
  }
}
```

---

## Real-Time Collaboration

Two real-time systems work together:

### Liveblocks (Presence & Cursors)

Handles ephemeral, high-frequency state that doesn't need persistence.

**Room ID format:** `kanvas:{projectId}`

**Presence shape:**
```typescript
type Presence = {
  cursor: { x: number; y: number } | null;  // Canvas-space coordinates
  viewport: { x: number; y: number; zoom: number };
  selectedNodeId: string | null;
  typingInCommit: string | null;             // Typing indicator
  displayName: string;
  color: string;                             // Deterministic from userId
  isAway: boolean;
};
```

**Broadcast events:**
```typescript
type RoomEvent =
  | { type: "NODE_SELECTED"; nodeId: string }
  | { type: "CAMERA_MOVE"; viewport: { x; y; zoom } };
```

**Features powered by Liveblocks:**
- Live cursor rendering with name labels (lerp-smoothed at factor 0.15)
- Presence avatar stack with follow mode
- Typing indicators in comment sections
- Viewport following (lerp factor 0.12)

**Throttle:** 16ms (~60fps) for cursor position updates.

### Supabase Realtime (Data Sync)

Handles persistent data changes that all clients need to reflect.

| Subscription | Event | Filter | Purpose |
|-------------|-------|--------|---------|
| `commits` | INSERT | `project_id=eq.{id}` | New commits appear on canvas in real-time |
| `comments` | INSERT, UPDATE | `commit_id=eq.{id}` | Comments update in the detail sidebar |

Both subscriptions include deduplication logic to prevent duplicate entries from race conditions.

---

## Canvas Engine

The canvas is a custom-built infinite pan/zoom surface rendered with HTML/CSS transforms (not `<canvas>` or WebGL).

### Rendering Architecture

```
┌─────────────────────────────────────────────────┐
│  Canvas Top Bar (fixed position)                │
│  [Project Name] [Branch ▾] [Agents] [Share] ... │
├─────────────────────────────────────────────────┤
│                                                 │
│  ┌─ SVG Layer (connections) ─────────────────┐  │
│  │  Bézier curves connecting parent→child    │  │
│  │  commits. Colored by agent.               │  │
│  └───────────────────────────────────────────┘  │
│                                                 │
│  ┌─ HTML Layer (nodes) ─────────────────────┐   │
│  │  Commit nodes (264×220px cards)           │   │
│  │  - Scaled iframe preview (825×453→card)   │   │
│  │  - Agent avatar + color                   │   │
│  │  - Message, branch badge, stats           │   │
│  │  - Spring entrance animation              │   │
│  └───────────────────────────────────────────┘  │
│                                                 │
│  ┌─ Overlay Layer ───────────────────────────┐  │
│  │  Live cursors, minimap, command palette    │  │
│  └───────────────────────────────────────────┘  │
│                                                 │
│  ┌─ Timeline Bar (fixed bottom) ─────────────┐  │
│  │  [1h] [8h] [24h] [7d] [All]  ●●●●●●●●●   │  │
│  └───────────────────────────────────────────┘  │
│                                                 │
│  ┌─ Detail Sidebar (right, conditional) ─────┐  │
│  │  Full preview, agent info, commit details, │  │
│  │  stats grid, file list, comments           │  │
│  └───────────────────────────────────────────┘  │
└─────────────────────────────────────────────────┘
```

### Viewport & Interaction

| Action | Input | Behavior |
|--------|-------|----------|
| Pan | Mouse drag / Space+drag / Touch drag | Translates viewport |
| Zoom | Scroll wheel / Pinch | Cursor-centered zoom (0.1x–3.0x) |
| Select node | Click on node | Opens detail sidebar, broadcasts to Liveblocks |
| Command palette | Cmd+K / Ctrl+K | Search commits, branches, files |
| Zoom to fit | Button / shortcut | Centers and scales to fit all nodes |

### State Management (`useCanvas` hook)

```typescript
interface CanvasState {
  nodes: CanvasNode[];
  connections: Connection[];
  viewport: { x: number; y: number; zoom: number };
  selectedNodeId: string | null;
  hoveredNodeId: string | null;
}
```

Managed via `useReducer` with actions: `SET_VIEWPORT`, `PAN`, `ZOOM`, `SELECT_NODE`, `HOVER_NODE`, `SET_NODES`, `ADD_NODE`, `SET_CONNECTIONS`, `ZOOM_TO_FIT`.

### Performance Optimizations

- **Viewport culling:** Only nodes within the visible viewport (+ 300px margin) are rendered.
- **Coordinate helpers:** `screenToCanvas()` and `canvasToScreen()` convert between screen pixels and world-space coordinates.
- **Minimap:** 120×80px overview with click-to-navigate, rendered independently.

### Auto-Layout Algorithm (`auto-layout.ts`)

Pure function that computes canvas positions for all commits:

1. **Topological sort** by parent relationships
2. **Identify main branch** (branch with the most commits)
3. **Slot assignment:** Main branch flows left→right with 320px horizontal spacing
4. **Feature branches** offset 200px above/below main lane (alternating)
5. **Merge commits** snap back to the main lane

### Agent Colors

| Agent | Color | Hex |
|-------|-------|-----|
| Claude | Orange | `#ff6b35` |
| GPT | Green | `#10b981` |
| Gemini | Purple | `#a855f7` |
| Cursor | Blue | `#3b82f6` |
| Human | Slate | `#64748b` |

---

## Pages & Routes

### Public Routes

| Route | Component | Description |
|-------|-----------|-------------|
| `/` | `app/page.tsx` | Landing page — Navbar, Hero, SocialProof, Features, HowItWorks, Pricing, Footer |
| `/login` | `app/(auth)/login/page.tsx` | Email/password login + Google OAuth |
| `/signup` | `app/(auth)/signup/page.tsx` | Registration with email confirmation |
| `/forgot-password` | `app/(auth)/forgot-password/page.tsx` | Password reset flow |

### Protected Routes

| Route | Component | Description |
|-------|-----------|-------------|
| `/dashboard` | `app/(app)/dashboard/page.tsx` | Project grid with metadata (branches, members). Server-fetched. |
| `/project/[id]` | `app/(app)/project/[id]/page.tsx` | Full-viewport canvas. Loads all commits + comments server-side. |
| `/onboarding` | `app/(app)/onboarding/page.tsx` | 3-step wizard: Copy MCP URL → Configure AI tool → Create first project |
| `/settings` | `app/(app)/settings/page.tsx` | 5-tab settings: Profile, Organizations, Billing, Security, Data & Privacy |

---

## Component Reference

### Canvas Components (`components/canvas/`)

| Component | File | Description |
|-----------|------|-------------|
| `Canvas` | `canvas.tsx` | Main canvas — viewport management, pan/zoom, node rendering, connection drawing, resize handling |
| `CanvasNode` | `canvas-node.tsx` | 264×220px commit card with iframe preview, agent avatar, metadata. Spring animation on mount. |
| `CanvasTopBar` | `canvas-top-bar.tsx` | Header — editable project name, branch selector, agent filter pills, share button, presence avatars |
| `CommandPalette` | `command-palette.tsx` | Cmd+K modal — search by commit message, branch, agent, file. Keyboard navigation. |
| `CommentSection` | `comment-section.tsx` | Comment list + input for a commit. Liveblocks typing indicators. |
| `DetailSidebar` | `detail-sidebar.tsx` | Right panel — full preview, agent info, commit details, stats, file list, comments |
| `FollowMode` | `follow-mode.tsx` | Smooth viewport following of another user (lerp 0.12). Exit on click or disconnect. |
| `LiveCursors` | `live-cursors.tsx` | Renders all remote cursors with SVG arrows, name labels, and smooth interpolation |
| `Minimap` | `minimap.tsx` | 120×80px corner overview — node dots colored by agent, viewport rectangle, click to navigate |
| `PresenceAvatars` | `presence-avatars.tsx` | Avatar stack (max 3 + overflow pill). Hover shows all users with follow buttons. |
| `TimelineBar` | `timeline-bar.tsx` | Bottom bar — time range filter (1h/8h/24h/7d/All), commit dots, tooltip on hover |
| `AutoLayout` | `auto-layout.ts` | Pure layout function — topological sort, branch assignment, position calculation |

### Dashboard Components (`components/dashboard/`)

| Component | File | Description |
|-----------|------|-------------|
| `ProjectGrid` | `project-grid.tsx` | Grid of project cards with member avatars, branch count, commit count |
| `ProjectCardMenu` | `project-card-menu.tsx` | Dropdown menu on each card — delete, archive, settings |
| `NewProjectModal` | `new-project-modal.tsx` | Create project dialog — name, description, repo URL, public toggle |
| `OrgSelector` | `org-selector.tsx` | Dropdown to switch between personal and org contexts |

### Landing Page Components (`components/landing/`)

| Component | File | Description |
|-----------|------|-------------|
| `Navbar` | `navbar.tsx` | Top bar with logo, nav links, auth buttons |
| `Hero` | `hero.tsx` | Headline, subheadline, CTA buttons, gradient background |
| `SocialProof` | `social-proof.tsx` | Trust indicators and usage stats |
| `Features` | `features.tsx` | Feature cards with icons and descriptions |
| `CanvasPreview` | `canvas-preview.tsx` | Interactive demo canvas with animated nodes |
| `HowItWorks` | `how-it-works.tsx` | 3-step explanation with illustrations |
| `Pricing` | `pricing.tsx` | 4-tier comparison table matching Stripe plans |
| `Footer` | `footer.tsx` | Links, legal, social |
| `ScrollReveal` | `scroll-reveal.tsx` | IntersectionObserver wrapper for scroll animations |

### Settings Components (`components/settings/`)

| Component | File | Description |
|-----------|------|-------------|
| `SettingsShell` | `settings-shell.tsx` | Tab container — Profile, Organizations, Billing, Security, Data & Privacy |
| `ProfileSettings` | `profile-settings.tsx` | Display name, username, avatar upload, MCP API key management |
| `OrgSettings` | `org-settings.tsx` | Create org, member list with role badges, invite form, expandable detail panels |
| `BillingSettings` | `billing-settings.tsx` | Current plan banner, 4-column plan comparison, Stripe Checkout/Portal integration |
| `SecuritySettings` | `security-settings.tsx` | Change password, active sessions, 2FA placeholder, audit log table |
| `DataPrivacySettings` | `data-privacy-settings.tsx` | Data export, retention policy, cookie preferences, account deletion (requires typing "DELETE") |

### UI Primitives (`components/ui/`)

| Component | File | Props |
|-----------|------|-------|
| `Button` | `button.tsx` | `variant` (primary/secondary/ghost/danger), `size` (sm/md/lg), `loading`, `fullWidth`, `icon` |
| `Input` | `input.tsx` | `label`, `error`, `hint`, `icon`, standard input props |
| `Tabs` | `tabs.tsx` | `tabs` array with `{ id, label, content }`, `defaultTab` |
| `CodeBlock` | `code-block.tsx` | `code`, `language`, copy-to-clipboard button |

---

## Styling System

### Tailwind Configuration

Custom design tokens defined in `tailwind.config.ts`:

**Color Palette (dark-first):**

```
Background scale:  bg-base (#030712) → bg-surface → bg-card → bg-elevated → bg-hover → bg-active
Text scale:        text-primary → text-secondary → text-tertiary → text-inverse
Border:            border-primary → border-secondary → border-active
Semantic:          semantic-green (#22c55e), semantic-red (#ef4444), semantic-amber (#f59e0b)
Accent:            blue-500 with hover/muted variants
```

**Custom Spacing:**
```
sidebar-width:   16rem
header-height:   3.5rem
toolbar-height:  3rem
canvas-padding:  1.5rem
```

**Animations:**
```
fadeIn/fadeOut:  200ms
slideUp/Down:   300ms
scaleIn:        200ms
pulseSoft:      2s infinite
shimmer:        2s linear infinite
```

**Shadow Presets:**
```
card, card-hover, elevated, modal
Agent glow effects: glow-claude, glow-gpt, glow-gemini, glow-blue
```

**Global CSS (`globals.css`):**
- Dark mode default (`color-scheme: dark`)
- Custom scrollbar styling (thin, dark)
- `.glass` utility class for frosted glass effect
- Geist font family (sans + mono)

---

## Environment Variables

Create `.env.local` from the example:

```bash
cp .env.local.example .env.local
```

| Variable | Required | Description |
|----------|----------|-------------|
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Yes | Supabase anonymous key (client-safe) |
| `SUPABASE_SERVICE_ROLE_KEY` | Yes | Supabase service role key (server-only, bypasses RLS) |
| `NEXT_PUBLIC_LIVEBLOCKS_PUBLIC_KEY` | Yes | Liveblocks public key for client |
| `LIVEBLOCKS_SECRET_KEY` | Yes | Liveblocks secret key for auth endpoint |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | Yes | Stripe publishable key (client-safe) |
| `STRIPE_SECRET_KEY` | Yes | Stripe secret key (server-only) |
| `STRIPE_WEBHOOK_SECRET` | Yes | Stripe webhook signing secret |
| `UPSTASH_REDIS_REST_URL` | No | Upstash Redis URL for distributed rate limiting |
| `UPSTASH_REDIS_REST_TOKEN` | No | Upstash Redis token |
| `RESEND_API_KEY` | No | Resend API key for transactional emails |
| `NEXT_PUBLIC_APP_URL` | Yes | Application base URL (e.g., `https://kanvas.app`) |
| `SENTRY_DSN` | No | Sentry DSN for error tracking |

---

## Getting Started

### Prerequisites

- Node.js >= 18.17.0
- pnpm 9.15.4+
- Supabase project (with tables created per schema above)
- Liveblocks account
- Stripe account (with products/prices matching `PLAN_PRICE_IDS` in `lib/stripe/config.ts`)

### Installation

```bash
# Clone
git clone https://github.com/your-org/kanvas.git
cd kanvas

# Install dependencies
pnpm install

# Configure environment
cp apps/web/.env.local.example apps/web/.env.local
# Edit .env.local with your keys

# Start development server
pnpm dev
```

The app runs at `http://localhost:3000`.

### Stripe Plan Setup

Create four products in Stripe matching the price IDs in `lib/stripe/config.ts`:

| Plan | Features |
|------|----------|
| **Free** | 3 projects, 50 commits/project, 1 member, community support |
| **Pro** ($19/mo) | 25 projects, 500 commits/project, 5 members, priority support, custom domains |
| **Team** ($49/mo) | Unlimited projects, unlimited commits, 25 members, SSO, audit logs, API access |
| **Enterprise** (Custom) | Everything in Team + dedicated support, SLA, custom integrations |

---

## Scripts

Run from the repository root:

| Command | Description |
|---------|-------------|
| `pnpm dev` | Start Next.js dev server with hot reload |
| `pnpm build` | Production build |
| `pnpm start` | Start production server |
| `pnpm lint` | Run ESLint |
| `pnpm type-check` | Run `tsc --noEmit` for type checking |
| `pnpm clean` | Remove `node_modules`, `.next`, `.turbo`, `out`, `dist` from all packages |
| `pnpm format` | Format all files with Prettier |

---

## Security

- **API keys** are SHA-256 hashed before storage. Plaintext is shown once and never persisted.
- **HTML previews** are rendered in sandboxed iframes. External `<script src>` tags are rejected by the MCP server.
- **Stripe webhooks** are signature-verified using the webhook secret.
- **CSRF protection** via Next.js built-in mechanisms.
- **Security headers** configured in `next.config.js`: `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`.
- **Soft-delete pattern** throughout — data is marked with `deleted_at` rather than permanently removed.
- **GDPR compliance**: full data export, account deletion with email hash retention, cookie preference controls, data retention policy display.
- **Rate limiting**: 60 requests/minute per MCP API key with sliding window.
- **Audit trail**: all sensitive operations logged to `audit_logs` with IP, user agent, and metadata.

---

## License

Proprietary. All rights reserved.
