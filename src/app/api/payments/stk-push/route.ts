import { NextResponse } from "next/server";
import { Prisma, JobStatus, PaymentStatus, Role } from "@prisma/client";
import { auth } from "@/lib/auth";
import { requireActiveUserInRoute } from "@/lib/auth-route";
import { prisma } from "@/lib/db";
import { stkPushSchema } from "@/lib/validation/payment";
import { normalizeKenyanPhone, stkPush } from "@/lib/mpesa";

// POST /api/payments/stk-push
//
// Body: { jobId, phone }
// Auth: active client only, and only the job's owner.
//
// Race-fix ordering (HIGH-3):
//   1. Validate input + normalize the phone (fail fast on bad input).
//   2. Verify the job exists, is IN_PROGRESS, and the caller owns it.
//   3. Re-check there's no SUCCESS payment yet (cheap DB read).
//   4. Call Daraja (slow network call OUTSIDE the transaction).
//   5. In a single short transaction: re-check for in-flight PENDING,
//      insert the Payment row. The partial unique index
//      `one_pending_payment_per_job` catches the parallel-request race
//      with a P2002 → mapped to 409.
//
// We move the network call outside the transaction so the row-level lock
// isn't held during the HTTP round trip. The unique index is what stops
// the race; the in-tx re-check is belt-and-braces for clearer errors.
export async function POST(req: Request) {
  const session = await auth();
  const r = await requireActiveUserInRoute(session);
  if (!r.ok) return r.response;
  if (r.session.user.role !== Role.CLIENT) {
    return NextResponse.json({ error: "Only clients can pay" }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = stkPushSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", issues: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const { jobId, phone } = parsed.data;

  // Normalize the phone first so we fail fast on bad input before hitting the DB.
  let normalizedPhone: string;
  try {
    normalizedPhone = normalizeKenyanPhone(phone);
  } catch (err) {
    // The error message here is from normalizeKenyanPhone and is a static
    // string — safe to surface to the client.
    const message = err instanceof Error ? err.message : "Invalid phone number";
    return NextResponse.json({ error: message }, { status: 400 });
  }

  // Pre-flight: job must exist, be owned by the caller, be IN_PROGRESS,
  // and have no SUCCESS payment yet. Doing these reads outside the
  // transaction is fine — the partial unique index catches the race on
  // the final insert.
  const job = await prisma.job.findUnique({
    where: { id: jobId },
    select: {
      id: true,
      status: true,
      clientId: true,
      title: true,
      quotes: {
        where: { status: "ACCEPTED" },
        orderBy: { updatedAt: "desc" },
        take: 1,
        select: { id: true, amount: true },
      },
      payments: {
        where: { status: PaymentStatus.SUCCESS },
        take: 1,
        select: { id: true },
      },
    },
  });

  if (!job) {
    return NextResponse.json({ error: "Job not found" }, { status: 404 });
  }
  if (job.clientId !== r.session.user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  if (job.status !== JobStatus.IN_PROGRESS) {
    return NextResponse.json(
      { error: "This job is not in progress" },
      { status: 409 },
    );
  }

  const acceptedQuote = job.quotes[0];
  if (!acceptedQuote) {
    // Defensive: status says IN_PROGRESS but no accepted quote found.
    return NextResponse.json(
      { error: "No accepted quote found for this job" },
      { status: 409 },
    );
  }

  if (job.payments.length > 0) {
    return NextResponse.json(
      { error: "This job has already been paid" },
      { status: 409 },
    );
  }

  // If a previous STK push is still PENDING (user clicked twice, or the
  // first request never reached Daraja), refuse before another STK prompt
  // goes to the phone. The partial unique index would catch this on
  // insert anyway, but failing here gives a clearer 409 + checkoutRequestId
  // for the UI to surface.
  const pendingPayment = await prisma.payment.findFirst({
    where: { jobId: job.id, status: PaymentStatus.PENDING },
    select: { id: true, checkoutRequestId: true, createdAt: true },
  });
  if (pendingPayment) {
    return NextResponse.json(
      {
        error: "A payment is already in progress for this job",
        checkoutRequestId: pendingPayment.checkoutRequestId,
      },
      { status: 409 },
    );
  }

  // Call Daraja. Network / config errors land here — sanitize before
  // surfacing (MED-9): don't leak ENOTFOUND, ECONNREFUSED, upstream body.
  let result;
  try {
    result = await stkPush({
      phone: normalizedPhone,
      amount: acceptedQuote.amount,
      accountRef: `Job${job.id.slice(-6)}`,
      transactionDesc: "Job payment",
    });
  } catch (err) {
    // Internal log keeps the full error; the response is a generic 502.
    console.error("stkPush threw:", err);
    return NextResponse.json(
      { error: "Payment provider unavailable, please retry" },
      { status: 502 },
    );
  }

  if (!result.ok) {
    // Daraja rejected. Pass through the numeric `code` (safe — it's a
    // short identifier), but strip the verbose description unless we
    // know what it is. Without an allow-list, we send a generic 502 and
    // log the full detail server-side.
    console.warn("stkPush rejected by Daraja:", {
      code: result.code,
      description: result.description,
      message: result.message,
    });
    return NextResponse.json(
      {
        error: "Daraja rejected the request",
        ...(result.code ? { code: result.code } : {}),
      },
      { status: 502 },
    );
  }

  // Persist the Payment row inside a transaction. The partial unique
  // index `one_pending_payment_per_job` is the authoritative race guard:
  // if two parallel requests both got past the pre-flight checks AND
  // both successfully called Daraja, only one INSERT wins.
  try {
    const payment = await prisma.$transaction(async (tx) => {
      // Re-check inside the transaction: cheaper than a row lock, gives
      // a better error than P2002 in the common double-click case.
      const existingPending = await tx.payment.findFirst({
        where: { jobId: job.id, status: PaymentStatus.PENDING },
        select: { id: true, checkoutRequestId: true },
      });
      if (existingPending) {
        // Throw a sentinel — outer catch maps to 409.
        throw new PendingPaymentExistsError(
          existingPending.checkoutRequestId ?? null,
        );
      }
      return tx.payment.create({
        data: {
          jobId: job.id,
          clientId: r.session.user.id,
          phone: normalizedPhone,
          amount: acceptedQuote.amount,
          checkoutRequestId: result.checkoutRequestId,
          status: PaymentStatus.PENDING,
        },
        select: { id: true, checkoutRequestId: true },
      });
    });

    return NextResponse.json(
      {
        paymentId: payment.id,
        checkoutRequestId: payment.checkoutRequestId,
        amount: acceptedQuote.amount,
        message: result.customerMessage,
      },
      { status: 201 },
    );
  } catch (err) {
    if (err instanceof PendingPaymentExistsError) {
      return NextResponse.json(
        {
          error: "A payment is already in progress for this job",
          checkoutRequestId: err.checkoutRequestId,
        },
        { status: 409 },
      );
    }
    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === "P2002"
    ) {
      // Partial unique index caught the race.
      const existing = await prisma.payment.findFirst({
        where: { jobId: job.id, status: PaymentStatus.PENDING },
        select: { checkoutRequestId: true },
      });
      return NextResponse.json(
        {
          error: "A payment is already in progress for this job",
          checkoutRequestId: existing?.checkoutRequestId ?? null,
        },
        { status: 409 },
      );
    }
    console.error("payment.create failed:", err);
    return NextResponse.json(
      { error: "Failed to start payment" },
      { status: 500 },
    );
  }
}

/**
 * Sentinel error used to bubble a "another payment already in flight"
 * out of the $transaction closure. Prisma treats thrown errors as
 * rollback signals, so this is the idiomatic way to return early from
 * inside the closure without creating a partial Payment row.
 */
class PendingPaymentExistsError extends Error {
  constructor(public readonly checkoutRequestId: string | null) {
    super("pending payment exists");
    this.name = "PendingPaymentExistsError";
  }
}