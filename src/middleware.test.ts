import { describe, expect, it, vi, beforeEach } from "vitest";

// We test the role-redirect logic by re-implementing the *pure* decision
// tree from src/middleware.ts. The full middleware pulls in NextAuth's
// `auth()` wrapper which requires a request context that's awkward to
// mock; the redirect decisions themselves are pure functions of
// {isAuthed, path, role}, so we test that.
//
// Keep this in sync with src/middleware.ts.

type Role = "CLIENT" | "CONTRACTOR" | "ADMIN" | null;

const PUBLIC_PATHS = new Set([
  "/",
  "/login",
  "/register",
  "/forbidden",
  "/about",
  "/contact",
]);
const ONBOARDING_PATH = "/onboarding";
const ROLE_PREFIXES: Array<{ prefix: string; role: "CLIENT" | "CONTRACTOR" | "ADMIN" }> = [
  { prefix: "/admin", role: "ADMIN" },
  { prefix: "/contractor", role: "CONTRACTOR" },
  { prefix: "/client", role: "CLIENT" },
];

type Decision =
  | { kind: "allow" }
  | { kind: "redirect"; to: string; withCallback?: string };

function decide({
  path,
  isAuthed,
  userRole,
}: {
  path: string;
  isAuthed: boolean;
  userRole: Role;
}): Decision {
  // Mirror the early-return list in src/middleware.ts (NextAuth, /api/contact,
  // and static). Anything in this set is allowed regardless of auth state.
  if (path.startsWith("/api/auth") || path === "/api/contact") {
    return { kind: "allow" };
  }
  const isPublic = PUBLIC_PATHS.has(path) || path.startsWith("/api/register");
  const isAuthPage = path === "/login" || path === "/register";
  const isOnboarding = path === ONBOARDING_PATH || path.startsWith("/onboarding/");

  if (!isAuthed && !isPublic) {
    return { kind: "redirect", to: "/login", withCallback: path !== "/" ? path : undefined };
  }
  if (isAuthed && isAuthPage) {
    return { kind: "redirect", to: "/dashboard" };
  }
  if (isAuthed && userRole === null) {
    const isOnboardingApi = path === "/api/onboarding";
    const isNextAuthApi = path.startsWith("/api/auth");
    if (!isOnboarding && !isOnboardingApi && !isNextAuthApi) {
      return { kind: "redirect", to: ONBOARDING_PATH };
    }
    return { kind: "allow" };
  }
  if (isAuthed && userRole !== null) {
    for (const { prefix, role: required } of ROLE_PREFIXES) {
      if (path.startsWith(prefix) && userRole !== required) {
        return { kind: "redirect", to: "/forbidden" };
      }
    }
  }
  return { kind: "allow" };
}

describe("middleware role-redirect logic", () => {
  beforeEach(() => {
    vi.useRealTimers();
  });

  it("redirects unauthenticated user from protected route to /login with callbackUrl", () => {
    const d = decide({ path: "/client/jobs", isAuthed: false, userRole: null });
    expect(d).toEqual({ kind: "redirect", to: "/login", withCallback: "/client/jobs" });
  });

  it("allows unauthenticated user on /, /login, /register, /forbidden", () => {
    for (const path of ["/", "/login", "/register", "/forbidden"]) {
      expect(decide({ path, isAuthed: false, userRole: null })).toEqual({ kind: "allow" });
    }
  });

  it("allows unauthenticated user on public marketing pages /about and /contact", () => {
    for (const path of ["/about", "/contact"]) {
      expect(decide({ path, isAuthed: false, userRole: null })).toEqual({ kind: "allow" });
    }
  });

  it("allows anonymous POST to /api/contact (early-return list)", () => {
    expect(decide({ path: "/api/contact", isAuthed: false, userRole: null })).toEqual({
      kind: "allow",
    });
  });

  it("bounces authed user away from /login to /dashboard", () => {
    expect(
      decide({ path: "/login", isAuthed: true, userRole: "CLIENT" }),
    ).toEqual({ kind: "redirect", to: "/dashboard" });
    expect(
      decide({ path: "/register", isAuthed: true, userRole: "CONTRACTOR" }),
    ).toEqual({ kind: "redirect", to: "/dashboard" });
  });

  it("forces role-null user to /onboarding unless already there or on allowed APIs", () => {
    expect(
      decide({ path: "/dashboard", isAuthed: true, userRole: null }),
    ).toEqual({ kind: "redirect", to: "/onboarding" });
    expect(
      decide({ path: "/client/jobs", isAuthed: true, userRole: null }),
    ).toEqual({ kind: "redirect", to: "/onboarding" });
  });

  it("allows role-null user to stay on /onboarding and post /api/onboarding", () => {
    expect(
      decide({ path: "/onboarding", isAuthed: true, userRole: null }),
    ).toEqual({ kind: "allow" });
    expect(
      decide({ path: "/api/onboarding", isAuthed: true, userRole: null }),
    ).toEqual({ kind: "allow" });
  });

  it("redirects CLIENT to /forbidden when hitting /admin or /contractor", () => {
    expect(
      decide({ path: "/admin", isAuthed: true, userRole: "CLIENT" }),
    ).toEqual({ kind: "redirect", to: "/forbidden" });
    expect(
      decide({ path: "/contractor/browse", isAuthed: true, userRole: "CLIENT" }),
    ).toEqual({ kind: "redirect", to: "/forbidden" });
  });

  it("allows CLIENT into /client/*", () => {
    expect(
      decide({ path: "/client/jobs", isAuthed: true, userRole: "CLIENT" }),
    ).toEqual({ kind: "allow" });
  });

  it("redirects CONTRACTOR to /forbidden on /client/*", () => {
    expect(
      decide({ path: "/client/jobs", isAuthed: true, userRole: "CONTRACTOR" }),
    ).toEqual({ kind: "redirect", to: "/forbidden" });
  });

  it("allows ADMIN everywhere (within role-prefix check)", () => {
    expect(
      decide({ path: "/admin/users", isAuthed: true, userRole: "ADMIN" }),
    ).toEqual({ kind: "allow" });
    expect(
      decide({ path: "/dashboard", isAuthed: true, userRole: "ADMIN" }),
    ).toEqual({ kind: "allow" });
  });
});