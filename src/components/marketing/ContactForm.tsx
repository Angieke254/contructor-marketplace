"use client";

import * as React from "react";
import { useState } from "react";
import { useForm, FormProvider } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import { contactSchema } from "@/lib/validation/contact";

type FormInput = z.input<typeof contactSchema>;
type FormOutput = z.output<typeof contactSchema>;

export function ContactForm() {
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const methods = useForm<FormInput, unknown, FormOutput>({
    resolver: zodResolver(contactSchema),
    defaultValues: {
      name: "",
      email: "",
      subject: "",
      message: "",
      company: "",
    },
  });

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = methods;

  async function onSubmit(values: FormOutput) {
    setServerError(null);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as {
          error?: string;
          issues?: { fieldErrors?: Record<string, string[]> };
        };
        const msg =
          data?.issues?.fieldErrors?.message?.[0] ??
          data.error ??
          "Failed to send message";
        setServerError(msg);
        return;
      }
      setSubmitted(true);
    } catch {
      setServerError("Network error — please try again.");
    }
  }

  if (submitted) {
    return (
      <div className="rounded-md border border-emerald-200 bg-emerald-50 p-6 dark:border-emerald-800 dark:bg-emerald-900/40">
        <h2 className="text-base font-semibold text-emerald-900 dark:text-emerald-200">
          Message sent
        </h2>
        <p className="mt-1 text-sm text-emerald-800/80 dark:text-emerald-300/80">
          Thanks for reaching out — we&apos;ll get back to you soon.
        </p>
      </div>
    );
  }

  return (
    <FormProvider {...methods}>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
        {serverError ? (
          <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300">
            {serverError}
          </p>
        ) : null}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="name">Name</Label>
            <Input id="name" autoComplete="name" {...register("name")} />
            {errors.name ? (
              <p className="text-sm text-red-600">{errors.name.message}</p>
            ) : null}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              {...register("email")}
            />
            {errors.email ? (
              <p className="text-sm text-red-600">{errors.email.message}</p>
            ) : null}
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="subject">Subject</Label>
          <Input
            id="subject"
            placeholder="What is this about?"
            {...register("subject")}
          />
          {errors.subject ? (
            <p className="text-sm text-red-600">{errors.subject.message}</p>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="message">Message</Label>
          <textarea
            id="message"
            rows={6}
            placeholder="Tell us what you need..."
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

        {/* Honeypot: hidden from humans, autofill-friendly to bots. The
            server-side schema rejects anything non-empty here and silently
            200s, so bots get no feedback that the field exists. */}
        <div aria-hidden="true" className="hidden">
          <label htmlFor="company">Company</label>
          <input
            id="company"
            type="text"
            tabIndex={-1}
            autoComplete="off"
            {...register("company")}
          />
        </div>

        <div className="flex justify-end">
          <Button type="submit" isLoading={isSubmitting}>
            Send message
          </Button>
        </div>
      </form>
    </FormProvider>
  );
}
