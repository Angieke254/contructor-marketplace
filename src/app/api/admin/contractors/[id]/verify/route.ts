import { NextResponse } from "next/server";
import { Prisma, Role } from "@prisma/client";
import { auth } from "@/lib/auth";
import { requireActiveUserInRoute } from "@/lib/auth-route";
import { prisma } from "@/lib/db";

// POST /api/admin/contractors/[id]/verify
// Toggles ContractorProfile.verified. Empty body. Admin-only.
// The [id] is the ContractorProfile.id (NOT the user id) — that's the
// surface we're mutating.
//
// Pattern matches src/app/api/admin/users/[id]/suspend/route.ts.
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

  try {
    const updated = await prisma.$transaction(async (tx) => {
      const existing = await tx.contractorProfile.findUnique({
        where: { id: params.id },
        select: { id: true, verified: true, userId: true },
      });
      if (!existing) return null;
      return tx.contractorProfile.update({
        where: { id: params.id },
        data: { verified: !existing.verified },
        select: { id: true, userId: true, verified: true },
      });
    });

    if (!updated) {
      return NextResponse.json(
        { error: "Contractor profile not found" },
        { status: 404 },
      );
    }
    return NextResponse.json(updated, { status: 200 });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError) {
      console.error("verify error", err);
    }
    return NextResponse.json(
      { error: "Failed to toggle verify" },
      { status: 500 },
    );
  }
}
