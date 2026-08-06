import { NextResponse } from "next/server";
import { JobStatus, Prisma, PaymentStatus, QuoteStatus, Role } from "@prisma/client";
import { auth } from "@/lib/auth";
import { requireActiveUserInRoute } from "@/lib/auth-route";
import { prisma } from "@/lib/db";

// POST /api/jobs/[id]/complete — mark an in-progress job as completed.
//
// Guards (each returns a specific HTTP code + reason in the body):
//   - 401 unauthenticated
//   - 403 caller is not a CLIENT, or caller does not own the job
//   - 404 job does not exist
//   - 409 job is not IN_PROGRESS (covers already-COMPLETED)
//   - 409 no ACCEPTED quote on the job (defensive — IN_PROGRESS implies one)
//   - 409 no SUCCESS Payment on the job (escrow rule: no completion until paid)
//
// We wrap the read + checks + update in a single $transaction so a duplicate
// concurrent request from the same client (e.g. two tabs) can't slip past the
// status check and produce two completions. Same defensive pattern used in
// src/app/api/quotes/[id]/accept/route.ts.
export async function POST(
  _req: Request,
  { params }: { params: { id: string } },
) {
  const session = await auth();
  const r = await requireActiveUserInRoute(session);
  if (!r.ok) return r.response;
  if (r.session.user.role !== Role.CLIENT) {
    return NextResponse.json(
      { error: "Only clients can mark jobs complete" },
      { status: 403 },
    );
  }

  const jobId = params.id;

  try {
    const result = await prisma.$transaction(async (tx) => {
      const job = await tx.job.findUnique({
        where: { id: jobId },
        select: { id: true, clientId: true, status: true },
      });

      if (!job) return { kind: "not_found" as const };
      if (job.clientId !== r.session.user.id) return { kind: "forbidden" as const };
      if (job.status !== JobStatus.IN_PROGRESS) return { kind: "wrong_status" as const };

      const acceptedQuote = await tx.quote.findFirst({
        where: { jobId, status: QuoteStatus.ACCEPTED },
        select: { id: true },
      });
      if (!acceptedQuote) return { kind: "no_accepted_quote" as const };

      const successfulPayment = await tx.payment.findFirst({
        where: { jobId, status: PaymentStatus.SUCCESS },
        select: { id: true },
      });
      if (!successfulPayment) return { kind: "no_successful_payment" as const };

      const updated = await tx.job.update({
        where: { id: jobId },
        data: { status: JobStatus.COMPLETED },
        select: { id: true, status: true, updatedAt: true },
      });

      return { kind: "ok" as const, job: updated };
    });

    if (result.kind === "not_found") {
      return NextResponse.json({ error: "Job not found" }, { status: 404 });
    }
    if (result.kind === "forbidden") {
      return NextResponse.json(
        { error: "You can only complete your own jobs" },
        { status: 403 },
      );
    }
    if (result.kind === "wrong_status") {
      return NextResponse.json(
        { error: "This job is not in progress" },
        { status: 409 },
      );
    }
    if (result.kind === "no_accepted_quote") {
      return NextResponse.json(
        { error: "No accepted quote found for this job" },
        { status: 409 },
      );
    }
    if (result.kind === "no_successful_payment") {
      return NextResponse.json(
        { error: "This job has not been paid yet" },
        { status: 409 },
      );
    }

    return NextResponse.json(result.job, { status: 200 });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError) {
      console.error("complete job error", err);
    }
    return NextResponse.json(
      { error: "Failed to complete job" },
      { status: 500 },
    );
  }
}