import { z } from "zod";

// STK Push request body. `phone` accepts the human-friendly forms (07XX, +2547XX);
// the API route normalizes to 2547XXXXXXXX before calling Daraja.
export const stkPushSchema = z.object({
  jobId: z.string().min(1, "Missing job id"),
  // Free-form phone; we normalize+validate inside the route via
  // normalizeKenyanPhone so the error message is specific.
  phone: z.string().trim().min(8, "Phone is required").max(20),
});

export type StkPushInput = z.infer<typeof stkPushSchema>;
