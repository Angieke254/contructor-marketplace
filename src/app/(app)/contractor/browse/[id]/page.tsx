import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { format } from "date-fns";
import { JobStatus, Role } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma, getJobSummaryForRender } from "@/lib/db";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { QuoteStatusBadge } from "@/components/ui/QuoteStatusBadge";
import { Rating } from "@/components/ui/Rating";
import { QuoteForm } from "@/components/contractor/QuoteForm";

type Params = { params: { id: string } };

export async function generateMetadata({ params }: Params) {
  // Uses the cached summary helper so metadata + page share one DB hit
  // per render via React.cache. We only read `.title` here.
  const job = await getJobSummaryForRender(params.id);
  return {
    title: job ? `${job.title} — Contractor Marketplace` : "Job — Contractor Marketplace",
  };
}

export default async function ContractorJobDetailPage({ params }: Params) {
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (session.user.role !== Role.CONTRACTOR) redirect("/forbidden");

  const job = await getJobSummaryForRender(params.id);

  if (!job) notFound();

  // Has the contractor already submitted a quote on this job?
  const existingQuote = await prisma.quote.findFirst({
    where: { jobId: job.id, contractorId: session.user.id },
    select: {
      id: true,
      amount: true,
      message: true,
      status: true,
      createdAt: true,
    },
  });

  // Aggregate rating for the *viewing* contractor. Surfaced only when there
  // is at least one review — empty state is shown by the Rating component.
  const myRating = await prisma.review.aggregate({
    where: { targetId: session.user.id },
    _avg: { rating: true },
    _count: { _all: true },
  });

  const isOpen = job.status === JobStatus.OPEN;

  return (
    <div className="space-y-4">
      <Link
        href="/contractor/browse"
        className="inline-flex items-center gap-1 text-sm text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
      >
        <span aria-hidden>←</span> Back to open jobs
      </Link>

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0 flex-1 space-y-1">
              <CardTitle className="text-2xl">{job.title}</CardTitle>
              <CardDescription>
                Posted {format(job.createdAt, "PPP")} ·{" "}
                {job._count.quotes === 0
                  ? "No quotes yet"
                  : `${job._count.quotes} quote${job._count.quotes === 1 ? "" : "s"} received`}
              </CardDescription>
            </div>
            <StatusBadge status={job.status} className="text-sm" />
          </div>
        </CardHeader>

        <CardContent className="space-y-6">
          <dl className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Field label="Client budget" value={`KSh ${job.budget.toLocaleString()}`} />
            <Field label="Location" value={job.location} />
            <Field
              label="Deadline"
              value={job.deadline ? format(job.deadline, "PPP") : "No deadline set"}
            />
          </dl>

          <section className="space-y-2">
            <h2 className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
              Description
            </h2>
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
              {job.description}
            </p>
          </section>

          <section className="rounded-md border border-zinc-200 bg-zinc-50 p-4 dark:border-zinc-800 dark:bg-zinc-900/50">
            {existingQuote ? (
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                    Your quote
                  </p>
                  <div className="flex items-center gap-2">
                    {myRating._count._all > 0 ? (
                      <Rating
                        avg={myRating._avg.rating ?? 0}
                        count={myRating._count._all}
                      />
                    ) : null}
                    <QuoteStatusBadge status={existingQuote.status} />
                  </div>
                </div>
                <p className="text-sm text-zinc-700 dark:text-zinc-300">
                  Amount:{" "}
                  <span className="font-medium">
                    KSh {existingQuote.amount.toLocaleString()}
                  </span>
                </p>
                {existingQuote.message ? (
                  <p className="whitespace-pre-wrap text-sm text-zinc-600 dark:text-zinc-400">
                    {existingQuote.message}
                  </p>
                ) : null}
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  Submitted {format(existingQuote.createdAt, "PPP")}
                </p>
              </div>
            ) : isOpen ? (
              <div className="space-y-3">
                <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                  Submit a quote
                </p>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  The client will see your name, amount, and message. They can
                  accept or reject it; once accepted, the job is locked.
                </p>
                <QuoteForm jobId={job.id} />
              </div>
            ) : (
              <p className="text-sm text-zinc-500 dark:text-zinc-400">
                This job is no longer accepting quotes.
              </p>
            )}
          </section>
        </CardContent>
      </Card>
    </div>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="space-y-1">
      <dt className="text-xs font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
        {label}
      </dt>
      <dd className="text-sm font-medium text-zinc-900 dark:text-zinc-100">{value}</dd>
    </div>
  );
}
