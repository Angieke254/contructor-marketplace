import { NextResponse } from "next/server";
import { JobStatus, Prisma, QuoteStatus, Role } from "@prisma/client";
import { auth } from "@/lib/auth";
import { requireActiveUserInRoute } from "@/lib/auth-route";
import { prisma } from "@/lib/db";
import { createReviewSchema } from "@/lib/validation/review";

// POST /api/reviews — leave a review on a COMPLETED job (client only).
//
// Body: { jobId, rating (1-5), comment (optional) }
// Validated by createReviewSchema — 400 on shape mismatch.
//
// Guards:
//   - 401 unauthenticated
//   - 403 caller is not a CLIENT, or caller does not own the job
//   - 404 job does not exist
//   - 409 job is not COMPLETED
//   - 409 no ACCEPTED quote on the job (we need a targetId)
//   - 409 a review already exists for (jobId, authorId)
//
// targetId is always derived from the accepted quote's contractor — clients
// cannot pick who they review. Prevents drive-by negative reviews against
// users who never worked for them. The transactional read-then-write
// guards against two parallel submits racing past the duplicate check.
export async function POST(req: Request) {
  const session = await auth();
  const r = await requireActiveUserInRoute(session);
  if (!r.ok) return r.response;
  if (r.session.user.role !== Role.CLIENT) {
    return NextResponse.json(
      { error: "Only clients can leave reviews" },
      { status: 403 },
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = createReviewSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", issues: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const { jobId, rating, comment } = parsed.data;

  try {
    const result = await prisma.$transaction(async (tx) => {
      const job = await tx.job.findUnique({
        where: { id: jobId },
        select: {
          id: true,
          clientId: true,
          status: true,
          quotes: {
            where: { status: QuoteStatus.ACCEPTED },
            take: 1,
            select: { contractorId: true },
          },
        },
      });

      if (!job) return { kind: "not_found" as const };
      if (job.clientId !== r.session.user.id) return { kind: "forbidden" as const };
      if (job.status !== JobStatus.COMPLETED) return { kind: "wrong_status" as const };

      const acceptedQuote = job.quotes[0];
      if (!acceptedQuote) return { kind: "no_accepted_quote" as const };

      // Note: the @@unique([jobId, authorId]) index on Review is the
      // authoritative race guard — even under parallel transactions in
      // Postgres default READ COMMITTED, the second insert fails P2002.
      // The pre-check below just gives a clean 409 error message; the
      // outer catch also handles the race-fallback case.
      const existing = await tx.review.findFirst({
        where: { jobId, authorId: r.session.user.id },
        select: { id: true },
      });
      if (existing) return { kind: "already_reviewed" as const };

      const review = await tx.review.create({
        data: {
          jobId,
          authorId: r.session.user.id,
          targetId: acceptedQuote.contractorId,
          rating,
          comment,
        },
        select: {
          id: true,
          rating: true,
          comment: true,
          createdAt: true,
          targetId: true,
        },
      });

      return { kind: "ok" as const, review };
    });

    if (result.kind === "not_found") {
      return NextResponse.json({ error: "Job not found" }, { status: 404 });
    }
    if (result.kind === "forbidden") {
      return NextResponse.json(
        { error: "You can only review your own jobs" },
        { status: 403 },
      );
    }
    if (result.kind === "wrong_status") {
      return NextResponse.json(
        { error: "You can only review a completed job" },
        { status: 409 },
      );
    }
    if (result.kind === "no_accepted_quote") {
      return NextResponse.json(
        { error: "No accepted quote found for this job" },
        { status: 409 },
      );
    }
    if (result.kind === "already_reviewed") {
      return NextResponse.json(
        { error: "You have already reviewed this job" },
        { status: 409 },
      );
    }

    return NextResponse.json(result.review, { status: 201 });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError) {
      // P2002 = unique constraint violation. The @@unique([jobId, authorId])
      // guard on Review fires when two parallel POSTs race past the
      // pre-check (Postgres default READ COMMITTED doesn't serialize).
      // Treat as "already reviewed" rather than a 500.
      if (err.code === "P2002") {
        return NextResponse.json(
          { error: "You have already reviewed this job" },
          { status: 409 },
        );
      }
      console.error("create review error", err);
    }
    return NextResponse.json(
      { error: "Failed to create review" },
      { status: 500 },
    );
  }
}