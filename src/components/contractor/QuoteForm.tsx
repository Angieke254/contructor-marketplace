"use client";

import * as React from "react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { z } from "zod";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import { useToast } from "@/components/ui/Toast";
import { createQuoteSchema } from "@/lib/validation/quote";

// useForm tracks values in their *transformed* (output) shape, but the form
// itself needs to read the *input* shape — that's what zodResolver turns
// the input into the output, and useForm keeps both views in sync.
type FormInput = z.input<typeof createQuoteSchema>;
type FormOutput = z.output<typeof createQuoteSchema>;

export function QuoteForm({ jobId }: { jobId: string }) {
  const router = useRouter();
  const toast = useToast();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormInput, unknown, FormOutput>({
    resolver: zodResolver(createQuoteSchema),
    defaultValues: { jobId, amount: "", message: "" },
  });

  async function onSubmit(values: FormOutput) {
    setServerError(null);

    const res = await fetch("/api/quotes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    });

    if (!res.ok) {
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      const msg = data.error ?? "Failed to submit quote";
      setServerError(msg);
      toast.error(msg);
      return;
    }

    toast.success("Quote submitted. The client can now accept or reject it.");
    // Re-render the server component so the "Your quote" panel appears
    // in place of the form.
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
      {serverError ? (
        <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300">
          {serverError}
        </p>
      ) : null}

      {/* Hidden field so RHF submits the jobId alongside amount/message. */}
      <input type="hidden" {...register("jobId")} />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="space-y-1.5 sm:col-span-1">
          <Label htmlFor="amount">Your quote (KSh)</Label>
          <Input
            id="amount"
            type="number"
            min={0}
            step={100}
            placeholder="e.g. 45000"
            {...register("amount")}
          />
          {errors.amount ? (
            <p className="text-sm text-red-600">{errors.amount.message}</p>
          ) : null}
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="message">Message (optional)</Label>
        <textarea
          id="message"
          rows={4}
          placeholder="Briefly explain your approach, timeline, and why you're a good fit."
          className={
            "block w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 " +
            "placeholder:text-zinc-400 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500 " +
            "disabled:cursor-not-allowed disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:placeholder:text-zinc-500"
          }
          {...register("message")}
        />
        {errors.message ? (
          <p className="text-sm text-red-600">{errors.message.message}</p>
        ) : null}
      </div>

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-end">
        <Link
          href="/contractor/browse"
          className="inline-flex h-10 items-center justify-center rounded-md px-4 text-sm font-medium text-zinc-700 hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-zinc-800"
        >
          Cancel
        </Link>
        <Button type="submit" isLoading={isSubmitting}>
          Submit quote
        </Button>
      </div>
    </form>
  );
}
