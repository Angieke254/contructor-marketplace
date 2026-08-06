import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import type { Session } from "next-auth";

// ---------- Server-only auth helpers ----------
//
// Lives in its own file because the parent `src/lib/auth.ts` is loaded by
// Next.js's Edge middleware bundle, which does NOT ship `@prisma/client`
// or node `crypto`. Anything that needs the DB (i.e. anything that has
// to read `User.suspended`) must live here.
//
// Routes call `requireActiveUserInRoute(session)` as the very first thing
// after `auth()`. The helper either returns `{ ok: true, session }` or
// a pre-built `NextResponse` for the route to return immediately.

export type AuthCheck =
  | { ok: true; session: Session }
  | { ok: false; response: NextResponse };

/**
 * Enforce that the calling user is signed in AND not suspended.
 *
 * Suspended-account re-check. The login boundary blocks NEW sign-ins via
 * `Credentials.authorize`, but a JWT issued before the suspension stays
 * valid for the rest of its TTL. Without this check, an admin who flips
 * `suspended` mid-session wouldn't kick the user out until they re-
 * authenticated — meaning suspended users could keep posting jobs,
 * accepting quotes, completing jobs, triggering STK pushes, and writing
 * reviews via /api/* until JWT expiry.
 *
 * Caller still needs to do the role check (CLIENT / CONTRACTOR / ADMIN)
 * after this returns ok.
 */
export async function requireActiveUserInRoute(
  session: Session | null,
): Promise<AuthCheck> {
  if (!session?.user?.id) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Not authenticated" }, { status: 401 }),
    };
  }

  // Single index-by-id lookup. ~ms in any reasonable Postgres.
  const fresh = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { suspended: true },
  });
  if (!fresh) {
    // Session references a deleted user. Treat as unauthenticated.
    return {
      ok: false,
      response: NextResponse.json({ error: "Not authenticated" }, { status: 401 }),
    };
  }
  if (fresh.suspended) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Account suspended" },
        { status: 403 },
      ),
    };
  }
  return { ok: true, session };
}