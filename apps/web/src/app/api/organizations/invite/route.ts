import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { randomUUID } from "crypto";

import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

const inviteSchema = z.object({
  organizationId: z.string().uuid(),
  email: z.string().email(),
  role: z.enum(["admin", "editor", "viewer"]),
});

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

    // ── Validate body ─────────────────────────────────
    const body = await request.json();
    const parsed = inviteSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid request", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { organizationId, email, role } = parsed.data;
    const admin = createAdminClient();

    // ── Verify caller is admin/owner ──────────────────
    const { data: membership } = await admin
      .from("organization_members")
      .select("role")
      .eq("organization_id", organizationId)
      .eq("user_id", user.id)
      .single();

    if (!membership || !["owner", "admin"].includes(membership.role)) {
      return NextResponse.json(
        { error: "You do not have permission to invite members to this organization." },
        { status: 403 }
      );
    }

    // ── Check if invitation already exists ────────────
    const { data: existingInvite } = await admin
      .from("organization_invitations")
      .select("id")
      .eq("organization_id", organizationId)
      .eq("email", email.toLowerCase())
      .is("accepted_at", null)
      .single();

    if (existingInvite) {
      return NextResponse.json(
        { error: "An invitation has already been sent to this email." },
        { status: 409 }
      );
    }

    // ── Create invitation record ──────────────────────
    const token = randomUUID();
    const expiresAt = new Date(
      Date.now() + 7 * 24 * 60 * 60 * 1000
    ).toISOString(); // 7 days

    const { data: invitation, error: insertError } = await admin
      .from("organization_invitations")
      .insert({
        organization_id: organizationId,
        email: email.toLowerCase(),
        role,
        token,
        invited_by: user.id,
        expires_at: expiresAt,
      })
      .select()
      .single();

    if (insertError) {
      console.error("[organizations/invite] Insert error:", insertError);
      return NextResponse.json(
        { error: "Failed to create invitation." },
        { status: 500 }
      );
    }

    // ── Fetch org name for the email ──────────────────
    const { data: org } = await admin
      .from("organizations")
      .select("name")
      .eq("id", organizationId)
      .single();

    // ── Send invitation email via Resend ──────────────
    const resendApiKey = process.env.RESEND_API_KEY;

    if (resendApiKey) {
      const origin = request.nextUrl.origin;
      const inviteUrl = `${origin}/invite/${token}`;

      try {
        await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${resendApiKey}`,
          },
          body: JSON.stringify({
            from: "Kanvas <noreply@kanvas.dev>",
            to: [email],
            subject: `You've been invited to ${org?.name ?? "an organization"} on Kanvas`,
            html: `
              <div style="font-family: system-ui, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px;">
                <h2 style="font-size: 18px; font-weight: 600; margin-bottom: 8px;">
                  Join ${org?.name ?? "an organization"} on Kanvas
                </h2>
                <p style="color: #6b7280; font-size: 14px; line-height: 1.6;">
                  You have been invited as a <strong>${role}</strong>.
                  Click the link below to accept the invitation.
                </p>
                <a href="${inviteUrl}"
                   style="display: inline-block; margin-top: 16px; padding: 10px 20px; background-color: #3b82f6; color: #fff; text-decoration: none; border-radius: 8px; font-size: 14px; font-weight: 500;">
                  Accept invitation
                </a>
                <p style="margin-top: 24px; color: #9ca3af; font-size: 12px;">
                  This invitation expires in 7 days.
                </p>
              </div>
            `,
          }),
        });
      } catch (emailErr) {
        console.error("[organizations/invite] Email send error:", emailErr);
        // Don't fail the request - the invitation was still created
      }
    }

    // ── Audit log ─────────────────────────────────────
    await admin.from("audit_logs").insert({
      user_id: user.id,
      organization_id: organizationId,
      action: "member.invited",
      resource_type: "organization_invitation",
      resource_id: invitation.id,
      metadata: { email, role },
    });

    return NextResponse.json({
      id: invitation.id,
      email: invitation.email,
      role: invitation.role,
      expires_at: invitation.expires_at,
    });
  } catch (err) {
    console.error("[organizations/invite]", err);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
