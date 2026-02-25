import { NextRequest, NextResponse } from "next/server";
import { createHash } from "crypto";

import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST(request: NextRequest) {
  try {
    // ── Authenticate ──────────────────────────────────
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const admin = createAdminClient();
    const now = new Date().toISOString();

    // ── Soft-delete profile ───────────────────────────
    await admin
      .from("profiles")
      .update({ deleted_at: now, updated_at: now })
      .eq("id", user.id);

    // ── Create deleted_accounts record ────────────────
    const emailHash = createHash("sha256")
      .update((user.email ?? "").toLowerCase())
      .digest("hex");

    await admin.from("deleted_accounts").insert({
      id: user.id,
      email_hash: emailHash,
      deleted_at: now,
    });

    // ── Remove from all organizations ─────────────────
    await admin
      .from("organization_members")
      .delete()
      .eq("user_id", user.id);

    // ── Remove from all projects ──────────────────────
    await admin
      .from("project_members")
      .delete()
      .eq("user_id", user.id);

    // ── Soft-delete owned projects ────────────────────
    await admin
      .from("projects")
      .update({ deleted_at: now })
      .eq("owner_id", user.id)
      .is("deleted_at", null);

    // ── Audit log ─────────────────────────────────────
    await admin.from("audit_logs").insert({
      user_id: user.id,
      action: "account.deleted",
      resource_type: "profile",
      resource_id: user.id,
      ip_address:
        request.headers.get("x-forwarded-for") ??
        request.headers.get("x-real-ip"),
      user_agent: request.headers.get("user-agent"),
      metadata: { email_hash: emailHash },
    });

    // ── Sign out ──────────────────────────────────────
    await supabase.auth.signOut();

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("[account/delete]", err);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
