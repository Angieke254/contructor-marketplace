import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { PaymentStatus } from "@prisma/client";
import { prisma } from "@/lib/db";

// POST /api/payments/callback
//
// Daraja posts the STK Push result here. The shape is:
//
//   {
//     Body: {
//       stkCallback: {
//         MerchantRequestID,
//         CheckoutRequestID,
//         ResultCode,   // 0 = success
//         ResultDesc,
//         CallbackMetadata?: { Item: [{ Name, Value }, ...] }
//       }
//     }
//   }
//
// The route is unauthenticated by design (Daraja doesn't have our session
// cookie). We identify the payment by CheckoutRequestID. Idempotent: if
// the row is already in a terminal state, we just acknowledge.
//
// Security: when DARAJA_CALLBACK_SECRET is set, we require the request to
// carry X-Daraja-Signature: hex(HMAC_SHA256(secret, raw_body)). This stops
// an attacker who guesses our callback URL from posting fake SUCCESS
// payloads and flipping Payment rows. The check is skipped in dev when
// the secret is unset, so local smoke tests in docs/smoke-test-quotes.md
// still work without extra setup.
export async function POST(req: Request) {
  // Read the raw body once: HMAC verification needs the exact bytes
  // Daraja sent (a re-stringified JSON would differ in whitespace/key
  // order and fail the signature check).
  const raw = await req.text();

  const signatureCheck = verifyDarajaSignature(req, raw);
  if (!signatureCheck.ok) {
    console.warn("Daraja callback: signature check failed", signatureCheck.reason);
    // Production secret-unset is a deploy misconfiguration, not a
    // transient signing error — 503 so the operator notices quickly.
    // A bad signature from a configured Daraja, however, is something
    // we want Daraja to stop retrying on (it won't get better), so
    // we acknowledge with 200 and skip mutating any rows.
    const isMisconfig =
      signatureCheck.reason === "DARAJA_CALLBACK_SECRET not configured";
    return NextResponse.json(
      { ok: false, error: signatureCheck.reason },
      { status: isMisconfig ? 503 : 200 },
    );
  }

  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    // Daraja retries on non-2xx. Return 200 with a parsing hint so it stops
    // hammering us, but log so we can investigate.
    console.warn("Daraja callback: invalid JSON");
    return NextResponse.json({ ok: true, note: "invalid json" });
  }

  const result = parseCallbackBody(body);
  if (!result) {
    console.warn("Daraja callback: unrecognized body", body);
    return NextResponse.json({ ok: true, note: "unrecognized body" });
  }

  const { checkoutRequestId, resultCode, resultDesc, mpesaRef } = result;
  // resultDesc is logged on failure paths via parseCallbackBody's tolerance;
  // it is intentionally not persisted here but kept in the parse for future use.
  void resultDesc;

  // findUnique is now safe because Payment.checkoutRequestId is @unique.
  // If Daraja ever returns a colliding id (collision, retried test
  // fixture, or the race-fix PENDING-uniqueness going sideways), Postgres
  // will refuse the second insert and only one row exists to settle.
  const payment = await prisma.payment.findUnique({
    where: { checkoutRequestId },
    select: { id: true, status: true },
  });

  if (!payment) {
    // Could be a stale callback for a payment we never created, or a
    // duplicate from a different env. Log + 200 so Daraja stops retrying.
    console.warn("Daraja callback: unknown CheckoutRequestID", checkoutRequestId);
    return NextResponse.json({ ok: true, note: "unknown payment" });
  }

  // Idempotency: if the row is already terminal, no-op.
  if (payment.status === PaymentStatus.SUCCESS || payment.status === PaymentStatus.FAILED) {
    return NextResponse.json({ ok: true, note: "already settled" });
  }

  const newStatus = resultCode === 0 ? PaymentStatus.SUCCESS : PaymentStatus.FAILED;
  await prisma.payment.update({
    where: { id: payment.id },
    data: {
      status: newStatus,
      mpesaRef: mpesaRef ?? null,
    },
  });

  return NextResponse.json({ ok: true });
}

