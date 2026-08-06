import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";

const PUBLIC_PATHS = [
  "/",
  "/login",
  "/register",
  "/forbidden",
  // Public marketing pages — listed individually so they get the same
  // bounce-on-sign-in redirect behavior as the home page. Add new
  // marketing routes here when you create them.
  "/about",
  "/contact",
];

// /onboarding is "semi-public": it requires sign-in but allows
// role=null users (it's where they pick their role). The page
// itself does defense-in-depth role checks.
const ONBOARDING_PATH = "/onboarding";

const ROLE_PREFIXES: Array<{ prefix: string; role: "CLIENT" | "CONTRACTOR" | "ADMIN" }> = [
  { prefix: "/admin", role: "ADMIN" },
  { prefix: "/contractor", role: "CONTRACTOR" },
  { prefix: "/client", role: "CLIENT" },
];

export default auth((req) => {
  const { nextUrl } = req;
  const path = nextUrl.pathname;

  // Always allow NextAuth API + static assets + the public contact form
  // submission endpoint (consumed by anonymous visitors, so it must not
  // redirect to /login).
  if (
    path.startsWith("/api/auth") ||
    path === "/api/contact" ||
    path.startsWith("/_next") ||
    path === "/favicon.ico"
  ) {
    return NextResponse.next();
  }

  const isAuthed = Boolean(req.auth?.user);
  const isPublic = PUBLIC_PATHS.includes(path) || path.startsWith("/api/register");
  const isAuthPage = path === "/login" || path === "/register";
  const isOnboarding = path === ONBOARDING_PATH || path.startsWith("/onboarding/");
  const userRole = req.auth?.user?.role ?? null;

  // Not signed in — push to /login (unless already on a public page).
  if (!isAuthed && !isPublic) {
    const loginUrl = new URL("/login", nextUrl);
    if (path !== "/") loginUrl.searchParams.set("callbackUrl", path);
    return NextResponse.redirect(loginUrl);
  }

  // Already signed in — bounce away from /login and /register.
  if (isAuthed && isAuthPage) {
    return NextResponse.redirect(new URL("/dashboard", nextUrl));
  }

  // Role-null users must land on /onboarding (and stay there until
  // they pick a role). They can still hit /api/onboarding to submit.
  // They cannot see /dashboard, /admin, /client, /contractor, etc.
  if (isAuthed && userRole === null) {
    const isOnboardingApi = path === "/api/onboarding";
    const isNextAuthApi = path.startsWith("/api/auth");
    if (!isOnboarding && !isOnboardingApi && !isNextAuthApi) {
      return NextResponse.redirect(new URL(ONBOARDING_PATH, nextUrl));
    }
    return NextResponse.next();
  }

  // Role-based gating for /admin, /client, /contractor.
  if (isAuthed && userRole !== null) {
    for (const { prefix, role: required } of ROLE_PREFIXES) {
      if (path.startsWith(prefix) && userRole !== required) {
        return NextResponse.redirect(new URL("/forbidden", nextUrl));
      }
    }
  }

  return NextResponse.next();
});

export const config = {
  // Run on every path except internal/static, and don't crash on missing assets.
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
