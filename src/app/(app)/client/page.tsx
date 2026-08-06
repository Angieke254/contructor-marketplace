import { redirect } from "next/navigation";
import Link from "next/link";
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

const PRIMARY_LINK_CLASS =
  "inline-flex items-center justify-center rounded-md font-medium h-10 px-4 text-sm " +
  "bg-emerald-600 text-white hover:bg-emerald-700 focus-visible:outline-none " +
  "focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2";

const SECONDARY_LINK_CLASS =
  "inline-flex items-center justify-center rounded-md font-medium h-10 px-4 text-sm " +
  "bg-zinc-100 text-zinc-900 hover:bg-zinc-200 " +
  "dark:bg-zinc-800 dark:text-zinc-100 dark:hover:bg-zinc-700 " +
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400 focus-visible:ring-offset-2";

export default async function ClientHome() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (session.user.role !== Role.CLIENT) redirect("/forbidden");

  // Quick summary so the overview isn't empty.
  const [openCount, totalQuotes] = await Promise.all([
    prisma.job.count({ where: { clientId: session.user.id, status: JobStatus.OPEN } }),
    prisma.quote.count({ where: { job: { clientId: session.user.id } } }),
  ]);

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Client overview</CardTitle>
          <CardDescription>
            Post jobs and review quotes from contractors.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <dl className="grid grid-cols-2 gap-4">
            <Stat label="Open jobs" value={openCount} />
            <Stat label="Total quotes" value={totalQuotes} />
          </dl>

          <div className="flex flex-col gap-3 sm:flex-row">
            <Link href="/client/jobs/new" className={PRIMARY_LINK_CLASS}>
              Post a new job
            </Link>
            <Link href="/client/jobs" className={SECONDARY_LINK_CLASS}>
              View my jobs
            </Link>
          </div>

          {openCount > 0 ? (
            <p className="rounded-md bg-emerald-50 px-3 py-2 text-sm text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300">
              You have <span className="font-medium">{openCount}</span> open job{openCount === 1 ? "" : "s"} awaiting quotes.{" "}
              <Link href="/client/jobs?status=OPEN" className="font-medium underline">
                See them
              </Link>
            </p>
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Recent activity</CardTitle>
        </CardHeader>
        <CardContent>
          {totalQuotes === 0 ? (
            <p className="text-sm text-zinc-500 dark:text-zinc-400">
              No quotes yet. Once contractors start bidding on your jobs, you&apos;ll see them here.
            </p>
          ) : (
            <p className="text-sm text-zinc-500 dark:text-zinc-400">
              You have {totalQuotes} quote{totalQuotes === 1 ? "" : "s"} across your jobs. Review them on each job&apos;s page.{" "}
              <span className="text-xs text-zinc-400 dark:text-zinc-500">
                A real activity feed will arrive in Week 5.
              </span>
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="space-y-1 rounded-md border border-zinc-200 p-4 dark:border-zinc-800">
      <dt className="text-xs font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
        {label}
      </dt>
      <dd className="text-2xl font-semibold text-zinc-900 dark:text-zinc-100">{value}</dd>
    </div>
  );
}
