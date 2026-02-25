"use client";

import { useState, useCallback } from "react";
import { Check, ExternalLink, Sparkles, Zap } from "lucide-react";
import clsx from "clsx";

import { Button } from "@/components/ui/button";
import type { Profile, PlanType } from "@/lib/supabase/types";
import { PLANS, type PlanFeatures } from "@/lib/stripe/config";

interface BillingSettingsProps {
  profile: Profile;
}

const PLAN_ORDER: PlanType[] = ["free", "pro", "team", "enterprise"];

export function BillingSettings({ profile }: BillingSettingsProps) {
  const currentPlan = profile.plan;

  return (
    <div className="space-y-8">
      {/* ── Current plan banner ──────────────────────── */}
      <div className="rounded-lg border border-border-primary bg-bg-surface p-5">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-text-secondary">Current plan</p>
            <p className="mt-0.5 text-lg font-semibold text-text-primary">
              {PLANS[currentPlan].name}
            </p>
          </div>
          {currentPlan !== "free" && (
            <ManageBillingButton
              hasStripeCustomer={!!profile.stripe_customer_id}
            />
          )}
        </div>
        {currentPlan !== "free" && profile.stripe_customer_id && (
          <p className="mt-2 text-xs text-text-tertiary">
            Subscription managed via Stripe. Click "Manage billing" to view
            invoices, update payment methods, or cancel.
          </p>
        )}
      </div>

      {/* ── Plan comparison grid ─────────────────────── */}
      <div>
        <h3 className="mb-4 text-base font-medium text-text-primary">
          Available plans
        </h3>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {PLAN_ORDER.map((planKey) => (
            <PlanCard
              key={planKey}
              planKey={planKey}
              plan={PLANS[planKey]}
              isCurrent={currentPlan === planKey}
              currentPlanIndex={PLAN_ORDER.indexOf(currentPlan)}
              planIndex={PLAN_ORDER.indexOf(planKey)}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

/* ── Plan card ─────────────────────────────────────────── */

function PlanCard({
  planKey,
  plan,
  isCurrent,
  currentPlanIndex,
  planIndex,
}: {
  planKey: PlanType;
  plan: PlanFeatures;
  isCurrent: boolean;
  currentPlanIndex: number;
  planIndex: number;
}) {
  const [loading, setLoading] = useState(false);
  const isUpgrade = planIndex > currentPlanIndex;
  const isEnterprise = planKey === "enterprise";

  const handleUpgrade = useCallback(async () => {
    if (isEnterprise) {
      window.open("mailto:sales@kanvas.dev", "_blank");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/stripe/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan: planKey }),
      });

      if (res.ok) {
        const { url } = await res.json();
        window.location.href = url;
      }
    } catch {
      // silently fail
    }
    setLoading(false);
  }, [planKey, isEnterprise]);

  return (
    <div
      className={clsx(
        "flex flex-col rounded-lg border p-5 transition-shadow duration-200",
        isCurrent
          ? "border-blue-500/40 bg-blue-500/5 shadow-glow-blue"
          : "border-border-primary bg-bg-surface hover:shadow-card-hover"
      )}
    >
      {/* Header */}
      <div className="mb-4">
        <div className="flex items-center gap-2">
          <h4 className="text-sm font-semibold text-text-primary">
            {plan.name}
          </h4>
          {isCurrent && (
            <span className="rounded-md bg-blue-500/10 px-2 py-0.5 text-2xs font-medium text-blue-400 border border-blue-500/20">
              Current
            </span>
          )}
        </div>
        <p className="mt-1 text-xl font-bold text-text-primary">
          {plan.priceLabel}
        </p>
      </div>

      {/* Features */}
      <ul className="mb-5 flex-1 space-y-2">
        {plan.features.map((feature) => (
          <li
            key={feature}
            className="flex items-start gap-2 text-sm text-text-secondary"
          >
            <Check
              size={14}
              className="mt-0.5 flex-shrink-0 text-semantic-green"
            />
            {feature}
          </li>
        ))}
      </ul>

      {/* Action */}
      {isCurrent ? (
        <Button variant="secondary" size="sm" disabled fullWidth>
          Current plan
        </Button>
      ) : isUpgrade ? (
        <Button size="sm" fullWidth loading={loading} onClick={handleUpgrade}>
          {isEnterprise ? (
            <>
              <Sparkles size={14} />
              Contact sales
            </>
          ) : (
            <>
              <Zap size={14} />
              Upgrade
            </>
          )}
        </Button>
      ) : (
        <Button variant="ghost" size="sm" disabled fullWidth>
          Included
        </Button>
      )}
    </div>
  );
}

/* ── Manage billing button ─────────────────────────────── */

function ManageBillingButton({
  hasStripeCustomer,
}: {
  hasStripeCustomer: boolean;
}) {
  const [loading, setLoading] = useState(false);

  const handleClick = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/stripe/portal", { method: "POST" });
      if (res.ok) {
        const { url } = await res.json();
        window.location.href = url;
      }
    } catch {
      // silently fail
    }
    setLoading(false);
  }, []);

  if (!hasStripeCustomer) return null;

  return (
    <Button variant="secondary" size="sm" loading={loading} onClick={handleClick}>
      <ExternalLink size={14} />
      Manage billing
    </Button>
  );
}
