import { z } from "zod";

// Form-level input for the public contact form. Strings come in from the
// form; we trim + length-check, then transform to the clean shape the API
// consumes.
//
// `company` is a *honeypot*: hidden from humans, autofill-friendly to bots.
// We deliberately do NOT reject it via zod (that would expose the field's
// name in the validation error and teach bots to skip it). The API route
// inspects `company` after validation passes and silently 200s bot
// submissions to avoid leaking field names.
export const contactInputSchema = z.object({
  name: z.string().trim().min(2, "Name is required").max(80),
  email: z.string().trim().email("Enter a valid email").max(120),
  subject: z.string().trim().min(3, "Subject is required").max(120),
  message: z
    .string()
    .trim()
    .min(10, "Tell us a little more (10+ characters)")
    .max(2000, "Message must be 2000 characters or fewer"),
  // Accept any string here; the API will treat a non-empty value as spam.
  company: z.string().max(200).optional().default(""),
});

export const contactSchema = contactInputSchema.transform((data) => ({
  name: data.name,
  email: data.email.toLowerCase(),
  subject: data.subject,
  message: data.message,
  company: data.company ?? "",
}));

export type ContactInput = z.input<typeof contactInputSchema>;
export type ContactOutput = z.output<typeof contactSchema>;
