import Stripe from "stripe";

import type { PlanType } from "@/lib/supabase/types";

function getStripeSecretKey(): string {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) {
    throw new Error("Missing environment variable: STRIPE_SECRET_KEY");
  }
  return key;
}

export function getStripeWebhookSecret(): string {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) {
    throw new Error("Missing environment variable: STRIPE_WEBHOOK_SECRET");
  }
  return secret;
}

export const stripe = new Stripe(getStripeSecretKey(), {
  apiVersion: "2024-06-20",
  typescript: true,
});

/* ── Plan price ID mapping ──────────────────────────────────────────── */

export const PLAN_PRICE_IDS: Record<Exclude<PlanType, "free" | "enterprise">, string> = {
  pro: process.env.STRIPE_PRICE_PRO ?? "price_pro_placeholder",
  team: process.env.STRIPE_PRICE_TEAM ?? "price_team_placeholder",
};

/* ── Plan features ──────────────────────────────────────────────────── */

export interface PlanFeatures {
  name: string;
  price: number | null; // null = free
  priceLabel: string;
  maxProjects: number | null; // null = unlimited
  maxCommits: number | null;
  maxMembers: number | null;
  features: string[];
}

export const PLANS: Record<PlanType, PlanFeatures> = {
  free: {
    name: "Free",
    price: null,
    priceLabel: "$0",
    maxProjects: 3,
    maxCommits: 100,
    maxMembers: 1,
    features: [
      "3 projects",
      "100 commits per project",
      "1 team member",
      "Community support",
      "Basic canvas features",
    ],
  },
  pro: {
    name: "Pro",
    price: 12,
    priceLabel: "$12/mo",
    maxProjects: 20,
    maxCommits: null,
    maxMembers: 5,
    features: [
      "20 projects",
      "Unlimited commits",
      "5 team members",
      "Priority support",
      "Advanced canvas features",
      "Custom branches",
      "API access",
    ],
  },
  team: {
    name: "Team",
    price: 29,
    priceLabel: "$29/mo per member",
    maxProjects: null,
    maxCommits: null,
    maxMembers: null,
    features: [
      "Unlimited projects",
      "Unlimited commits",
      "Unlimited members",
      "SSO / SAML",
      "Audit logs",
      "Priority support",
      "Advanced permissions",
      "Custom integrations",
    ],
  },
  enterprise: {
    name: "Enterprise",
    price: null,
    priceLabel: "Contact us",
    maxProjects: null,
    maxCommits: null,
    maxMembers: null,
    features: [
      "Everything in Team",
      "Dedicated infrastructure",
      "Custom SLAs",
      "On-premise deployment",
      "Dedicated account manager",
    ],
  },
};
