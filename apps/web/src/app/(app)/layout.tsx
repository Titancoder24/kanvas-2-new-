import type { Metadata } from "next";

import { createClient } from "@/lib/supabase/server";
import { AppHeader } from "@/components/layout/app-header";

export const metadata: Metadata = {
  title: "Kanvas",
};

export default async function AppLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const supabase = await createClient();

  // Fetch authenticated user
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Fetch profile if user is authenticated
  let profile = null;
  if (user) {
    const { data } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .single();
    profile = data;
  }

  return (
    <div className="flex min-h-screen flex-col bg-bg-base">
      {/* Top navigation bar */}
      <AppHeader profile={profile} hasUnreadNotifications={false} />

      {/* Main content area */}
      <main className="flex flex-1 flex-col">{children}</main>
    </div>
  );
}
