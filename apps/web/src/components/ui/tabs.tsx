"use client";

import { type ReactNode } from "react";
import clsx from "clsx";

interface Tab {
  id: string;
  label: string;
  icon?: ReactNode;
}

interface TabsProps {
  tabs: Tab[];
  activeTab: string;
  onChange: (tabId: string) => void;
  children: ReactNode;
  className?: string;
}

function Tabs({ tabs, activeTab, onChange, children, className }: TabsProps) {
  return (
    <div className={clsx("flex flex-col", className)}>
      {/* Tab bar */}
      <div
        className="flex border-b border-[rgba(255,255,255,0.08)]"
        role="tablist"
        aria-orientation="horizontal"
      >
        {tabs.map((tab) => {
          const isActive = tab.id === activeTab;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-controls={`tabpanel-${tab.id}`}
              id={`tab-${tab.id}`}
              onClick={() => onChange(tab.id)}
              className={clsx(
                "relative inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium transition-colors duration-150",
                "outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40 focus-visible:ring-inset",
                isActive
                  ? "text-text-primary"
                  : "text-text-secondary hover:text-text-primary"
              )}
            >
              {tab.icon && (
                <span className="flex-shrink-0" aria-hidden="true">
                  {tab.icon}
                </span>
              )}
              {tab.label}

              {/* Active indicator */}
              {isActive && (
                <span
                  className="absolute inset-x-0 bottom-0 h-0.5 bg-blue-500"
                  aria-hidden="true"
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Tab content */}
      <div
        role="tabpanel"
        id={`tabpanel-${activeTab}`}
        aria-labelledby={`tab-${activeTab}`}
        className="pt-5"
      >
        {children}
      </div>
    </div>
  );
}

export { Tabs };
export type { TabsProps, Tab };
