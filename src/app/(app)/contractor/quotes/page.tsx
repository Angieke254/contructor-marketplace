import Link from "next/link";
import { redirect } from "next/navigation";
import { format } from "date-fns";
import { QuoteStatus, Role } from "@prisma/client";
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
import { QuoteStatusBadge } from "@/components/ui/QuoteStatusBadge";
import { QuoteStatusFilter } from "@/components/contractor/QuoteStatusFilter";

export const metadata = { title: "My quotes — Contractor Marketplace" };

const STATUS_VALUES: ReadonlyArray<QuoteStatus> = [
  QuoteStatus.PENDING,
  QuoteStatus.ACCEPTED,
  QuoteStatus.REJECTED,
];

function parseStatus(raw: string | undefined): QuoteStatus | null {
  if (!raw) return null;
  return (STATUS_VALUES as readonly string[]).includes(raw)
    ? (raw as QuoteStatus)
    : null;
}

const PRIMARY_LINK_CLASS =
  "inline-flex items-center justify-center rounded-md font-medium h-10 px-4 text-sm " +
  "bg-emerald-600 text-white hover:bg-emerald-700 focus-visible:outline-none " +
  "focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2";

export default async function MyQuotesPage({
  searchParams,
}: {
  searchParams: { status?: string };
}) {
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (session.user.role !== Role.CONTRACTOR) redirect("/forbidden");

  // Counts per status + ALL — for the filter UI badges.
  const grouped = await prisma.quote.groupBy({
    by: ["status"],
    where: { contractorId: session.user.id },
    _count: { _all: true },
  });
  const counts: Partial<Record<QuoteStatus | "ALL", number>> = { ALL: 0 };
  for (const row of grouped) {
    counts[row.status] = row._count._all;
    counts.ALL = (counts.ALL ?? 0) + row._count._all;
  }

  const activeStatus = parseStatus(searchParams.status);
  const quotes = await prisma.quote.findMany({
    where: {
      contractorId: session.user.id,
      ...(activeStatus ? { status: activeStatus } : {}),
    },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      amount: true,
      message: true,
      status: true,
      createdAt: true,
      job: {
        select: {
          id: true,
          title: true,
          location: true,
          status: true,
        },
      },
    },
  });

  return (
    <Card>
      <CardHeader>
        <div className="flex items-start justify-between gap-3">
          <div>
            <CardTitle>My quotes</CardTitle>
            <CardDescription>
              Every quote you have submitted, with its status and the job it was for.
            </CardDescription>
          </div>
          <Link href="/contractor/browse" className={`${PRIMARY_LINK_CLASS} shrink-0`}>
            Browse open jobs
          </Link>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        <QuoteStatusFilter counts={counts} />

        {quotes.length === 0 ? (
          <EmptyState hasFilter={Boolean(activeStatus)} />
        ) : (
          <ul className="divide-y divide-zinc-200 dark:divide-zinc-800">
            {quotes.map((quote) => (
              <li key={quote.id}>
                <Link
                  href={`/contractor/browse/${quote.job.id}`}
                  className="flex items-start justify-between gap-4 py-4 -mx-2 px-2 rounded-md hover:bg-zinc-50 dark:hover:bg-zinc-800/50"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="truncate font-medium text-zinc-900 dark:text-zinc-100">
                        {quote.job.title}
                      </h3>
                      <QuoteStatusBadge status={quote.status} />
                      <StatusBadge status={quote.job.status} />
                    </div>
                    <p className="truncate text-sm text-zinc-500 dark:text-zinc-400">
                      {quote.job.location}
                    </p>
                    {quote.message ? (
                      <p className="line-clamp-2 text-sm text-zinc-600 dark:text-zinc-400">
                        {quote.message}
                      </p>
                    ) : null}
                    <p className="text-xs text-zinc-400 dark:text-zinc-500">
                      Submitted {format(quote.createdAt, "PPP")}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="font-medium text-zinc-900 dark:text-zinc-100">
                      KSh {quote.amount.toLocaleString()}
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
        {hasFilter ? "No quotes in this status" : "You haven't submitted any quotes yet"}
      </p>
      <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
        {hasFilter
          ? "Try a different filter, or browse open jobs to send a new quote."
          : "Find an open job and send your first quote to start working."}
      </p>
      {!hasFilter ? (
        <Link href="/contractor/browse" className={`${PRIMARY_LINK_CLASS} mt-4`}>
          Browse jobs
        </Link>
      ) : null}
    </div>
  );
}
