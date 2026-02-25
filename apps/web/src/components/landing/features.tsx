"use client";

import {
  Eye,
  Users,
  Sparkles,
  Clock,
  Shield,
  Plug,
} from "lucide-react";
import { ScrollReveal } from "./scroll-reveal";

const features = [
  {
    icon: Eye,
    title: "Visual commit history",
    description:
      "See exactly what your UI looked like at every point. Every AI-generated change captured as a live preview.",
  },
  {
    icon: Users,
    title: "Real-time collaboration",
    description:
      "Watch your team build in real time. Live cursors, instant updates, shared canvas.",
  },
  {
    icon: Sparkles,
    title: "AI agent tracking",
    description:
      "Know which AI made every change. Claude, GPT, Gemini, Cursor — all tracked with agent-specific metadata.",
  },
  {
    icon: Clock,
    title: "Instant time travel",
    description:
      "Scroll through months of visual history in seconds. Click any point to see the exact UI.",
  },
  {
    icon: Shield,
    title: "Enterprise security",
    description:
      "SOC 2 ready. GDPR compliant. SSO support. Audit logs. Built for enterprise from day one.",
  },
  {
    icon: Plug,
    title: "MCP integration",
    description:
      "One URL. Copy. Paste. Connected. Works with every major AI coding tool.",
  },
];

export function Features() {
  return (
    <section id="features" className="py-24">
      <div className="mx-auto max-w-7xl px-6">
        {/* Section heading */}
        <ScrollReveal>
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-4xl font-semibold tracking-tight text-text-primary">
              Everything your team needs
            </h2>
            <p className="mt-4 text-lg text-text-secondary">
              From solo vibe coding to enterprise collaboration
            </p>
          </div>
        </ScrollReveal>

        {/* Feature grid */}
        <div className="mt-16 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((feature, i) => (
            <ScrollReveal key={feature.title} delay={i * 0.08}>
              <div className="group rounded-xl border border-border-primary bg-bg-card p-6 transition-all duration-200 hover:border-border-focus hover:shadow-card-hover">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-500/10">
                  <feature.icon className="h-5 w-5 text-blue-400" />
                </div>
                <h3 className="mt-4 text-base font-semibold text-text-primary">
                  {feature.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-text-secondary">
                  {feature.description}
                </p>
              </div>
            </ScrollReveal>
          ))}
        </div>
      </div>
    </section>
  );
}
