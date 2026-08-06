import { NextResponse } from "next/server";
import { Prisma, QuoteStatus, Role } from "@prisma/client";
import { auth } from "@/lib/auth";
import { requireActiveUserInRoute } from "@/lib/auth-route";
import { prisma } from "@/lib/db";
import { createQuoteSchema } from "@/lib/validation/quote";

// POST /api/quotes — submit a quote on a job (contractor-only).
// Rules:
//   - caller must be authenticated and a CONTRACTOR
//   - the job must exist and be in OPEN status
//   - the contractor may not have already submitted a quote for the same job
//
// The @@unique([jobId, contractorId]) index on Quote is the race-proof
// guard — two parallel posts from the same contractor produce exactly
// one row, and the second insert fails with P2002 which we catch below.
export async function POST(req: Request) {
  const session = await auth();
  const r = await requireActiveUserInRoute(session);
  if (!r.ok) return r.response;
  if (r.session.user.role !== Role.CONTRACTOR) {
    return NextResponse.json(
      { error: "Only contractors can submit quotes" },
      { status: 403 },
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = createQuoteSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", issues: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const { jobId, amount, message } = parsed.data;

  // Verify the job is OPEN. Done before insert to fail fast with a clear
  // 409 rather than a generic Prisma error.
  const job = await prisma.job.findUnique({
    where: { id: jobId },
    select: { id: true, status: true },
  });
  if (!job) {
    return NextResponse.json({ error: "Job not found" }, { status: 404 });
  }
  if (job.status !== "OPEN") {
    return NextResponse.json(
      { error: "This job is no longer accepting quotes" },
      { status: 409 },
    );
  }

  try {
    const quote = await prisma.quote.create({
      data: {
        jobId,
        contractorId: r.session.user.id,
        // Prisma's Float column maps to JS number; amount is coerced to a
        // number by the schema transform.
        amount: amount as number,
        message,
        status: QuoteStatus.PENDING,
      },
      select: { id: true, status: true, amount: true, createdAt: true },
    });
    return NextResponse.json(quote, { status: 201 });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError) {
      // P2002 = the (jobId, contractorId) unique index fired. Two
      // concurrent posts from the same contractor raced past the pre-check.
      // The pre-check exists to give a clean error message in the common
      // case; this catches the race that the check can't.
      if (err.code === "P2002") {
        return NextResponse.json(
          { error: "You have already submitted a quote for this job" },
          { status: 409 },
        );
      }
      console.error("create quote error", err);
    }
    return NextResponse.json({ error: "Failed to create quote" }, { status: 500 });
  }
}
