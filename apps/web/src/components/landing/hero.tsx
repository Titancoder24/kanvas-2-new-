"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { CanvasPreview } from "./canvas-preview";

export function Hero() {
  return (
    <section className="relative overflow-hidden pt-[120px] pb-20">
      {/* Subtle radial gradient glow behind hero */}
      <div
        className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2"
        style={{
          width: 800,
          height: 600,
          background:
            "radial-gradient(ellipse at center, rgba(59,130,246,0.08) 0%, transparent 70%)",
        }}
      />

      <div className="relative mx-auto max-w-7xl px-6 text-center">
        {/* Headline */}
        <motion.h1
          className="mx-auto max-w-4xl text-[clamp(2rem,5vw,3.5rem)] font-semibold leading-[1.1] tracking-tight text-text-primary"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.21, 0.47, 0.32, 0.98] }}
        >
          Your UI history. Visual. Instant. Permanent.
        </motion.h1>

        {/* Subheadline */}
        <motion.p
          className="mx-auto mt-6 max-w-2xl text-lg text-text-secondary sm:text-xl"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            duration: 0.6,
            delay: 0.1,
            ease: [0.21, 0.47, 0.32, 0.98],
          }}
        >
          Every AI commit your team makes, captured as a live preview on a
          shared infinite canvas. Never lose a design decision again.
        </motion.p>

        {/* CTAs */}
        <motion.div
          className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            duration: 0.6,
            delay: 0.2,
            ease: [0.21, 0.47, 0.32, 0.98],
          }}
        >
          <Link
            href="/signup"
            className="inline-flex h-12 items-center rounded-lg bg-blue-500 px-8 text-base font-medium text-white shadow-glow-blue transition-colors duration-200 hover:bg-blue-600"
          >
            Start for free
          </Link>
          <a
            href="#how-it-works"
            onClick={(e) => {
              e.preventDefault();
              document
                .querySelector("#how-it-works")
                ?.scrollIntoView({ behavior: "smooth" });
            }}
            className="inline-flex h-12 items-center rounded-lg border border-[rgba(255,255,255,0.12)] bg-transparent px-8 text-base font-medium text-text-primary transition-colors duration-200 hover:bg-[rgba(255,255,255,0.04)]"
          >
            See it live
          </a>
        </motion.div>

        {/* Trust line */}
        <motion.p
          className="mt-5 text-sm text-text-tertiary"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.6, delay: 0.35 }}
        >
          Free for individual developers. No credit card required.
        </motion.p>

        {/* Canvas preview illustration */}
        <motion.div
          className="mx-auto mt-16 max-w-4xl"
          initial={{ opacity: 0, y: 32 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            duration: 0.8,
            delay: 0.4,
            ease: [0.21, 0.47, 0.32, 0.98],
          }}
        >
          <CanvasPreview />
        </motion.div>
      </div>
    </section>
  );
}
