"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { onboardingSchema, type OnboardingInput } from "@/lib/validation/onboarding";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import { useToast } from "@/components/ui/Toast";

// Two-step flow:
//   1. Role pick (CLIENT vs CONTRACTOR)
//   2. If CONTRACTOR: trade + location + hourly rate fields appear
// Submission POSTs to /api/onboarding; on success router.refresh()
// so middleware re-evaluates and lets the user into /dashboard.
export function OnboardingForm() {
  const router = useRouter();
  const { update } = useSession();
  const toast = useToast();
  const [chosen, setChosen] = useState<"CLIENT" | "CONTRACTOR" | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<OnboardingInput>({
    resolver: zodResolver(onboardingSchema),
    defaultValues: { role: undefined, trade: "", location: "", hourlyRate: "" },
  });

  async function onSubmit(values: OnboardingInput) {
    const payload: OnboardingInput = {
      role: values.role,
      ...(values.role === "CONTRACTOR" && {
        trade: values.trade,
        location: values.location,
        hourlyRate: values.hourlyRate,
      }),
    };

    const res = await fetch("/api/onboarding", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      toast.error(data.error ?? "Failed to save role");
      return;
    }

    toast.success(
      values.role === "CONTRACTOR"
        ? "Welcome aboard — your contractor profile is live."
        : "You're set up as a client.",
    );
    // Trigger NextAuth's update() — re-runs the jwt callback, which
    // re-reads role from the DB. Without this the JWT still says
    // role=null and middleware keeps redirecting to /onboarding.
    await update();
    router.refresh();
    router.push("/dashboard");
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6" noValidate>
      <fieldset className="space-y-3">
        <legend className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
          I want to&hellip;
        </legend>

        <RoleCard
          selected={chosen === "CLIENT"}
          onSelect={() => setChosen("CLIENT")}
          title="Hire a contractor"
          subtitle="Post jobs, review quotes, and pay through M-Pesa."
          icon="🛠️"
        />

        <RoleCard
          selected={chosen === "CONTRACTOR"}
          onSelect={() => setChosen("CONTRACTOR")}
          title="Find work"
          subtitle="Browse open jobs and send quotes to clients."
          icon="💼"
        />

        {/* Hidden input so react-hook-form + zod see the role value. */}
        <input
          type="hidden"
          {...register("role", {
            validate: () =>
              chosen !== null || "Please pick a role to continue",
          })}
          value={chosen ?? ""}
          readOnly
        />
        {errors.role ? (
          <p className="text-sm text-red-600">{errors.role.message}</p>
        ) : null}
      </fieldset>

      {chosen === "CONTRACTOR" ? (
        <div className="space-y-4 rounded-lg border border-zinc-200 bg-zinc-50 p-4 dark:border-zinc-800 dark:bg-zinc-900/40">
          <p className="text-sm font-medium text-zinc-800 dark:text-zinc-200">
            Tell clients about your work
          </p>

          <div className="space-y-1.5">
            <Label htmlFor="trade">Primary trade</Label>
            <Input
              id="trade"
              placeholder="e.g. Plumber, Electrician, Mason"
              {...register("trade")}
            />
            {errors.trade ? (
              <p className="text-sm text-red-600">{errors.trade.message}</p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="location">Service area</Label>
            <Input
              id="location"
              placeholder="e.g. Nairobi, Mombasa, Kisumu"
              {...register("location")}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="hourlyRate">Hourly rate (KES)</Label>
            <Input
              id="hourlyRate"
              type="number"
              step="50"
              min="0"
              placeholder="e.g. 1500"
              {...register("hourlyRate")}
            />
          </div>
        </div>
      ) : null}

      <Button
        type="submit"
        className="w-full"
        isLoading={isSubmitting}
        disabled={chosen === null}
      >
        Continue
      </Button>
    </form>
  );
}

function RoleCard({
  selected,
  onSelect,
  title,
  subtitle,
  icon,
}: {
  selected: boolean;
  onSelect: () => void;
  title: string;
  subtitle: string;
  icon: string;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className={
        "flex w-full items-start gap-3 rounded-lg border p-4 text-left transition-colors " +
        (selected
          ? "border-emerald-600 bg-emerald-50 dark:border-emerald-500 dark:bg-emerald-900/50"
          : "border-zinc-200 bg-white hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-950 dark:hover:bg-zinc-900")
      }
    >
      <span aria-hidden className="text-2xl">
        {icon}
      </span>
      <span className="flex-1">
        <span className="block font-medium text-zinc-900 dark:text-zinc-100">
          {title}
        </span>
        <span className="block text-sm text-zinc-500 dark:text-zinc-400">
          {subtitle}
        </span>
      </span>
      <span
        aria-hidden
        className={
          "mt-1 inline-block h-4 w-4 shrink-0 rounded-full border-2 " +
          (selected
            ? "border-emerald-600 bg-emerald-600"
            : "border-zinc-300 dark:border-zinc-700")
        }
      />
    </button>
  );
}
