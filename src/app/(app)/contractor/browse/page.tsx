import Link from "next/link";
import { redirect } from "next/navigation";
import { format } from "date-fns";
import { JobStatus, Role } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/StatusBadge";

export const metadata = { title: "Browse jobs — Contractor Marketplace" };

// Shared Tailwind classes for a primary "call to action" link styled like a
// button. Mirrors the Button component's `primary` variant.
const PRIMARY_LINK_CLASS =
  "inline-flex items-center justify-center rounded-md font-medium h-9 px-3 text-sm " +
  "bg-emerald-600 text-white hover:bg-emerald-700 focus-visible:outline-none " +
  "focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2";

export default async function BrowseJobsPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (session.user.role !== Role.CONTRACTOR) redirect("/forbidden");

  // Pull the set of job ids the current contractor has already quoted on,
  // so we can mark them as "Already quoted" in the list.
  const myQuotes = await prisma.quote.findMany({
    where: { contractorId: session.user.id },
    select: { jobId: true, status: true },
  });
  const myJobIds = new Set(myQuotes.map((q) => q.jobId));

  // Open jobs, newest first. We also load the count of quotes per job for
  // context (does this job have 0 or 5 competing bids?).
  const jobs = await prisma.job.findMany({
    where: { status: JobStatus.OPEN },
    orderBy: { createdAt: "desc" },
    take: 50,
    select: {
      id: true,
      title: true,
      description: true,
      budget: true,
      location: true,
      deadline: true,
      createdAt: true,
      _count: { select: { quotes: true } },
    },
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle>Browse open jobs</CardTitle>
        <CardDescription>
          {jobs.length === 0
            ? "There are no open jobs right now — check back soon."
            : `${jobs.length} open job${jobs.length === 1 ? "" : "s"} available to quote on.`}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {jobs.length === 0 ? (
          <EmptyState />
        ) : (
          <ul className="divide-y divide-zinc-200 dark:divide-zinc-800">
            {jobs.map((job) => {
              const alreadyQuoted = myJobIds.has(job.id);
              return (
                <li key={job.id}>
                  <div className="flex flex-wrap items-start justify-between gap-4 py-4 -mx-2 px-2 rounded-md hover:bg-zinc-50 dark:hover:bg-zinc-800/50">
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="truncate font-medium text-zinc-900 dark:text-zinc-100">
                          {job.title}
                        </h3>
                        <StatusBadge status={JobStatus.OPEN} />
                        {alreadyQuoted ? (
                          <span className="inline-flex items-center rounded-full bg-zinc-100 px-2 py-0.5 text-xs font-medium text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                            Already quoted
                          </span>
                        ) : null}
                      </div>
                      <p className="line-clamp-2 text-sm text-zinc-500 dark:text-zinc-400">
                        {job.description}
                      </p>
                      <p className="text-xs text-zinc-400 dark:text-zinc-500">
                        {job.location}
                        {job.deadline ? <> · Due {format(job.deadline, "PPP")}</> : null}
                        {" · "}
                        Posted {format(job.createdAt, "PPP")}
                      </p>
                    </div>
                    <div className="shrink-0 text-right space-y-2">
                      <p className="font-medium text-zinc-900 dark:text-zinc-100">
                        KSh {job.budget.toLocaleString()}
                      </p>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400">
                        {job._count.quotes === 0
                          ? "No quotes yet"
                          : `${job._count.quotes} quote${job._count.quotes === 1 ? "" : "s"}`}
                      </p>
                      <Link
                        href={`/contractor/browse/${job.id}`}
                        className={PRIMARY_LINK_CLASS}
                      >
                        {alreadyQuoted ? "View job" : "Submit a quote"}
                      </Link>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

function EmptyState() {
  return (
    <div className="rounded-md border border-dashed border-zinc-300 p-8 text-center dark:border-zinc-700">
      <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
        No open jobs at the moment
      </p>
      <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
        Clients post new jobs regularly. Check back here, or look at your existing
        quotes to follow up.
      </p>
    </div>
  );
}
