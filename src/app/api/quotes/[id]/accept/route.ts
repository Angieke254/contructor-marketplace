import { NextResponse } from "next/server";
import { Prisma, QuoteStatus, Role, JobStatus } from "@prisma/client";
import { auth } from "@/lib/auth";
import { requireActiveUserInRoute } from "@/lib/auth-route";
import { prisma } from "@/lib/db";

// POST /api/quotes/[id]/accept — accept a quote on the caller's job.
// Inside a single transaction:
//   1. Re-read the quote (must be PENDING and belong to caller's job).
//   2. Re-read the job (must be OPEN).
//   3. Set this quote to ACCEPTED.
//   4. Set all other PENDING quotes for the same job to REJECTED.
//   5. Set the job to IN_PROGRESS.
export async function POST(
  _req: Request,
  { params }: { params: { id: string } },
) {
  const session = await auth();
  const r = await requireActiveUserInRoute(session);
  if (!r.ok) return r.response;
  if (r.session.user.role !== Role.CLIENT) {
    return NextResponse.json(
      { error: "Only clients can accept quotes" },
      { status: 403 },
    );
  }

  const quoteId = params.id;

  try {
    const result = await prisma.$transaction(async (tx) => {
      // Fetch the quote with its job in a single query.
      const quote = await tx.quote.findUnique({
        where: { id: quoteId },
        select: {
          id: true,
          jobId: true,
          status: true,
          job: {
            select: { id: true, clientId: true, status: true },
          },
        },
      });

      if (!quote) {
        return { kind: "not_found" as const };
      }
      if (quote.job.clientId !== r.session.user.id) {
        return { kind: "forbidden" as const };
      }
      if (quote.job.status !== JobStatus.OPEN) {
        return { kind: "job_not_open" as const };
      }
      if (quote.status !== QuoteStatus.PENDING) {
        return { kind: "quote_not_pending" as const };
      }

      // Accept this quote.
      const accepted = await tx.quote.update({
        where: { id: quoteId },
        data: { status: QuoteStatus.ACCEPTED },
        select: {
          id: true,
          amount: true,
          message: true,
          status: true,
          createdAt: true,
          contractor: { select: { id: true, name: true } },
        },
      });

      // Reject every other PENDING quote on this job.
      await tx.quote.updateMany({
        where: {
          jobId: quote.jobId,
          id: { not: quoteId },
          status: QuoteStatus.PENDING,
        },
        data: { status: QuoteStatus.REJECTED },
      });

      // Lock the job into IN_PROGRESS.
      const job = await tx.job.update({
        where: { id: quote.jobId },
        data: { status: JobStatus.IN_PROGRESS },
        select: { id: true, status: true, updatedAt: true },
      });

      return { kind: "ok" as const, accepted, job };
    });

    if (result.kind === "not_found") {
      return NextResponse.json({ error: "Quote not found" }, { status: 404 });
    }
    if (result.kind === "forbidden") {
      return NextResponse.json(
        { error: "You can only accept quotes on your own jobs" },
        { status: 403 },
      );
    }
    if (result.kind === "job_not_open") {
      return NextResponse.json(
        { error: "This job is no longer open" },
        { status: 409 },
      );
    }
    if (result.kind === "quote_not_pending") {
      return NextResponse.json(
        { error: "This quote is no longer pending" },
        { status: 409 },
      );
    }

    return NextResponse.json(result, { status: 200 });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError) {
      console.error("accept quote error", err);
    }
    return NextResponse.json(
      { error: "Failed to accept quote" },
      { status: 500 },
    );
  }
}
