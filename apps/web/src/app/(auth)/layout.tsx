import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Authentication",
};

export default function AuthLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-bg-base px-4 py-12">
      {/* Logo mark */}
      <div className="mb-8 flex flex-col items-center gap-3">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-500 shadow-glow-blue">
          <span className="text-xl font-bold tracking-tight text-white">
            K
          </span>
        </div>
        <span className="text-sm font-medium tracking-wide text-text-tertiary">
          KANVAS
        </span>
      </div>

      {/* Auth card */}
      <div className="w-full max-w-[440px] rounded-xl border border-border-primary bg-bg-card p-8 shadow-elevated">
        {children}
      </div>

      {/* Footer */}
      <p className="mt-8 text-xs text-text-tertiary">
        &copy; {new Date().getFullYear()} Kanvas. All rights reserved.
      </p>
    </div>
  );
}
