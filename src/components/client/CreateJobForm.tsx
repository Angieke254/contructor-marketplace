"use client";

import * as React from "react";
import { useState } from "react";
import { useForm, FormProvider } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { z } from "zod";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import { useToast } from "@/components/ui/Toast";
import { DatePickerField } from "@/components/client/DatePickerField";
import { createJobSchema } from "@/lib/validation/job";

// useForm tracks values in their *transformed* (output) shape, but the form
// itself reads/writes the *input* shape (e.g. amount is a string from the
// <input>). zodResolver turns input into output, and useForm keeps both
// views in sync via the three-generic form below.
type FormInput = z.input<typeof createJobSchema>;
type FormOutput = z.output<typeof createJobSchema>;

export function CreateJobForm() {
  const router = useRouter();
  const toast = useToast();
  const [serverError, setServerError] = useState<string | null>(null);

  const methods = useForm<FormInput, unknown, FormOutput>({
    resolver: zodResolver(createJobSchema),
    defaultValues: {
      title: "",
      description: "",
      budget: "",
      location: "",
      deadline: "",
    },
  });

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = methods;

  async function onSubmit(values: FormOutput) {
    setServerError(null);

    const res = await fetch("/api/jobs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    });

    if (!res.ok) {
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      const msg = data.error ?? "Failed to create job";
      setServerError(msg);
      toast.error(msg);
      return;
    }

    const created = (await res.json()) as { id: string };
    toast.success("Job posted. Contractors can now submit quotes.");
    router.push(`/client/jobs/${created.id}`);
    router.refresh();
  }

  return (
    <FormProvider {...methods}>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
        {serverError ? (
          <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300">
            {serverError}
          </p>
        ) : null}

        <div className="space-y-1.5">
          <Label htmlFor="title">Title</Label>
          <Input id="title" placeholder="e.g. Build a wooden deck" {...register("title")} />
          {errors.title ? <p className="text-sm text-red-600">{errors.title.message}</p> : null}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="description">Description</Label>
          <textarea
            id="description"
            rows={5}
            placeholder="Describe the scope, materials, and any constraints."
            className={
              "block w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 " +
              "placeholder:text-zinc-400 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500 " +
              "disabled:cursor-not-allowed disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:placeholder:text-zinc-500"
            }
            {...register("description")}
          />
          {errors.description ? (
            <p className="text-sm text-red-600">{errors.description.message}</p>
          ) : null}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="budget">Budget (KSh)</Label>
            <Input
              id="budget"
              type="number"
              min={0}
              step={100}
              placeholder="e.g. 50000"
              {...register("budget")}
            />
            {errors.budget ? <p className="text-sm text-red-600">{errors.budget.message}</p> : null}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="location">Location</Label>
            <Input id="location" placeholder="e.g. Nairobi" {...register("location")} />
            {errors.location ? (
              <p className="text-sm text-red-600">{errors.location.message}</p>
            ) : null}
          </div>
        </div>

        <DatePickerField
          name="deadline"
          label="Deadline (optional)"
          hint="Pick a date in the future. Leave blank if you don't have a target date yet."
        />

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-end">
          <Link
            href="/client/jobs"
            className="inline-flex h-10 items-center justify-center rounded-md px-4 text-sm font-medium text-zinc-700 hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-zinc-800"
          >
            Cancel
          </Link>
          <Button type="submit" isLoading={isSubmitting}>
            Post job
          </Button>
        </div>
      </form>
    </FormProvider>
  );
}
