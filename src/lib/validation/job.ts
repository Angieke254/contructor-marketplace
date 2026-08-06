import { z } from "zod";

// Form-level: every field arrives as a string (or empty string) from the inputs.
// We refine the date constraint, then `.transform()` to the clean shape the
// API/Prisma actually consumes (numbers and Date objects).

const createJobInputSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(3, "Title must be at least 3 characters")
      .max(120, "Title must be 120 characters or fewer"),
    description: z
      .string()
      .trim()
      .min(10, "Description must be at least 10 characters")
      .max(2000, "Description must be 2000 characters or fewer"),
    // The form sends budget as a number from <input type="number">. Empty
    // string when the user clears the field.
    budget: z.union([
      z.literal(""),
      z.coerce
        .number({ message: "Budget must be a number" })
        .positive("Budget must be greater than 0")
        .max(10_000_000, "Budget must be 10,000,000 or less"),
    ]),
    location: z
      .string()
      .trim()
      .min(1, "Location is required")
      .max(120, "Location must be 120 characters or fewer"),
    // Optional ISO date string (yyyy-mm-dd) from react-day-picker.
    // Missing key, null, or empty string all mean "no deadline set".
    deadline: z
      .union([
        z.null(),
        z.literal(""),
        z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid date"),
      ])
      .optional(),
  })
  .refine(
    (d) => {
      if (!d.deadline) return true;
      const parsed = new Date(`${d.deadline}T23:59:59`);
      if (!Number.isFinite(parsed.getTime())) return false;
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      return parsed >= today;
    },
    { message: "Deadline must be in the future", path: ["deadline"] },
  );

// Output type: clean data the API/Prisma can consume directly.
export const createJobSchema = createJobInputSchema.transform((data) => {
  const deadlineDate = data.deadline ? new Date(`${data.deadline}T23:59:59`) : null;
  return {
    title: data.title,
    description: data.description,
    budget: data.budget === "" ? null : (data.budget as number),
    location: data.location,
    deadline: deadlineDate && Number.isFinite(deadlineDate.getTime()) ? deadlineDate : null,
  };
});

export type CreateJobInput = z.input<typeof createJobInputSchema>;
export type CreateJobOutput = z.output<typeof createJobSchema>;
