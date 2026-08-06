import { z } from "zod";

// Form-level schema for submitting a review on a COMPLETED job.
// Mirrors the input/output split pattern used in src/lib/validation/quote.ts
// and src/lib/validation/job.ts: every field arrives as a string from the
// form, and we .transform() to the clean shape the API/Prisma consumes.

const createReviewInputSchema = z.object({
  // jobId is appended by the page; it's a cuid from the URL param.
  jobId: z.string().min(1, "Missing job id"),
  // The form sends rating as a number from <input type="number">; the
  // field is empty string when the user clears it. Coerce to a number,
  // then constrain to an integer between 1 and 5 via .pipe().
  rating: z
    .union([
      z.literal(""),
      z.coerce.number({ message: "Rating must be a number" }),
    ])
    .pipe(
      z
        .number()
        .int("Rating must be a whole number")
        .min(1, "Rating must be at least 1")
        .max(5, "Rating must be at most 5"),
    ),
  // Optional free-text comment from the client. Empty string is treated
  // as "no comment". Trimmed so leading/trailing whitespace doesn't
  // affect the persisted length.
  comment: z
    .string()
    .trim()
    .max(1000, "Comment must be 1000 characters or fewer")
    .optional()
    .or(z.literal("")),
});

export const createReviewSchema = createReviewInputSchema.transform((data) => ({
  jobId: data.jobId,
  rating: data.rating, // already a number after the .pipe()
  comment: data.comment && data.comment.length > 0 ? data.comment : null,
}));

export type CreateReviewInput = z.input<typeof createReviewInputSchema>;
export type CreateReviewOutput = z.output<typeof createReviewSchema>;