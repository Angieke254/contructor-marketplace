import { NextResponse } from "next/server";
import { Prisma, Role } from "@prisma/client";
import { auth } from "@/lib/auth";
import { requireActiveUserInRoute } from "@/lib/auth-route";
import { prisma } from "@/lib/db";

// POST /api/admin/users/[id]/suspend
// Toggles the User.suspended flag. Empty body. Admin-only.
// Returns 200 { id, suspended } on success.
//
// Mirrors the transactional read-then-write shape used by
// src/app/api/quotes/[id]/accept/route.ts, simplified because there's
// only one entity and no state-machine transitions to guard.
export async function POST(
  _req: Request,
  { params }: { params: { id: string } },
) {
  const session = await auth();
  const r = await requireActiveUserInRoute(session);
  if (!r.ok) return r.response;
  if (r.session.user.role !== Role.ADMIN) {
    return NextResponse.json({ error: "Admins only" }, { status: 403 });
  }
  // An admin cannot suspend their own account — this prevents the
  // single-admin lockout scenario. Another admin can unsuspend them.
  if (params.id === r.session.user.id) {
    return NextResponse.json(
      { error: "You cannot suspend your own account" },
      { status: 409 },
    );
  }

  try {
    const updated = await prisma.$transaction(async (tx) => {
      const existing = await tx.user.findUnique({
        where: { id: params.id },
        select: { id: true, suspended: true },
      });
      if (!existing) return null;
      return tx.user.update({
        where: { id: params.id },
        data: { suspended: !existing.suspended },
        select: { id: true, suspended: true },
      });
    });

    if (!updated) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }
    return NextResponse.json(updated, { status: 200 });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError) {
      console.error("suspend error", err);
    }
    return NextResponse.json(
      { error: "Failed to toggle suspend" },
      { status: 500 },
    );
  }
}
