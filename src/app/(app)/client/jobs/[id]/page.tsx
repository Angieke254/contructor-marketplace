import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { format } from "date-fns";
import { JobStatus, PaymentStatus, Role } from "@prisma/client";
import { auth } from "@/lib/auth";
import { getJobForRender, getJobTitleForRender, prisma } from "@/lib/db";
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
import { AcceptQuoteButton } from "@/components/client/AcceptQuoteButton";
import { PayButton } from "@/components/client/PayButton";
import { MarkCompleteButton } from "@/components/client/MarkCompleteButton";
import { ReviewForm } from "@/components/client/ReviewForm";

type Params = { params: { id: string } };

export async function generateMetadata({ params }: Params) {
  const job = await getJobTitleForRender(params.id);
  return { title: job ? `${job.title} — Contractor Marketplace` : "Job — Contractor Marketplace" };
}

export default async function JobDetailPage({ params }: Params) {
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (session.user.role !== Role.CLIENT) redirect("/forbidden");

  const job = await getJobForRender(params.id);

  if (!job) notFound();
  if (job.clientId !== session.user.id) redirect("/forbidden");

  const acceptedQuote = job.quotes.find((q) => q.status === "ACCEPTED");
  const successfulPayment = job.payments.find((p) => p.status === PaymentStatus.SUCCESS);
  const pendingPayment = job.payments.find((p) => p.status === PaymentStatus.PENDING);
  const failedPayment = job.payments.find((p) => p.status === PaymentStatus.FAILED);

  // Run the three follow-up reads in parallel — they touch different
  // tables and have no read-after-write dependency on each other.
  // The two conditional branches use the actual Prisma return type so that
  // type inference works through Promise.all — writing `Promise.resolve([])`
  // would widen to `never[]` and erase pastReviews' element type.
  const pastReviewsFallback: Array<{
    id: string;
    rating: number;
    comment: string | null;
    createdAt: Date;
    author: { name: string | null };
  }> = [];
  const [contractorAggregate, myReview, pastReviews] = await Promise.all([
    // Aggregate rating for the accepted contractor. Drives the "Payment" header
    // chip and the "Past reviews" section below.
    acceptedQuote
      ? prisma.review.aggregate({
          where: { targetId: acceptedQuote.contractorId },
          _avg: { rating: true },
          _count: { _all: true },
        })
      : Promise.resolve(null),
    // Has the calling client already left a review on this job? Drives the
    // read-only vs form branch in the Reviews section.
    prisma.review.findFirst({
      where: { jobId: job.id, authorId: session.user.id },
      select: { id: true, rating: true, comment: true, createdAt: true },
    }),
    // Past reviews of the accepted contractor (most recent first). Hidden
    // when there's no accepted contractor yet.
    acceptedQuote
      ? prisma.review.findMany({
          where: { targetId: acceptedQuote.contractorId },
          orderBy: { createdAt: "desc" },
          take: 10,
          select: {
            id: true,
            rating: true,
            comment: true,
            createdAt: true,
            author: { select: { name: true } },
          },
        })
      : Promise.resolve(pastReviewsFallback),
  ]);

  const showRatingChip =
    contractorAggregate !== null && contractorAggregate._count._all > 0;

  return (
    <div className="space-y-4">
      <Link
        href="/client/jobs"
        className="inline-flex items-center gap-1 text-sm text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
      >
        <span aria-hidden>←</span> Back to my jobs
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
            <Field label="Budget" value={`KSh ${job.budget.toLocaleString()}`} />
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
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                Quotes
              </p>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                {job._count.quotes === 0
                  ? "No quotes yet"
                  : `${job._count.quotes} quote${job._count.quotes === 1 ? "" : "s"} received`}
              </p>
            </div>

            {job.quotes.length === 0 ? (
              <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">
                No contractors have submitted quotes yet.
              </p>
            ) : (
              <ul className="mt-3 divide-y divide-zinc-200 dark:divide-zinc-800">
                {job.quotes.map((quote) => {
                  const canAccept =
                    job.status === JobStatus.OPEN && quote.status === "PENDING";
                  return (
                    <li
                      key={quote.id}
                      className="flex flex-wrap items-start justify-between gap-3 py-3 first:pt-0 last:pb-0"
                    >
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-medium text-zinc-900 dark:text-zinc-100">
                            {quote.contractor.name}
                          </p>
                          <QuoteStatusBadge status={quote.status} />
                        </div>
                        <p className="text-sm text-zinc-700 dark:text-zinc-300">
                          KSh {quote.amount.toLocaleString()}
                        </p>
                        {quote.message ? (
                          <p className="whitespace-pre-wrap text-sm text-zinc-600 dark:text-zinc-400">
                            {quote.message}
                          </p>
                        ) : null}
                        <p className="text-xs text-zinc-500 dark:text-zinc-400">
                          Submitted {format(quote.createdAt, "PPP")}
                        </p>
                      </div>
                      {canAccept ? (
                        <div className="shrink-0">
                          <AcceptQuoteButton quoteId={quote.id} />
                        </div>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          {job.status === JobStatus.IN_PROGRESS || successfulPayment ? (
            <section className="rounded-md border border-zinc-200 bg-zinc-50 p-4 dark:border-zinc-800 dark:bg-zinc-900/50">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                    Payment
                  </p>
                  <div className="flex items-center gap-3">
                    {showRatingChip ? (
                      <Rating
                        avg={contractorAggregate!._avg.rating ?? 0}
                        count={contractorAggregate!._count._all}
                      />
                    ) : null}
                    {successfulPayment ? (
                      <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300">
                        Paid
                      </span>
                    ) : null}
                  </div>
                </div>

                {successfulPayment ? (
                  <div className="space-y-1 text-sm text-zinc-700 dark:text-zinc-300">
                    <p>
                      Paid KSh {successfulPayment.amount.toLocaleString()} on{" "}
                      {format(successfulPayment.createdAt, "PPP")}.
                    </p>
                    {successfulPayment.mpesaRef ? (
                      <p className="text-xs text-zinc-500 dark:text-zinc-400">
                        M-Pesa receipt: {successfulPayment.mpesaRef}
                      </p>
                    ) : null}
                    {/* Mark complete: only when paid + accepted + not already
                        completed. The API re-checks these rules. */}
                    {acceptedQuote && job.status === JobStatus.IN_PROGRESS ? (
                      <div className="pt-2">
                        <MarkCompleteButton jobId={job.id} />
                      </div>
                    ) : null}
                  </div>
                ) : acceptedQuote ? (
                  <div className="space-y-3">
                    <p className="text-sm text-zinc-700 dark:text-zinc-300">
                      Accepted quote: KSh {acceptedQuote.amount.toLocaleString()}.
                    </p>
                    {pendingPayment ? (
                      <p className="text-sm text-amber-700 dark:text-amber-300">
                        A payment is in progress. Complete the prompt on your phone, then
                        refresh this page.
                      </p>
                    ) : failedPayment ? (
                      <p className="text-sm text-red-700 dark:text-red-300">
                        The last payment attempt failed. Try again below.
                      </p>
                    ) : null}
                    <PayButton
                      jobId={job.id}
                      amount={acceptedQuote.amount}
                      defaultPhone={job.client.phone}
                    />
                  </div>
                ) : null}
              </div>
            </section>
          ) : null}

          {/* Reviews: only once the job is COMPLETED. Either a read-only
              block (already reviewed) or a fresh form. */}
          {job.status === JobStatus.COMPLETED ? (
            <section className="rounded-md border border-zinc-200 bg-zinc-50 p-4 dark:border-zinc-800 dark:bg-zinc-900/50">
              <div className="space-y-3">
                <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                  Your review
                </p>
                {myReview ? (
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <span aria-hidden className="text-amber-500">★</span>
                      <span className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                        {myReview.rating}/5
                      </span>
                    </div>
                    {myReview.comment ? (
                      <p className="whitespace-pre-wrap text-sm text-zinc-700 dark:text-zinc-300">
                        {myReview.comment}
                      </p>
                    ) : null}
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">
                      Submitted {format(myReview.createdAt, "PPP")}
                    </p>
                  </div>
                ) : (
                  <ReviewForm jobId={job.id} />
                )}
              </div>
            </section>
          ) : null}

          {/* Past reviews of the accepted contractor — trust signal on the
              page where the client decides whether to accept. */}
          {acceptedQuote && pastReviews.length > 0 ? (
            <section className="rounded-md border border-zinc-200 bg-zinc-50 p-4 dark:border-zinc-800 dark:bg-zinc-900/50">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                    Past reviews for {acceptedQuote.contractor.name}
                  </p>
                  {showRatingChip ? (
                    <Rating
                      avg={contractorAggregate!._avg.rating ?? 0}
                      count={contractorAggregate!._count._all}
                    />
                  ) : null}
                </div>
                <ul className="space-y-3">
                  {pastReviews.map((r) => (
                    <li
                      key={r.id}
                      className="border-t border-zinc-200 pt-3 first:border-t-0 first:pt-0 dark:border-zinc-800"
                    >
                      <div className="flex flex-wrap items-center gap-2 text-sm">
                        <span aria-hidden className="text-amber-500">★</span>
                        <span className="font-medium text-zinc-900 dark:text-zinc-100">
                          {r.rating}/5
                        </span>
                        <span className="text-zinc-500 dark:text-zinc-400">
                          · {r.author.name}
                        </span>
                        <span className="text-xs text-zinc-400 dark:text-zinc-500">
                          · {format(r.createdAt, "PPP")}
                        </span>
                      </div>
                      {r.comment ? (
                        <p className="mt-1 whitespace-pre-wrap text-sm text-zinc-700 dark:text-zinc-300">
                          {r.comment}
                        </p>
                      ) : null}
                    </li>
                  ))}
                </ul>
              </div>
            </section>
          ) : null}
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