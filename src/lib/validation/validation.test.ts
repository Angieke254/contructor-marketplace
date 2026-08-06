import { describe, expect, it } from "vitest";
import { Role } from "@prisma/client";
import { loginSchema, registerSchema } from "./auth";
import { createJobSchema } from "./job";
import { createQuoteSchema } from "./quote";
import { createReviewSchema } from "./review";
import { stkPushSchema } from "./payment";
import { onboardingSchema } from "./onboarding";

describe("loginSchema", () => {
  it("rejects missing email or password", () => {
    expect(loginSchema.safeParse({ email: "", password: "" }).success).toBe(false);
    expect(loginSchema.safeParse({ email: "a@b.co", password: "" }).success).toBe(false);
  });
  it("accepts a valid email + non-empty password", () => {
    expect(loginSchema.safeParse({ email: "a@b.co", password: "x" }).success).toBe(true);
  });
});

describe("registerSchema", () => {
  const base = {
    name: "Alice",
    email: "alice@example.com",
    password: "password123",
    confirmPassword: "password123",
    role: Role.CLIENT,
  };

  it("rejects mismatched passwords", () => {
    const r = registerSchema.safeParse({ ...base, confirmPassword: "different" });
    expect(r.success).toBe(false);
    if (!r.success) {
      expect(r.error.issues.some((i) => i.path[0] === "confirmPassword")).toBe(true);
    }
  });

  it("rejects contractor without a trade", () => {
    const r = registerSchema.safeParse({
      ...base,
      role: Role.CONTRACTOR,
      trade: "",
    });
    expect(r.success).toBe(false);
  });

  it("lowercases the email on output", () => {
    const r = registerSchema.safeParse({ ...base, email: "Alice@Example.COM" });
    expect(r.success).toBe(true);
    if (r.success) expect(r.data.email).toBe("alice@example.com");
  });

  it("rejects short password", () => {
    const r = registerSchema.safeParse({ ...base, password: "short", confirmPassword: "short" });
    expect(r.success).toBe(false);
  });
});

describe("createJobSchema", () => {
  const good = {
    title: "Build a deck",
    description: "10m x 5m hardwood deck on the back of the house",
    budget: 50000,
    location: "Nairobi",
  };

  it("accepts a well-formed job", () => {
    const r = createJobSchema.safeParse(good);
    expect(r.success).toBe(true);
  });

  it("treats empty budget as null", () => {
    const r = createJobSchema.safeParse({ ...good, budget: "" });
    expect(r.success).toBe(true);
    if (r.success) expect(r.data.budget).toBeNull();
  });

  it("rejects budgets that aren't positive", () => {
    expect(createJobSchema.safeParse({ ...good, budget: 0 }).success).toBe(false);
    expect(createJobSchema.safeParse({ ...good, budget: -1 }).success).toBe(false);
  });

  it("rejects past deadlines", () => {
    const r = createJobSchema.safeParse({ ...good, deadline: "2000-01-01" });
    expect(r.success).toBe(false);
  });
});

describe("createQuoteSchema", () => {
  it("treats empty amount as null", () => {
    const r = createQuoteSchema.safeParse({ jobId: "j1", amount: "", message: "" });
    expect(r.success).toBe(true);
    if (r.success) expect(r.data.amount).toBeNull();
  });
  it("coerces numeric strings", () => {
    const r = createQuoteSchema.safeParse({ jobId: "j1", amount: "45000", message: "ok" });
    expect(r.success).toBe(true);
    if (r.success) expect(r.data.amount).toBe(45000);
  });
  it("rejects non-positive amounts", () => {
    expect(createQuoteSchema.safeParse({ jobId: "j1", amount: 0 }).success).toBe(false);
  });
});

describe("createReviewSchema", () => {
  it("accepts ratings 1-5", () => {
    for (const rating of [1, 2, 3, 4, 5]) {
      const r = createReviewSchema.safeParse({ jobId: "j1", rating, comment: "" });
      expect(r.success).toBe(true);
    }
  });
  it("rejects ratings outside 1-5", () => {
    expect(createReviewSchema.safeParse({ jobId: "j1", rating: 0 }).success).toBe(false);
    expect(createReviewSchema.safeParse({ jobId: "j1", rating: 6 }).success).toBe(false);
  });
  it("treats empty comment as null", () => {
    const r = createReviewSchema.safeParse({ jobId: "j1", rating: 5, comment: "" });
    expect(r.success).toBe(true);
    if (r.success) expect(r.data.comment).toBeNull();
  });
});

describe("stkPushSchema", () => {
  it("requires jobId and phone", () => {
    expect(stkPushSchema.safeParse({ jobId: "", phone: "" }).success).toBe(false);
  });
  it("accepts a phone-looking string (we don't normalize here)", () => {
    const r = stkPushSchema.safeParse({ jobId: "j1", phone: "0712345678" });
    expect(r.success).toBe(true);
  });
});

describe("onboardingSchema", () => {
  it("requires a trade for contractors", () => {
    const r = onboardingSchema.safeParse({ role: "CONTRACTOR", trade: "" });
    expect(r.success).toBe(false);
  });
  it("accepts CLIENT with no extra fields", () => {
    const r = onboardingSchema.safeParse({ role: "CLIENT" });
    expect(r.success).toBe(true);
  });
  it("accepts CONTRACTOR with trade", () => {
    const r = onboardingSchema.safeParse({
      role: "CONTRACTOR",
      trade: "Carpentry",
      location: "Nairobi",
      hourlyRate: "1500",
    });
    expect(r.success).toBe(true);
  });
});