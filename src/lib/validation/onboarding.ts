import { z } from "zod";

// We accept hourlyRate as a string from the form (empty allowed,
// digits allowed) and parse it into a number inside /api/onboarding.
// Doing the parse server-side avoids the zod input-vs-output type
// drama that react-hook-form's resolver hates.
export const onboardingSchema = z
  .object({
    role: z.enum(["CLIENT", "CONTRACTOR"]),
    trade: z.string().trim().max(80).optional(),
    location: z.string().trim().max(120).optional(),
    hourlyRate: z.string().max(20).optional(),
  })
  .refine(
    (v) =>
      v.role !== "CONTRACTOR" ||
      (typeof v.trade === "string" && v.trade.length > 0),
    { message: "Trade is required for contractors", path: ["trade"] },
  );

export type OnboardingInput = z.infer<typeof onboardingSchema>;
