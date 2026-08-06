import { redirect } from "next/navigation";
import Link from "next/link";
import { format } from "date-fns";
import { JobStatus, Role } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/StatusBadge";

const PRIMARY_LINK_CLASS =
  "inline-flex items-center justify-center rounded-md font-medium h-10 px-4 text-sm " +
  "bg-emerald-600 text-white hover:bg-emerald-700 focus-visible:outline-none " +
  "focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2";

// Recent-jobs CTA is a touch smaller than the overview CTA so it doesn't
// fight the primary "Browse open jobs" button on the same page.
const RECENT_JOB_LINK_CLASS =
  "inline-flex items-center justify-center rounded-md font-medium h-9 px-3 text-sm " +
  "border border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-50 " +
  "dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800 " +
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 " +
  "focus-visible:ring-offset-2";

export default async function ContractorHome() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (session.user.role !== Role.CONTRACTOR) redirect("/forbidden");

  // Show a quick counter of open jobs so the overview feels alive, and
  // pull the 3 most recent OPEN jobs so the welcome banner can show live
  // work the contractor can jump straight into.
  const [openJobs, myQuotes, myAccepted, myRating, recentJobs] = await Promise.all([
    prisma.job.count({ where: { status: "OPEN" } }),
    prisma.quote.count({ where: { contractorId: session.user.id } }),
    prisma.quote.count({
      where: { contractorId: session.user.id, status: "ACCEPTED" },
    }),
    prisma.review.aggregate({
      where: { targetId: session.user.id },
      _avg: { rating: true },
      _count: { _all: true },
    }),
    prisma.job.findMany({
      where: { status: JobStatus.OPEN },
      orderBy: { createdAt: "desc" },
      take: 3,
      select: {
        id: true,
        title: true,
        location: true,
        budget: true,
        createdAt: true,
        _count: { select: { quotes: true } },
      },
    }),
  ]);

  const ratingAvg = myRating._avg.rating ?? 0;
  const ratingCount = myRating._count._all;
  const ratingValue =
    ratingCount === 0
      ? "No reviews yet"
      : `★ ${ratingAvg.toFixed(1)} (${ratingCount} review${ratingCount === 1 ? "" : "s"})`;

  const firstName = (session.user.name ?? "").trim().split(/\s+/)[0] || null;

  return (
    <div className="space-y-6">
      {/* Welcome banner — uses the first name from the session so the
          page feels personal. Falls back to "Contractor" if the user
          hasn't set a name yet. */}
      <div>
        <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-100">
          Welcome, {firstName ?? "Contractor"}
        </h1>
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          {recentJobs.length === 0
            ? "No open jobs right now — check back soon."
            : `${openJobs.toLocaleString()} open job${
                openJobs === 1 ? "" : "s"
              } available. Here are the latest.`}
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Contractor overview</CardTitle>
          <CardDescription>
            Browse open jobs and submit quotes. Track your active work here.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <dl className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <Stat label="Open jobs" value={openJobs.toLocaleString()} />
            <Stat label="My quotes" value={myQuotes.toLocaleString()} />
            <Stat label="Accepted" value={myAccepted.toLocaleString()} />
            <Stat label="Rating" value={ratingValue} />
          </dl>
          <div className="flex flex-wrap gap-3">
            <Link href="/contractor/browse" className={PRIMARY_LINK_CLASS}>
              Browse open jobs
            </Link>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Recent open jobs</CardTitle>
          <CardDescription>
            {recentJobs.length === 0
              ? "Clients haven't posted anything yet — be the first to know when they do."
              : `The ${
                  recentJobs.length
                } most recent job${recentJobs.length === 1 ? "" : "s"} posted by clients.`}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {recentJobs.length === 0 ? (
            <div className="rounded-md border border-dashed border-zinc-300 p-8 text-center dark:border-zinc-700">
              <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                No open jobs at the moment
              </p>
              <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
                New jobs will show up here as soon as clients post them.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-zinc-200 dark:divide-zinc-800">
              {recentJobs.map((job) => (
                <li key={job.id}>
                  <div className="flex flex-wrap items-start justify-between gap-4 py-4 -mx-2 px-2 rounded-md hover:bg-zinc-50 dark:hover:bg-zinc-800/50">
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="truncate font-medium text-zinc-900 dark:text-zinc-100">
                          {job.title}
                        </h3>
                        <StatusBadge status={JobStatus.OPEN} />
                      </div>
                      <p className="text-xs text-zinc-400 dark:text-zinc-500">
                        {job.location}
                        {" · Posted "}
                        {format(job.createdAt, "PPP")}
                        {job._count.quotes > 0
                          ? ` · ${job._count.quotes} quote${
                              job._count.quotes === 1 ? "" : "s"
                            } so far`
                          : " · Be the first to quote"}
                      </p>
                    </div>
                    <div className="shrink-0 space-y-2 text-right">
                      <p className="font-medium text-zinc-900 dark:text-zinc-100">
                        KSh {job.budget.toLocaleString()}
                      </p>
                      <Link
                        href={`/contractor/browse/${job.id}`}
                        className={RECENT_JOB_LINK_CLASS}
                      >
                        View job
                      </Link>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
          {recentJobs.length > 0 ? (
            <div className="mt-4 flex justify-end">
              <Link
                href="/contractor/browse"
                className="text-sm font-medium text-emerald-700 hover:underline dark:text-emerald-300"
              >
                See all open jobs →
              </Link>
            </div>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="space-y-1 rounded-md border border-zinc-200 p-3 dark:border-zinc-800">
      <dt className="text-xs font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
        {label}
      </dt>
      <dd className="text-2xl font-semibold text-zinc-900 dark:text-zinc-100">{value}</dd>
    </div>
  );
}