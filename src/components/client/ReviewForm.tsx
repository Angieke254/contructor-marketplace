"use client";

import * as React from "react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { z } from "zod";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import { useToast } from "@/components/ui/Toast";
import { createReviewSchema } from "@/lib/validation/review";

// Mirrors the QuoteForm pattern: useForm tracks values in their *transformed*
// (output) shape, but the form itself reads the *input* shape — that's what
// zodResolver turns the input into the output, and useForm keeps both views
// in sync.
type FormInput = z.input<typeof createReviewSchema>;
type FormOutput = z.output<typeof createReviewSchema>;

export function ReviewForm({ jobId }: { jobId: string }) {
  const router = useRouter();
  const toast = useToast();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormInput, unknown, FormOutput>({
    resolver: zodResolver(createReviewSchema),
    defaultValues: { jobId, rating: "", comment: "" },
  });

  async function onSubmit(values: FormOutput) {
    setServerError(null);

    const res = await fetch("/api/reviews", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    });

    if (!res.ok) {
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      const msg = data.error ?? "Failed to submit review";
      setServerError(msg);
      toast.error(msg);
      return;
    }

    toast.success("Review submitted. Thanks for the feedback!");
    // Re-render so the page replaces the form with the read-only review block.
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
      {serverError ? (
        <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300">
          {serverError}
        </p>
      ) : null}

      {/* Hidden field so RHF submits the jobId alongside rating/comment. */}
      <input type="hidden" {...register("jobId")} />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="space-y-1.5 sm:col-span-1">
          <Label htmlFor="rating">Rating (1–5)</Label>
          <Input
            id="rating"
            type="number"
            min={1}
            max={5}
            step={1}
            placeholder="e.g. 5"
            {...register("rating")}
          />
          {errors.rating ? (
            <p className="text-sm text-red-600">{errors.rating.message}</p>
          ) : null}
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="comment">Comment (optional)</Label>
        <textarea
          id="comment"
          rows={4}
          maxLength={1000}
          placeholder="How did the contractor do? Anything you'd want the next client to know?"
          className={
            "block w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 " +
            "placeholder:text-zinc-400 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500 " +
            "disabled:cursor-not-allowed disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:placeholder:text-zinc-500"
          }
          {...register("comment")}
        />
        {errors.comment ? (
          <p className="text-sm text-red-600">{errors.comment.message}</p>
        ) : null}
      </div>

      <div className="flex justify-end">
        <Button type="submit" isLoading={isSubmitting}>
          Submit review
        </Button>
      </div>
    </form>
  );
}