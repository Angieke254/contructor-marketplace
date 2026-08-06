import { NextResponse } from "next/server";
import { contactSchema } from "@/lib/validation/contact";

// POST /api/contact — receive a public contact-form submission.
//
// Behavior today: validate input, log to stdout. Wire to Resend /
// Nodemailer / a Slack webhook later by replacing the console.log +
// returning the same shape.
//
// Why no auth? The contact form is public; the "spam shield" is a
// honeypot field validated by the schema. If abuse becomes a problem,
// layer rate-limiting on this route.

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = contactSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", issues: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const { subject, message, company } = parsed.data;
  // `name` and `email` are intentionally NOT used here — they're
  // captured by validation but never logged. PII goes to a dedicated
  // store (Resend / Nodemailer / Slack webhook) with explicit retention,
  // not to application stdout. If/when the send wiring lands, restore
  // them as args to the send call.

  // Honeypot trip — silently ack so bots don't learn the field exists.
  if (company.length > 0) {
    return NextResponse.json({ ok: true, note: "received" }, { status: 200 });
  }

  // Stub: real send wiring goes here. Persist the full payload to a
  // dedicated PII store (Resend / Nodemailer / Slack webhook) with
  // explicit retention — never to application logs. Logs see only
  // lengths + a server-generated correlation id so we can join back to
  // the PII store without shipping cleartext PII into stdout / log
  // aggregators.
  console.log(
    JSON.stringify({
      type: "contact_submission",
      ts: new Date().toISOString(),
      subjectLength: subject.length,
      messageLength: message.length,
      correlationId: crypto.randomUUID(),
    }),
  );

  return NextResponse.json({ ok: true }, { status: 201 });
}
