import { z } from "zod";

// Form-level schema for submitting a quote on a job.
// Mirrors createJobSchema: every field arrives as a string from the form, and
// we transform to the clean shape the API/Prisma consumes (numbers, trimmed
// strings, null for empty optional fields).
const createQuoteInputSchema = z.object({
  // jobId is appended by the page; it's a cuid from the URL param.
  jobId: z.string().min(1, "Missing job id"),
  // The form sends amount as a number from <input type="number">; empty
  // string when the user clears the field.
  amount: z.union([
    z.literal(""),
    z.coerce
      .number({ message: "Amount must be a number" })
      .positive("Amount must be greater than 0")
      .max(10_000_000, "Amount must be 10,000,000 or less"),
  ]),
  // Optional message from the contractor explaining the quote.
  // Empty string is treated as "no message".
  message: z
    .string()
    .trim()
    .max(500, "Message must be 500 characters or fewer")
    .optional()
    .or(z.literal("")),
});

export const createQuoteSchema = createQuoteInputSchema.transform((data) => ({
  jobId: data.jobId,
  amount: data.amount === "" ? null : (data.amount as number),
  message: data.message && data.message.length > 0 ? data.message : null,
}));

export type CreateQuoteInput = z.input<typeof createQuoteInputSchema>;
export type CreateQuoteOutput = z.output<typeof createQuoteSchema>;

// Accepting a quote only needs the quote id (URL param), but the route still
// parses the body in case we add a confirmation message in future. For now
// it accepts an empty object.
export const acceptQuoteSchema = z
  .object({
    // Reserved for future fields (e.g. client confirmation message).
  })
  .strict();

export type AcceptQuoteInput = z.infer<typeof acceptQuoteSchema>;
