import { NextRequest, NextResponse } from "next/server";
import { Liveblocks } from "@liveblocks/node";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getUserColor } from "@/lib/liveblocks/utils";

/* ── Liveblocks server SDK ────────────────────── */

function getLiveblocksSecret(): string {
  const key = process.env.LIVEBLOCKS_SECRET_KEY;
  if (!key) {
    throw new Error("Missing environment variable: LIVEBLOCKS_SECRET_KEY");
  }
  return key;
}

const liveblocks = new Liveblocks({
  secret: getLiveblocksSecret(),
});

/* ── POST /api/liveblocks-auth ────────────────── */

/**
 * Authenticates a user for Liveblocks and returns a session token.
 *
 * 1. Validates the user is authenticated via Supabase.
 * 2. Validates the user has access to the requested room (project).
 * 3. Returns a Liveblocks auth token with user info embedded.
 */
export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    /* ── Parse request body ──────────────────── */
    const body = (await request.json()) as { room?: string };
    const roomId = body.room;

    if (!roomId || typeof roomId !== "string") {
      return NextResponse.json(
        { error: "Missing or invalid room ID" },
        { status: 400 },
      );
    }

    /* ── Authenticate user via Supabase ──────── */
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 },
      );
    }

    /* ── Extract project ID from room ID ─────── */
    // Room IDs are formatted as "kanvas:{projectId}"
    const projectId = roomId.startsWith("kanvas:")
      ? roomId.slice("kanvas:".length)
      : roomId;

    /* ── Verify project access ───────────────── */
    const adminSupabase = createAdminClient();

    // Check if user is project owner or member
    const { data: project } = await adminSupabase
      .from("projects")
      .select("id, owner_id, is_public")
      .eq("id", projectId)
      .single();

    if (!project) {
      return NextResponse.json(
        { error: "Project not found" },
        { status: 404 },
      );
    }

    const isOwner = project.owner_id === user.id;
    const isPublic = project.is_public;

    if (!isOwner && !isPublic) {
      // Check if user is a member of the project
      const { data: membership } = await adminSupabase
        .from("project_members")
        .select("user_id")
        .eq("project_id", projectId)
        .eq("user_id", user.id)
        .single();

      if (!membership) {
        // Check if user is a member of the project's organization
        const { data: orgProject } = await adminSupabase
          .from("projects")
          .select("organization_id")
          .eq("id", projectId)
          .single();

        if (orgProject?.organization_id) {
          const { data: orgMembership } = await adminSupabase
            .from("organization_members")
            .select("user_id")
            .eq("organization_id", orgProject.organization_id)
            .eq("user_id", user.id)
            .single();

          if (!orgMembership) {
            return NextResponse.json(
              { error: "Access denied" },
              { status: 403 },
            );
          }
        } else {
          return NextResponse.json(
            { error: "Access denied" },
            { status: 403 },
          );
        }
      }
    }

    /* ── Fetch user profile ──────────────────── */
    const { data: profile } = await adminSupabase
      .from("profiles")
      .select("display_name, avatar_url")
      .eq("id", user.id)
      .single();

    const displayName = profile?.display_name ?? user.email ?? "Anonymous";
    const avatarUrl = profile?.avatar_url ?? undefined;
    const color = getUserColor(user.id);

    /* ── Create Liveblocks session ───────────── */
    const session = liveblocks.prepareSession(user.id, {
      userInfo: {
        name: displayName,
        color,
        avatar: avatarUrl,
      },
    });

    // Grant access to the specific room
    session.allow(roomId, session.FULL_ACCESS);

    const { status, body: authBody } = await session.authorize();

    return new NextResponse(authBody, {
      status,
      headers: { "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("[liveblocks-auth] Error:", err);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
