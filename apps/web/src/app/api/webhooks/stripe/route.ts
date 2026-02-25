import { NextRequest, NextResponse } from "next/server";
import type Stripe from "stripe";

import { stripe, getStripeWebhookSecret } from "@/lib/stripe/config";
import { createAdminClient } from "@/lib/supabase/admin";
import type { PlanType } from "@/lib/supabase/types";

// Disable body parsing so we can verify the raw signature
export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const body = await request.text();
  const signature = request.headers.get("stripe-signature");

  if (!signature) {
    return NextResponse.json(
      { error: "Missing stripe-signature header" },
      { status: 400 }
    );
  }

  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(
      body,
      signature,
      getStripeWebhookSecret()
    );
  } catch (err) {
    console.error("[stripe/webhook] Signature verification failed:", err);
    return NextResponse.json(
      { error: "Invalid signature" },
      { status: 400 }
    );
  }

  const admin = createAdminClient();

  try {
    switch (event.type) {
      /* ── Checkout completed ──────────────────────── */
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        const userId = session.metadata?.user_id;
        const plan = (session.metadata?.plan ?? "pro") as PlanType;

        if (!userId) {
          console.warn("[stripe/webhook] No user_id in checkout metadata");
          break;
        }

        // Update profile plan
        await admin
          .from("profiles")
          .update({
            plan,
            stripe_customer_id: session.customer as string,
            updated_at: new Date().toISOString(),
          })
          .eq("id", userId);

        // If the checkout was for an org, update the org too
        const orgId = session.metadata?.organization_id;
        if (orgId) {
          await admin
            .from("organizations")
            .update({
              plan,
              stripe_customer_id: session.customer as string,
              stripe_subscription_id: session.subscription as string,
              updated_at: new Date().toISOString(),
            })
            .eq("id", orgId);
        }

        // Audit log
        await admin.from("audit_logs").insert({
          user_id: userId,
          action: "subscription.created",
          resource_type: "profile",
          resource_id: userId,
          metadata: { plan, session_id: session.id },
        });

        break;
      }

      /* ── Subscription updated ────────────────────── */
      case "customer.subscription.updated": {
        const subscription = event.data.object as Stripe.Subscription;
        const customerId = subscription.customer as string;

        // Resolve plan from the price
        const planFromPrice = resolvePlanFromSubscription(subscription);

        // Update profile
        const { data: profile } = await admin
          .from("profiles")
          .select("id")
          .eq("stripe_customer_id", customerId)
          .single();

        if (profile) {
          await admin
            .from("profiles")
            .update({
              plan: planFromPrice,
              updated_at: new Date().toISOString(),
            })
            .eq("id", profile.id);

          await admin.from("audit_logs").insert({
            user_id: profile.id,
            action: "subscription.updated",
            resource_type: "profile",
            resource_id: profile.id,
            metadata: {
              plan: planFromPrice,
              subscription_id: subscription.id,
              status: subscription.status,
            },
          });
        }

        // Update org if applicable
        await admin
          .from("organizations")
          .update({
            plan: planFromPrice,
            updated_at: new Date().toISOString(),
          })
          .eq("stripe_customer_id", customerId);

        break;
      }

      /* ── Subscription deleted ────────────────────── */
      case "customer.subscription.deleted": {
        const subscription = event.data.object as Stripe.Subscription;
        const customerId = subscription.customer as string;

        // Revert profile to free
        const { data: profile } = await admin
          .from("profiles")
          .select("id")
          .eq("stripe_customer_id", customerId)
          .single();

        if (profile) {
          await admin
            .from("profiles")
            .update({
              plan: "free" as PlanType,
              updated_at: new Date().toISOString(),
            })
            .eq("id", profile.id);

          await admin.from("audit_logs").insert({
            user_id: profile.id,
            action: "subscription.deleted",
            resource_type: "profile",
            resource_id: profile.id,
            metadata: { subscription_id: subscription.id },
          });
        }

        // Revert org to free
        await admin
          .from("organizations")
          .update({
            plan: "free" as PlanType,
            stripe_subscription_id: null,
            updated_at: new Date().toISOString(),
          })
          .eq("stripe_customer_id", customerId);

        break;
      }

      default:
        // Unhandled event type
        break;
    }
  } catch (err) {
    console.error(`[stripe/webhook] Error handling ${event.type}:`, err);
    return NextResponse.json(
      { error: "Webhook handler failed" },
      { status: 500 }
    );
  }

  return NextResponse.json({ received: true });
}

/* ── Helpers ────────────────────────────────────────────── */

function resolvePlanFromSubscription(
  subscription: Stripe.Subscription
): PlanType {
  const priceId = subscription.items.data[0]?.price?.id;
  const proPriceId = process.env.STRIPE_PRICE_PRO ?? "price_pro_placeholder";
  const teamPriceId =
    process.env.STRIPE_PRICE_TEAM ?? "price_team_placeholder";

  if (priceId === proPriceId) return "pro";
  if (priceId === teamPriceId) return "team";

  // Fallback: check price amount
  const amount = subscription.items.data[0]?.price?.unit_amount;
  if (amount && amount <= 1200) return "pro";
  if (amount && amount <= 2900) return "team";

  return "pro";
}