type ParsedCallback = {
  checkoutRequestId: string;
  resultCode: number;
  resultDesc: string;
  mpesaRef?: string;
};

/**
 * Tolerant parser for the Daraja callback envelope. Returns null if the
 * shape is unrecognizable rather than throwing — Daraja retries on errors
 * and we don't want to spam the logs.
 */
function parseCallbackBody(body: unknown): ParsedCallback | null {
  if (!body || typeof body !== "object") return null;
  const b = body as { Body?: unknown; stkCallback?: unknown };
  const stkCallback =
    (b.Body && typeof b.Body === "object" && (b.Body as { stkCallback?: unknown }).stkCallback) ||
    b.stkCallback;
  if (!stkCallback || typeof stkCallback !== "object") return null;

  const c = stkCallback as {
    CheckoutRequestID?: unknown;
    ResultCode?: unknown;
    ResultDesc?: unknown;
    CallbackMetadata?: { Item?: Array<{ Name?: string; Value?: unknown }> };
  };

  if (typeof c.CheckoutRequestID !== "string") return null;
  if (typeof c.ResultCode !== "number") return null;

  const mpesaRef = c.CallbackMetadata?.Item?.find(
    (i) => i?.Name === "MpesaReceiptNumber" && typeof i.Value === "string",
  )?.Value as string | undefined;

  return {
    checkoutRequestId: c.CheckoutRequestID,
    resultCode: c.ResultCode,
    resultDesc: typeof c.ResultDesc === "string" ? c.ResultDesc : "",
    mpesaRef,
  };
}

// ---------- Signature verification ----------

type SigCheck = { ok: true } | { ok: false; reason: string };

/**
 * Verify the Daraja callback signature.
 *
 * - If DARAJA_CALLBACK_SECRET is set: require header
 *   `X-Daraja-Signature` whose value is hex(HMAC_SHA256(secret, raw_body)).
 *   Use a constant-time compare to avoid timing leaks.
 * - If DARAJA_CALLBACK_SECRET is unset:
 *     - In production: FAIL CLOSED. An unauthenticated callback against
 *       a public-facing URL is a real attack surface (anyone could forge
 *       a SUCCESS payload and flip Payment rows to settle a job they
 *       didn't pay for). Fail closed here, log loudly, and return a
 *       503 so deploys that miss this env var are caught immediately.
 *     - In non-production: skip verification so the smoke test in
 *       docs/smoke-test-quotes.md keeps working.
 */
function verifyDarajaSignature(req: Request, rawBody: string): SigCheck {
  const secret = process.env.DARAJA_CALLBACK_SECRET;
  if (!secret) {
    if (process.env.NODE_ENV === "production") {
      console.error(
        "Daraja callback: DARAJA_CALLBACK_SECRET is unset in production — " +
          "rejecting request. Set the env var to a shared secret and " +
          "configure Daraja to send X-Daraja-Signature.",
      );
      return { ok: false, reason: "DARAJA_CALLBACK_SECRET not configured" };
    }
    return { ok: true };
  }

  const provided = req.headers.get("x-daraja-signature");
  if (!provided) return { ok: false, reason: "missing X-Daraja-Signature header" };

  const expected = crypto
    .createHmac("sha256", secret)
    .update(rawBody, "utf8")
    .digest("hex");

  // Constant-time compare; reject if lengths differ (timingSafeEqual throws).
  const a = Buffer.from(provided, "hex");
  const b = Buffer.from(expected, "hex");
  if (a.length !== b.length) return { ok: false, reason: "signature length mismatch" };
  const matches = crypto.timingSafeEqual(a, b);
  if (!matches) return { ok: false, reason: "signature mismatch" };

  return { ok: true };
}