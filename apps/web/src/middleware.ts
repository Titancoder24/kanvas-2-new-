import { type NextRequest, NextResponse } from "next/server";

import { updateSession } from "@/lib/supabase/middleware";

/**
 * Public routes that do not require authentication.
 * All other routes will redirect unauthenticated users to /login.
 */
const PUBLIC_ROUTES: string[] = [
  "/",
  "/login",
  "/signup",
  "/docs",
  "/api/auth/callback",
  "/api/auth/confirm",
];

/**
 * Routes that authenticated users should be redirected away from
 * (e.g., login/signup pages redirect to /dashboard if already logged in).
 */
const AUTH_REDIRECT_ROUTES: string[] = ["/login", "/signup"];

/**
 * Route prefixes that are always public (static assets, API webhooks, etc.).
 */
const PUBLIC_PREFIXES: string[] = [
  "/_next",
  "/favicon.ico",
  "/api/webhooks",
  "/docs/",
];

function isPublicRoute(pathname: string): boolean {
  if (PUBLIC_ROUTES.includes(pathname)) {
    return true;
  }

  return PUBLIC_PREFIXES.some((prefix) => pathname.startsWith(prefix));
}

function isAuthRedirectRoute(pathname: string): boolean {
  return AUTH_REDIRECT_ROUTES.includes(pathname);
}

export async function middleware(request: NextRequest) {
  const { user, supabaseResponse } = await updateSession(request);

  const { pathname } = request.nextUrl;

  // If the user is authenticated and visiting login/signup, redirect to dashboard
  if (user && isAuthRedirectRoute(pathname)) {
    const url = request.nextUrl.clone();
    url.pathname = "/dashboard";
    return NextResponse.redirect(url);
  }

  // If the route is public, allow access regardless of auth status
  if (isPublicRoute(pathname)) {
    return supabaseResponse;
  }

  // Protected routes: redirect unauthenticated users to /login
  if (!user) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("redirect_to", pathname);
    return NextResponse.redirect(url);
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public folder assets
     */
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
