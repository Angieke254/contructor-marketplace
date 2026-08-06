import { NextResponse } from "next/server";
import { Prisma, Role } from "@prisma/client";
import { auth } from "@/lib/auth";
import { requireActiveUserInRoute } from "@/lib/auth-route";
import { prisma } from "@/lib/db";
import { onboardingSchema } from "@/lib/validation/onboarding";

// POST /api/onboarding — user picks CLIENT vs CONTRACTOR. If CONTRACTOR,
// also creates the ContractorProfile row in the same transaction.
//
// Allowed only for signed-in users whose role is currently null. If
// the user already picked a role, return 409 — middleware should have
// redirected them away from /onboarding already, but defend in depth.
//
// TOCTOU fix (HIGH-6): the previous version did a pre-transaction
// `findUnique({select:{role:true}})` followed by `tx.user.update`. Two
// parallel onboarding POSTs by the same role=null user both passed the
// pre-check; the second tx saw the post-update row from the first and
// would re-write. Replaced with an atomic conditional updateMany INSIDE
// the transaction; count === 0 means "role already picked".
export async function POST(req: Request) {
  const session = await auth();
  const r = await requireActiveUserInRoute(session);
  if (!r.ok) return r.response;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = onboardingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", issues: parsed.error.flatten() },
      { status: 400 },
    );
  }
  const { role, trade, location, hourlyRate } = parsed.data;

  // Parse hourlyRate (string from form) into a number if present.
  // Empty string or missing means "not provided".
  let hourlyRateNum: number | null = null;
  if (typeof hourlyRate === "string" && hourlyRate.trim() !== "") {
    const n = Number(hourlyRate);
    if (Number.isFinite(n) && n > 0) {
      hourlyRateNum = n;
    }
  }

  // Transaction: atomic role update + (for contractors) ContractorProfile
  // create. Either both succeed or both roll back — no half-onboarded
  // contractors.
  try {
    const updated = await prisma.$transaction(async (tx) => {
      // Atomic conditional update: only matches if role is still null.
      // If two parallel requests both get to this point, Postgres
      // serializes the writes; one returns count=1, the other count=0.
      const result = await tx.user.updateMany({
        where: { id: r.session.user.id, role: null },
        data: { role: role as Role },
      });
      if (result.count === 0) {
        throw new RoleAlreadySelectedError();
      }

      // For contractors, create the ContractorProfile. The unique index
      // on ContractorProfile.userId is a belt-and-braces guard — should
      // never fire because the user has just been confirmed to have a
      // null role, which means they don't have a profile yet.
      if (role === "CONTRACTOR") {
        await tx.contractorProfile.create({
          data: {
            userId: r.session.user.id,
            trade: trade ?? "Unspecified",
            location: location || null,
            hourlyRate: hourlyRateNum,
          },
        });
      }

      return { id: r.session.user.id, role };
    });

    return NextResponse.json(updated, { status: 200 });
  } catch (err) {
    if (err instanceof RoleAlreadySelectedError) {
      return NextResponse.json(
        { error: "Role already selected" },
        { status: 409 },
      );
    }
    if (err instanceof Prisma.PrismaClientKnownRequestError) {
      // P2002 on ContractorProfile_userId_key means a race created the
      // profile under us. Translate to 409 rather than 500.
      if (err.code === "P2002") {
        return NextResponse.json(
          { error: "Role already selected" },
          { status: 409 },
        );
      }
      console.error("onboarding error", err);
    }
    return NextResponse.json(
      { error: "Failed to save role" },
      { status: 500 },
    );
  }
}

/** Sentinel for the conditional-update race. */
class RoleAlreadySelectedError extends Error {
  constructor() {
    super("role already selected");
    this.name = "RoleAlreadySelectedError";
  }
}