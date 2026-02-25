import { NextRequest, NextResponse } from "next/server";

import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function GET(request: NextRequest) {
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

    // ── Fetch all user data in parallel ───────────────
    const [profileRes, projectsRes, commitsRes, commentsRes] =
      await Promise.all([
        admin
          .from("profiles")
          .select("*")
          .eq("id", user.id)
          .single(),
        admin
          .from("projects")
          .select("*")
          .eq("owner_id", user.id)
          .is("deleted_at", null),
        admin
          .from("commits")
          .select("*")
          .eq("created_by", user.id)
          .order("created_at", { ascending: false }),
        admin
          .from("comments")
          .select("*")
          .eq("user_id", user.id)
          .is("deleted_at", null)
          .order("created_at", { ascending: false }),
      ]);

    const exportData = {
      exported_at: new Date().toISOString(),
      user: {
        id: user.id,
        email: user.email,
      },
      profile: profileRes.data,
      projects: projectsRes.data ?? [],
      commits: commitsRes.data ?? [],
      comments: commentsRes.data ?? [],
    };

    // ── Write audit log ───────────────────────────────
    await admin.from("audit_logs").insert({
      user_id: user.id,
      action: "data.exported",
      resource_type: "profile",
      resource_id: user.id,
      ip_address: request.headers.get("x-forwarded-for") ?? request.headers.get("x-real-ip"),
      user_agent: request.headers.get("user-agent"),
      metadata: {},
    });

    // ── Return as downloadable JSON ───────────────────
    const jsonStr = JSON.stringify(exportData, null, 2);

    return new NextResponse(jsonStr, {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Content-Disposition": `attachment; filename="kanvas-data-export-${new Date().toISOString().slice(0, 10)}.json"`,
      },
    });
  } catch (err) {
    console.error("[data-export]", err);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
