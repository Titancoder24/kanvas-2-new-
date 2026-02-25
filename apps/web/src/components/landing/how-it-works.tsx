"use client";

import { ScrollReveal } from "./scroll-reveal";

const steps = [
  {
    number: "01",
    title: "Connect your AI",
    description:
      "Add your MCP server URL to Claude, Cursor, or any AI tool. One line of config.",
  },
  {
    number: "02",
    title: "Build as usual",
    description:
      "Every time your AI generates UI, Kanvas captures it automatically. No workflow changes.",
  },
  {
    number: "03",
    title: "See everything",
    description:
      "Your entire visual history on a shared canvas. Navigate, comment, collaborate.",
  },
];

export function HowItWorks() {
  return (
    <section id="how-it-works" className="border-t border-border-secondary py-24">
      <div className="mx-auto max-w-7xl px-6">
        <ScrollReveal>
          <h2 className="text-center text-4xl font-semibold tracking-tight text-text-primary">
            How Kanvas works
          </h2>
        </ScrollReveal>

        <div className="relative mt-16">
          {/* Dotted connecting line - desktop only */}
          <div className="absolute top-12 left-[16.67%] right-[16.67%] hidden border-t-2 border-dashed border-border-primary lg:block" />

          <div className="grid gap-12 lg:grid-cols-3 lg:gap-8">
            {steps.map((step, i) => (
              <ScrollReveal key={step.number} delay={i * 0.15}>
                <div className="relative text-center">
                  <div className="relative z-10 mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-bg-card border border-border-primary">
                    <span className="font-mono text-3xl font-bold text-blue-500">
                      {step.number}
                    </span>
                  </div>
                  <h3 className="text-lg font-semibold text-text-primary">
                    {step.title}
                  </h3>
                  <p className="mx-auto mt-2 max-w-xs text-sm leading-relaxed text-text-secondary">
                    {step.description}
                  </p>
                </div>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
