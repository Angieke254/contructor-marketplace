"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { signIn } from "next-auth/react";
import { Role } from "@prisma/client";
import { z } from "zod";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { Label } from "@/components/ui/Label";

const inputSchema = z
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
  .refine((d) => d.password === d.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  })
  .refine((d) => d.role !== Role.CONTRACTOR || (d.trade && d.trade.length > 0), {
    message: "Trade is required for contractor accounts",
    path: ["trade"],
  })
  .refine(
    (d) => {
      if (!d.hourlyRate) return true;
      const n = Number(d.hourlyRate);
      return Number.isFinite(n) && n > 0 && n <= 100000;
    },
    { message: "Hourly rate must be a positive number up to 100,000", path: ["hourlyRate"] },
  );

type FormValues = z.input<typeof inputSchema>;

export function RegisterForm() {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(inputSchema),
    defaultValues: {
      name: "",
      email: "",
      password: "",
      confirmPassword: "",
      role: Role.CLIENT,
      phone: "",
      trade: "",
      location: "",
      hourlyRate: "",
    },
  });

  const role = watch("role");

  async function onSubmit(values: FormValues) {
    setServerError(null);
    // Normalize: empty strings to null, lowercase email, coerce hourlyRate to number.
    const payload = {
      name: values.name,
      email: values.email.toLowerCase(),
      password: values.password,
      role: values.role,
      phone: values.phone && values.phone.length > 0 ? values.phone : null,
      trade: values.trade && values.trade.length > 0 ? values.trade : null,
      location: values.location && values.location.length > 0 ? values.location : null,
      hourlyRate:
        values.hourlyRate && values.hourlyRate.length > 0 ? Number(values.hourlyRate) : null,
    };

    const res = await fetch("/api/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      setServerError(data.error ?? "Registration failed");
      return;
    }

    // Auto sign-in after successful registration.
    const signInRes = await signIn("credentials", {
      email: values.email.toLowerCase(),
      password: values.password,
      redirect: false,
    });
    if (signInRes?.error) {
      router.push("/login");
      return;
    }
    router.push("/dashboard");
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
      {serverError ? (
        <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300">
          {serverError}
        </p>
      ) : null}

      <div className="space-y-1.5">
        <Label htmlFor="name">Full name</Label>
        <Input id="name" autoComplete="name" {...register("name")} />
        {errors.name ? <p className="text-sm text-red-600">{errors.name.message}</p> : null}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="email">Email</Label>
        <Input id="email" type="email" autoComplete="email" {...register("email")} />
        {errors.email ? <p className="text-sm text-red-600">{errors.email.message}</p> : null}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="password">Password</Label>
          <PasswordInput
            id="password"
            autoComplete="new-password"
            {...register("password")}
          />
          {errors.password ? <p className="text-sm text-red-600">{errors.password.message}</p> : null}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="confirmPassword">Confirm password</Label>
          <PasswordInput
            id="confirmPassword"
            autoComplete="new-password"
            {...register("confirmPassword")}
          />
          {errors.confirmPassword ? (
            <p className="text-sm text-red-600">{errors.confirmPassword.message}</p>
          ) : null}
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="phone">Phone (optional, for M-Pesa payouts)</Label>
        <Input id="phone" type="tel" autoComplete="tel" placeholder="+2547XXXXXXXX" {...register("phone")} />
        {errors.phone ? <p className="text-sm text-red-600">{errors.phone.message}</p> : null}
      </div>

      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">I am a…</legend>
        <div className="grid grid-cols-2 gap-3">
          <label className="flex cursor-pointer items-center gap-2 rounded-md border border-zinc-300 p-3 text-sm hover:bg-zinc-50 dark:border-zinc-700 dark:hover:bg-zinc-800">
            <input type="radio" value={Role.CLIENT} {...register("role")} />
            <span>
              <span className="block font-medium">Client</span>
              <span className="block text-xs text-zinc-500">I want to hire contractors</span>
            </span>
          </label>
          <label className="flex cursor-pointer items-center gap-2 rounded-md border border-zinc-300 p-3 text-sm hover:bg-zinc-50 dark:border-zinc-700 dark:hover:bg-zinc-800">
            <input type="radio" value={Role.CONTRACTOR} {...register("role")} />
            <span>
              <span className="block font-medium">Contractor</span>
              <span className="block text-xs text-zinc-500">I want to find work</span>
            </span>
          </label>
        </div>
      </fieldset>

      {role === Role.CONTRACTOR ? (
        <div className="space-y-4 rounded-md border border-zinc-200 p-4 dark:border-zinc-800">
          <p className="text-sm font-medium">Contractor details</p>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="trade">Trade</Label>
              <Input id="trade" placeholder="e.g. Electrician" {...register("trade")} />
              {errors.trade ? <p className="text-sm text-red-600">{errors.trade.message}</p> : null}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="location">Location</Label>
              <Input id="location" placeholder="e.g. Nairobi" {...register("location")} />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="hourlyRate">Hourly rate (KSh)</Label>
            <Input
              id="hourlyRate"
              type="number"
              min={0}
              step={50}
              placeholder="e.g. 1500"
              {...register("hourlyRate")}
            />
          </div>
        </div>
      ) : null}

      <Button type="submit" className="w-full" isLoading={isSubmitting}>
        Create account
      </Button>

      <p className="text-center text-sm text-zinc-500">
        Already have an account?{" "}
        <Link href="/login" className="font-medium text-emerald-600 hover:underline">
          Log in
        </Link>
      </p>
    </form>
  );
}
