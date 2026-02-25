"use client";

import { motion } from "framer-motion";

interface CommitNode {
  id: string;
  title: string;
  agent: string;
  agentColor: string;
  time: string;
  x: number;
  y: number;
  previewColors: string[];
}

const commitNodes: CommitNode[] = [
  {
    id: "1",
    title: "Redesign hero section",
    agent: "Claude",
    agentColor: "#ff6b35",
    time: "2m ago",
    x: 8,
    y: 12,
    previewColors: ["#1e293b", "#3b82f6", "#1e40af"],
  },
  {
    id: "2",
    title: "Add pricing cards",
    agent: "Cursor",
    agentColor: "#3b82f6",
    time: "8m ago",
    x: 38,
    y: 35,
    previewColors: ["#0f172a", "#22c55e", "#064e3b"],
  },
  {
    id: "3",
    title: "Update nav layout",
    agent: "GPT-4",
    agentColor: "#10b981",
    time: "14m ago",
    x: 65,
    y: 10,
    previewColors: ["#0c0a09", "#a855f7", "#581c87"],
  },
  {
    id: "4",
    title: "Refactor sidebar",
    agent: "Gemini",
    agentColor: "#a855f7",
    time: "22m ago",
    x: 58,
    y: 55,
    previewColors: ["#0f172a", "#f59e0b", "#78350f"],
  },
];

function BezierConnections() {
  const connections = [
    { from: { x: 21, y: 24 }, to: { x: 44, y: 42 } },
    { from: { x: 51, y: 42 }, to: { x: 68, y: 22 } },
    { from: { x: 51, y: 48 }, to: { x: 62, y: 60 } },
  ];

  return (
    <svg
      className="absolute inset-0 h-full w-full"
      xmlns="http://www.w3.org/2000/svg"
      style={{ zIndex: 1 }}
    >
      {connections.map((conn, i) => {
        const dx = conn.to.x - conn.from.x;
        const cp1x = conn.from.x + dx * 0.4;
        const cp2x = conn.from.x + dx * 0.6;
        return (
          <path
            key={i}
            d={`M ${conn.from.x}% ${conn.from.y}% C ${cp1x}% ${conn.from.y}%, ${cp2x}% ${conn.to.y}%, ${conn.to.x}% ${conn.to.y}%`}
            fill="none"
            stroke="rgba(59,130,246,0.2)"
            strokeWidth="2"
            strokeDasharray="6 4"
          />
        );
      })}
    </svg>
  );
}

function NodeCard({ node, delay }: { node: CommitNode; delay: number }) {
  return (
    <motion.div
      className="absolute"
      style={{
        left: `${node.x}%`,
        top: `${node.y}%`,
        zIndex: 2,
        width: "min(200px, 28%)",
      }}
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.5, delay, ease: [0.21, 0.47, 0.32, 0.98] }}
    >
      <div className="rounded-xl border border-border-primary bg-bg-card p-3 shadow-card">
        {/* Mini preview */}
        <div
          className="mb-2.5 h-20 w-full rounded-lg"
          style={{
            background: `linear-gradient(135deg, ${node.previewColors[0]} 0%, ${node.previewColors[1]} 50%, ${node.previewColors[2]} 100%)`,
          }}
        >
          {/* Fake UI elements inside the preview */}
          <div className="flex h-full flex-col justify-between p-2.5">
            <div className="flex gap-1">
              <div className="h-1.5 w-1.5 rounded-full bg-white/20" />
              <div className="h-1.5 w-1.5 rounded-full bg-white/20" />
              <div className="h-1.5 w-1.5 rounded-full bg-white/20" />
            </div>
            <div className="space-y-1.5">
              <div className="h-1.5 w-3/4 rounded-full bg-white/15" />
              <div className="h-1.5 w-1/2 rounded-full bg-white/10" />
            </div>
          </div>
        </div>

        {/* Node info */}
        <p className="truncate text-xs font-medium text-text-primary">
          {node.title}
        </p>
        <div className="mt-1.5 flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <div
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: node.agentColor }}
            />
            <span className="text-2xs text-text-secondary">{node.agent}</span>
          </div>
          <span className="text-2xs text-text-tertiary">{node.time}</span>
        </div>
      </div>
    </motion.div>
  );
}

export function CanvasPreview() {
  return (
    <div className="relative overflow-hidden rounded-xl border border-border-primary bg-bg-surface">
      {/* Dot grid background */}
      <div
        className="absolute inset-0"
        style={{
          backgroundImage:
            "radial-gradient(circle, rgba(255,255,255,0.04) 1px, transparent 1px)",
          backgroundSize: "24px 24px",
        }}
      />

      {/* Canvas area */}
      <div className="relative" style={{ aspectRatio: "16/9", minHeight: 340 }}>
        <BezierConnections />

        {commitNodes.map((node, i) => (
          <NodeCard key={node.id} node={node} delay={0.5 + i * 0.12} />
        ))}

        {/* Floating cursor indicator */}
        <motion.div
          className="absolute"
          style={{ left: "48%", top: "30%", zIndex: 10 }}
          animate={{
            x: [0, 30, 15, 40, 0],
            y: [0, -10, 20, 5, 0],
          }}
          transition={{
            duration: 8,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        >
          <svg
            width="16"
            height="20"
            viewBox="0 0 16 20"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M1 1L1 14.5L5 10.5L9.5 18.5L12 17L7.5 9H14L1 1Z"
              fill="#ff6b35"
              stroke="#ff6b35"
              strokeWidth="1"
              strokeLinejoin="round"
            />
          </svg>
          <div className="mt-0.5 rounded bg-agent-claude px-1.5 py-0.5 text-2xs font-medium text-white whitespace-nowrap">
            Sarah
          </div>
        </motion.div>

        {/* Second cursor */}
        <motion.div
          className="absolute"
          style={{ left: "72%", top: "48%", zIndex: 10 }}
          animate={{
            x: [0, -20, 10, -15, 0],
            y: [0, 15, -5, 10, 0],
          }}
          transition={{
            duration: 10,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        >
          <svg
            width="16"
            height="20"
            viewBox="0 0 16 20"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M1 1L1 14.5L5 10.5L9.5 18.5L12 17L7.5 9H14L1 1Z"
              fill="#3b82f6"
              stroke="#3b82f6"
              strokeWidth="1"
              strokeLinejoin="round"
            />
          </svg>
          <div className="mt-0.5 rounded bg-blue-500 px-1.5 py-0.5 text-2xs font-medium text-white whitespace-nowrap">
            Alex
          </div>
        </motion.div>
      </div>
    </div>
  );
}
