"use client";

import { Check } from "lucide-react";
import Link from "next/link";
import { ScrollReveal } from "./scroll-reveal";

interface Plan {
  name: string;
  price: string;
  period: string;
  description: string;
  features: string[];
  cta: string;
  ctaHref: string;
  highlighted?: boolean;
}

const plans: Plan[] = [
  {
    name: "Free",
    price: "$0",
    period: "/mo",
    description: "For individual developers",
    features: [
      "3 projects",
      "100 commits / project",
      "1 team member",
      "Community support",
    ],
    cta: "Get started",
    ctaHref: "/signup",
  },
  {
    name: "Pro",
    price: "$12",
    period: "/mo",
    description: "For growing teams",
    features: [
      "20 projects",
      "Unlimited commits",
      "5 team members",
      "Live cursors",
      "Priority support",
    ],
    cta: "Start free trial",
    ctaHref: "/signup?plan=pro",
    highlighted: true,
  },
  {
    name: "Team",
    price: "$29",
    period: "/mo per member",
    description: "For organizations",
    features: [
      "Unlimited everything",
      "SSO / SAML",
      "Audit logs",
      "Custom data region",
      "Dedicated support",
    ],
    cta: "Contact sales",
    ctaHref: "/contact",
  },
];

function PricingCard({ plan, delay }: { plan: Plan; delay: number }) {
  return (
    <ScrollReveal delay={delay}>
      <div
        className={`relative flex h-full flex-col rounded-xl border p-8 transition-all duration-200 ${
          plan.highlighted
            ? "border-blue-500/50 bg-bg-card shadow-glow-blue"
            : "border-border-primary bg-bg-card hover:border-border-focus"
        }`}
      >
        {/* Popular badge */}
        {plan.highlighted && (
          <div className="absolute -top-3 left-1/2 -translate-x-1/2">
            <span className="rounded-full bg-blue-500 px-4 py-1 text-xs font-semibold uppercase tracking-wider text-white">
              Popular
            </span>
          </div>
        )}

        <div className="mb-6">
          <h3 className="text-lg font-semibold text-text-primary">
            {plan.name}
          </h3>
          <p className="mt-1 text-sm text-text-secondary">{plan.description}</p>
        </div>

        <div className="mb-8">
          <span className="text-5xl font-bold tracking-tight text-text-primary">
            {plan.price}
          </span>
          <span className="text-sm text-text-secondary">{plan.period}</span>
        </div>

        <ul className="mb-8 flex-1 space-y-3">
          {plan.features.map((feature) => (
            <li key={feature} className="flex items-start gap-3">
              <Check className="mt-0.5 h-4 w-4 shrink-0 text-semantic-green" />
              <span className="text-sm text-text-secondary">{feature}</span>
            </li>
          ))}
        </ul>

        <Link
          href={plan.ctaHref}
          className={`inline-flex h-11 w-full items-center justify-center rounded-lg text-sm font-medium transition-colors duration-200 ${
            plan.highlighted
              ? "bg-blue-500 text-white shadow-glow-blue hover:bg-blue-600"
              : "border border-border-primary bg-bg-elevated text-text-primary hover:bg-bg-hover"
          }`}
        >
          {plan.cta}
        </Link>
      </div>
    </ScrollReveal>
  );
}

export function Pricing() {
  return (
    <section id="pricing" className="border-t border-border-secondary py-24">
      <div className="mx-auto max-w-7xl px-6">
        <ScrollReveal>
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-4xl font-semibold tracking-tight text-text-primary">
              Simple, transparent pricing
            </h2>
            <p className="mt-4 text-lg text-text-secondary">
              Start free. Scale when you&apos;re ready.
            </p>
          </div>
        </ScrollReveal>

        <div className="mx-auto mt-16 grid max-w-5xl gap-6 lg:grid-cols-3">
          {plans.map((plan, i) => (
            <PricingCard key={plan.name} plan={plan} delay={i * 0.1} />
          ))}
        </div>
      </div>
    </section>
  );
}
