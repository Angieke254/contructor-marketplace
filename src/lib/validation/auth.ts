import { z } from "zod";
import { Role } from "@prisma/client";

export const loginSchema = z.object({
  email: z.string().email("Enter a valid email"),
  password: z.string().min(1, "Password is required"),
});

export type LoginInput = z.infer<typeof loginSchema>;

// Form-level: everything that comes out of an <input> is a string.
const registerInputSchema = z
  .object({
    name: z.string().min(2, "Name must be at least 2 characters").max(80),
    email: z.string().email("Enter a valid email"),
    password: z.string().min(8, "Password must be at least 8 characters").max(128),
    confirmPassword: z.string(),
    role: z.enum([Role.CLIENT, Role.CONTRACTOR]),
    phone: z.string().optional().default(""),
    trade: z.string().optional().default(""),
    location: z.string().optional().default(""),
    hourlyRate: z.string().optional().default(""),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  })
  .refine((data) => data.role !== Role.CONTRACTOR || (data.trade && data.trade.length > 0), {
    message: "Trade is required for contractor accounts",
    path: ["trade"],
  })
  .refine(
    (data) => {
      if (!data.hourlyRate) return true;
      const n = Number(data.hourlyRate);
      return Number.isFinite(n) && n > 0 && n <= 100000;
    },
    { message: "Hourly rate must be a positive number up to 100,000", path: ["hourlyRate"] },
  );

// Parsed/normalized output that the API actually consumes.
export const registerSchema = registerInputSchema.transform((data) => ({
  name: data.name,
  email: data.email.toLowerCase(),
  password: data.password,
  role: data.role,
  phone: data.phone && data.phone.length > 0 ? data.phone : null,
  trade: data.trade && data.trade.length > 0 ? data.trade : null,
  location: data.location && data.location.length > 0 ? data.location : null,
  hourlyRate: data.hourlyRate && data.hourlyRate.length > 0 ? Number(data.hourlyRate) : null,
}));

export type RegisterInput = z.input<typeof registerInputSchema>;
export type RegisterOutput = z.output<typeof registerSchema>;
