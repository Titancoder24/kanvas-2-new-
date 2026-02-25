"use client";

import { ScrollReveal } from "./scroll-reveal";

const tools = [
  { name: "Claude", color: "#ff6b35" },
  { name: "Cursor", color: "#3b82f6" },
  { name: "GPT-4", color: "#10b981" },
  { name: "Gemini", color: "#a855f7" },
  { name: "Copilot", color: "#64748b" },
];

export function SocialProof() {
  return (
    <section className="border-t border-border-secondary py-16">
      <div className="mx-auto max-w-7xl px-6">
        <ScrollReveal>
          <p className="mb-8 text-center text-sm uppercase tracking-widest text-text-tertiary">
            Works with your AI tools
          </p>
        </ScrollReveal>
        <ScrollReveal delay={0.1}>
          <div className="flex flex-wrap items-center justify-center gap-3">
            {tools.map((tool) => (
              <div
                key={tool.name}
                className="inline-flex items-center rounded-full border border-border-primary bg-bg-card px-5 py-2 text-sm font-medium transition-colors duration-200 hover:bg-bg-hover"
                style={{ color: tool.color }}
              >
                <div
                  className="mr-2 h-2 w-2 rounded-full"
                  style={{ backgroundColor: tool.color }}
                />
                {tool.name}
              </div>
            ))}
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
}
