import type { Metadata } from "next";
import Link from "next/link";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/Card";

export const metadata: Metadata = { title: "About — Contractor Marketplace" };

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:py-16">
      <header className="space-y-3">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          About Contractor Marketplace
        </h1>
        <p className="text-lg text-zinc-600 dark:text-zinc-400">
          A focused marketplace that connects clients with vetted construction
          contractors and handles payment through M-Pesa.
        </p>
      </header>

      <section className="mt-10 grid gap-4 sm:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">For clients</CardTitle>
            <CardDescription>Post jobs, review quotes.</CardDescription>
          </CardHeader>
          <CardContent className="text-sm text-zinc-600 dark:text-zinc-400">
            Describe the work, set a budget, and receive structured quotes
            from contractors in your area. Accept the quote that fits, and
            pay only when you mark the job complete.
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">For contractors</CardTitle>
            <CardDescription>Find work, grow your reputation.</CardDescription>
          </CardHeader>
          <CardContent className="text-sm text-zinc-600 dark:text-zinc-400">
            Browse open jobs in your trade, send quotes, and build a public
            profile. Reviews from completed jobs feed a rating that surfaces
            alongside your bids.
          </CardContent>
        </Card>
      </section>

      <section className="mt-10 space-y-4 text-zinc-700 dark:text-zinc-300">
        <h2 className="text-xl font-semibold">How it works</h2>
        <ol className="list-decimal space-y-3 pl-6 text-sm">
          <li>
            <strong>Client posts a job</strong> — title, description,
            budget, location, optional deadline.
          </li>
          <li>
            <strong>Contractors quote</strong> — any logged-in contractor
            can submit a price and a short message.
          </li>
          <li>
            <strong>Client accepts one</strong> — every other pending quote
            is automatically rejected and the job is locked to the accepted
            contractor.
          </li>
          <li>
            <strong>Payment</strong> — the client pays via M-Pesa STK
            Push; funds sit with the platform until the job is complete.
          </li>
          <li>
            <strong>Completion + review</strong> — once the work is done,
            the client marks the job complete and leaves a review.
          </li>
        </ol>
      </section>

      <section className="mt-10 rounded-md border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-950">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold">Have a question?</h2>
            <p className="text-sm text-zinc-500 dark:text-zinc-400">
              We read every message — usually within a day.
            </p>
          </div>
          <Link
            href="/contact"
            className="inline-flex h-10 items-center justify-center rounded-md bg-emerald-600 px-4 text-sm font-medium text-white hover:bg-emerald-700"
          >
            Contact us
          </Link>
        </div>
      </section>
    </div>
  );
}
