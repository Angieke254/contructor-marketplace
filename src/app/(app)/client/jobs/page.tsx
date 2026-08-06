import { redirect } from "next/navigation";
import Link from "next/link";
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
import { JobStatusFilter } from "@/components/client/JobStatusFilter";

export const metadata = { title: "My Jobs — Contractor Marketplace" };

const STATUS_VALUES: ReadonlyArray<JobStatus> = [
  JobStatus.OPEN,
  JobStatus.IN_PROGRESS,
  JobStatus.COMPLETED,
  JobStatus.CANCELLED,
];

function parseStatus(raw: string | undefined): JobStatus | null {
  if (!raw) return null;
  return (STATUS_VALUES as readonly string[]).includes(raw)
    ? (raw as JobStatus)
    : null;
}

// Shared Tailwind classes for a primary "call to action" link styled like a button.
// Mirrors the Button component's `primary` variant so visual treatment matches.
const PRIMARY_LINK_CLASS =
  "inline-flex items-center justify-center rounded-md font-medium h-10 px-4 text-sm " +
  "bg-emerald-600 text-white hover:bg-emerald-700 focus-visible:outline-none " +
  "focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2";

export default async function MyJobsPage({
  searchParams,
}: {
  searchParams: { status?: string };
}) {
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (session.user.role !== Role.CLIENT) redirect("/forbidden");

  // Counts per status + ALL — for the filter UI badges.
  const grouped = await prisma.job.groupBy({
    by: ["status"],
    where: { clientId: session.user.id },
    _count: { _all: true },
  });
  const counts: Partial<Record<JobStatus | "ALL", number>> = { ALL: 0 };
  for (const row of grouped) {
    counts[row.status] = row._count._all;
    counts.ALL = (counts.ALL ?? 0) + row._count._all;
  }

  const activeStatus = parseStatus(searchParams.status);
  const jobs = await prisma.job.findMany({
    where: {
      clientId: session.user.id,
      ...(activeStatus ? { status: activeStatus } : {}),
    },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      title: true,
      budget: true,
      location: true,
      status: true,
      deadline: true,
      createdAt: true,
      _count: { select: { quotes: true } },
    },
  });

  return (
    <Card>
      <CardHeader>
        <div className="flex items-start justify-between gap-3">
          <div>
            <CardTitle>My jobs</CardTitle>
            <CardDescription>
              Every job you have posted, with its status and quote count.
            </CardDescription>
          </div>
          <Link href="/client/jobs/new" className={`${PRIMARY_LINK_CLASS} shrink-0`}>
            Post a new job
          </Link>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        <JobStatusFilter counts={counts} />

        {jobs.length === 0 ? (
          <EmptyState hasFilter={Boolean(activeStatus)} />
        ) : (
          <ul className="divide-y divide-zinc-200 dark:divide-zinc-800">
            {jobs.map((job) => (
              <li key={job.id}>
                <Link
                  href={`/client/jobs/${job.id}`}
                  className="flex items-start justify-between gap-4 py-4 -mx-2 px-2 rounded-md hover:bg-zinc-50 dark:hover:bg-zinc-800/50"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center gap-2">
                      <h3 className="truncate font-medium text-zinc-900 dark:text-zinc-100">
                        {job.title}
                      </h3>
                      <StatusBadge status={job.status} />
                    </div>
                    <p className="truncate text-sm text-zinc-500 dark:text-zinc-400">
                      {job.location}
                    </p>
                    <p className="text-xs text-zinc-400 dark:text-zinc-500">
                      Posted {format(job.createdAt, "PPP")}
                      {job.deadline ? <> · Due {format(job.deadline, "PPP")}</> : null}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="font-medium text-zinc-900 dark:text-zinc-100">
                      KSh {job.budget.toLocaleString()}
                    </p>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">
                      {job._count.quotes === 0
                        ? "No quotes yet"
                        : `${job._count.quotes} quote${job._count.quotes === 1 ? "" : "s"}`}
                    </p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

function EmptyState({ hasFilter }: { hasFilter: boolean }) {
  return (
    <div className="rounded-md border border-dashed border-zinc-300 p-8 text-center dark:border-zinc-700">
      <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
        {hasFilter ? "No jobs in this status" : "You haven't posted any jobs yet"}
      </p>
      <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
        {hasFilter
          ? "Try a different filter, or post a new job."
          : "Post your first job to start receiving quotes from contractors."}
      </p>
      {!hasFilter ? (
        <Link href="/client/jobs/new" className={`${PRIMARY_LINK_CLASS} mt-4`}>
          Post a job
        </Link>
      ) : null}
    </div>
  );
}
