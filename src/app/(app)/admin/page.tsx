import { redirect } from "next/navigation";
import { format } from "date-fns";
import { JobStatus, PaymentStatus, Role } from "@prisma/client";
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
import { AdminTabs } from "@/components/admin/AdminTabs";
import { SuspendUserButton } from "@/components/admin/SuspendUserButton";
import { VerifyContractorButton } from "@/components/admin/VerifyContractorButton";

const TABS = ["stats", "users", "jobs", "payments"] as const;
type Tab = (typeof TABS)[number];

function parseTab(raw?: string): Tab {
  return (TABS as readonly string[]).includes(raw ?? "") ? (raw as Tab) : "stats";
}

export default async function AdminHome({
  searchParams,
}: {
  searchParams: { tab?: string };
}) {
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (session.user.role !== Role.ADMIN) redirect("/forbidden");

  const tab = parseTab(searchParams.tab);

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Admin</CardTitle>
          <CardDescription>
            Read-only views plus verify &amp; suspend actions.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <AdminTabs />
          {tab === "stats" ? <StatsTab /> : null}
          {tab === "users" ? <UsersTab selfId={session.user.id} /> : null}
          {tab === "jobs" ? <JobsTab /> : null}
          {tab === "payments" ? <PaymentsTab /> : null}
        </CardContent>
      </Card>
    </div>
  );
}

// ---------- Tabs ----------

async function StatsTab() {
  const [
    totalUsers,
    clients,
    contractors,
    admins,
    suspendedUsers,
    verifiedContractors,
    jobsByStatus,
    successfulPaymentAgg,
    paymentCount,
    reviewAgg,
    reviewCount,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.user.count({ where: { role: Role.CLIENT } }),
    prisma.user.count({ where: { role: Role.CONTRACTOR } }),
    prisma.user.count({ where: { role: Role.ADMIN } }),
    prisma.user.count({ where: { suspended: true } }),
    prisma.contractorProfile.count({ where: { verified: true } }),
    prisma.job.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.payment.aggregate({
      where: { status: PaymentStatus.SUCCESS },
      _sum: { amount: true },
    }),
    prisma.payment.count(),
    prisma.review.aggregate({ _avg: { rating: true } }),
    prisma.review.count(),
  ]);

  const jobsByStatusMap: Record<string, number> = {};
  for (const r of jobsByStatus) jobsByStatusMap[r.status] = r._count._all;
  const totalJobs = jobsByStatus.reduce((s, r) => s + r._count._all, 0);
  const successfulPayments = jobsByStatusMap["SUCCESS"] ?? 0; // not used; derive below
  void successfulPayments;
  const totalRevenue = successfulPaymentAgg._sum.amount ?? 0;
  const avgRating =
    reviewCount === 0 ? null : (reviewAgg._avg.rating ?? 0).toFixed(1);

  return (
    <section className="space-y-3">
      <h2 className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
        Marketplace snapshot
      </h2>
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Total users" value={totalUsers} />
        <Stat label="Clients" value={clients} />
        <Stat label="Contractors" value={contractors} />
        <Stat label="Admins" value={admins} />
        <Stat label="Suspended" value={suspendedUsers} />
        <Stat label="Verified contractors" value={verifiedContractors} />
        <Stat label="Total jobs" value={totalJobs} />
        <Stat
          label="Open jobs"
          value={jobsByStatusMap[JobStatus.OPEN] ?? 0}
        />
        <Stat
          label="In progress"
          value={jobsByStatusMap[JobStatus.IN_PROGRESS] ?? 0}
        />
        <Stat
          label="Completed jobs"
          value={jobsByStatusMap[JobStatus.COMPLETED] ?? 0}
        />
        <Stat label="Payments" value={paymentCount} />
        <Stat
          label="Revenue (KSh)"
          value={totalRevenue.toLocaleString()}
          isString
        />
        <Stat label="Reviews" value={reviewCount} />
        <Stat
          label="Average rating"
          value={avgRating ?? "No reviews yet"}
          isString
        />
      </dl>
    </section>
  );
}

async function UsersTab({ selfId }: { selfId: string }) {
  const users = await prisma.user.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      phone: true,
      createdAt: true,
      suspended: true,
      contractorProfile: {
        select: { id: true, trade: true, verified: true },
      },
    },
  });

  if (users.length === 0) {
    return <Empty message="No users yet." />;
  }

  return (
    <section className="space-y-3">
      <h2 className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
        Users ({users.length})
      </h2>
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-zinc-200 text-sm dark:divide-zinc-800">
          <thead className="text-left text-xs uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
            <tr>
              <th className="py-2 pr-3 font-medium">Name</th>
              <th className="py-2 pr-3 font-medium">Role</th>
              <th className="py-2 pr-3 font-medium">Phone</th>
              <th className="py-2 pr-3 font-medium">Joined</th>
              <th className="py-2 pr-3 font-medium">Contractor</th>
              <th className="py-2 pr-3 font-medium">Account</th>
              <th className="py-2 pr-3 text-right font-medium">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {users.map((u) => {
              const isSelf = u.id === selfId;
              return (
                <tr key={u.id} className="align-top">
                  <td className="py-3 pr-3">
                    <div className="font-medium text-zinc-900 dark:text-zinc-100">
                      {u.name}
                    </div>
                    <div className="text-xs text-zinc-500 dark:text-zinc-400">
                      {u.email}
                    </div>
                  </td>
                  <td className="py-3 pr-3">
                    <span className="inline-flex items-center rounded-full bg-zinc-100 px-2 py-0.5 text-xs font-medium text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                      {u.role}
                    </span>
                  </td>
                  <td className="py-3 pr-3 text-zinc-700 dark:text-zinc-300">
                    {u.phone ?? "—"}
                  </td>
                  <td className="py-3 pr-3 text-xs text-zinc-500 dark:text-zinc-400">
                    {format(u.createdAt, "PP")}
                  </td>
                  <td className="py-3 pr-3">
                    {u.contractorProfile ? (
                      <div className="space-y-1">
                        <div className="text-zinc-700 dark:text-zinc-300">
                          {u.contractorProfile.trade}
                        </div>
                        {u.contractorProfile.verified ? (
                          <span className="inline-flex items-center rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300">
                            Verified
                          </span>
                        ) : (
                          <span className="inline-flex items-center rounded-full bg-zinc-100 px-2 py-0.5 text-xs font-medium text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400">
                            Unverified
                          </span>
                        )}
                      </div>
                    ) : (
                      <span className="text-zinc-400 dark:text-zinc-500">—</span>
                    )}
                  </td>
                  <td className="py-3 pr-3">
                    {u.suspended ? (
                      <span className="inline-flex items-center rounded-full bg-red-100 px-2 py-0.5 text-xs font-medium text-red-800 dark:bg-red-900/60 dark:text-red-300">
                        Suspended
                      </span>
                    ) : (
                      <span className="inline-flex items-center rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300">
                        Active
                      </span>
                    )}
                  </td>
                  <td className="py-3 pr-3">
                    <div className="flex flex-col items-end gap-2">
                      {u.contractorProfile ? (
                        <VerifyContractorButton
                          contractorId={u.contractorProfile.id}
                          contractorName={u.name}
                          verified={u.contractorProfile.verified}
                        />
                      ) : null}
                      <SuspendUserButton
                        userId={u.id}
                        userName={u.name}
                        suspended={u.suspended}
                        isSelf={isSelf}
                      />
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

async function JobsTab() {
  const jobs = await prisma.job.findMany({
    orderBy: { createdAt: "desc" },
    take: 50,
    select: {
      id: true,
      title: true,
      budget: true,
      location: true,
      status: true,
      createdAt: true,
      client: { select: { name: true, email: true } },
      _count: { select: { quotes: true, payments: true, reviews: true } },
    },
  });

  if (jobs.length === 0) return <Empty message="No jobs posted yet." />;

  return (
    <section className="space-y-3">
      <h2 className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
        Jobs ({jobs.length})
      </h2>
      <ul className="divide-y divide-zinc-200 dark:divide-zinc-800">
        {jobs.map((j) => (
          <li
            key={j.id}
            className="flex flex-wrap items-start justify-between gap-3 py-3 first:pt-0 last:pb-0"
          >
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-medium text-zinc-900 dark:text-zinc-100">
                  {j.title}
                </p>
                <StatusBadge status={j.status} />
              </div>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                {j.client.name} · {j.client.email}
              </p>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Posted {format(j.createdAt, "PP")} · {j.location}
              </p>
            </div>
            <div className="shrink-0 space-y-1 text-right text-sm text-zinc-700 dark:text-zinc-300">
              <p>
                <span className="font-medium">KSh {j.budget.toLocaleString()}</span>
              </p>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                {j._count.quotes} quote{j._count.quotes === 1 ? "" : "s"} ·{" "}
                {j._count.payments} payment{j._count.payments === 1 ? "" : "s"} ·{" "}
                {j._count.reviews} review{j._count.reviews === 1 ? "" : "s"}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

async function PaymentsTab() {
  const payments = await prisma.payment.findMany({
    orderBy: { createdAt: "desc" },
    take: 50,
    select: {
      id: true,
      amount: true,
      status: true,
      mpesaRef: true,
      createdAt: true,
      phone: true,
      job: { select: { title: true } },
      client: { select: { name: true, email: true } },
    },
  });

  if (payments.length === 0) return <Empty message="No payments yet." />;

  return (
    <section className="space-y-3">
      <h2 className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
        Payments ({payments.length})
      </h2>
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-zinc-200 text-sm dark:divide-zinc-800">
          <thead className="text-left text-xs uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
            <tr>
              <th className="py-2 pr-3 font-medium">Date</th>
              <th className="py-2 pr-3 font-medium">Job</th>
              <th className="py-2 pr-3 font-medium">Client</th>
              <th className="py-2 pr-3 font-medium">Amount</th>
              <th className="py-2 pr-3 font-medium">Status</th>
              <th className="py-2 pr-3 font-medium">M-Pesa receipt</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {payments.map((p) => (
              <tr key={p.id} className="align-top">
                <td className="py-3 pr-3 text-xs text-zinc-500 dark:text-zinc-400">
                  {format(p.createdAt, "PPp")}
                </td>
                <td className="py-3 pr-3 text-zinc-900 dark:text-zinc-100">
                  {p.job.title}
                </td>
                <td className="py-3 pr-3 text-zinc-700 dark:text-zinc-300">
                  <div>{p.client.name}</div>
                  <div className="text-xs text-zinc-500 dark:text-zinc-400">
                    {p.phone}
                  </div>
                </td>
                <td className="py-3 pr-3 font-medium text-zinc-900 dark:text-zinc-100">
                  KSh {p.amount.toLocaleString()}
                </td>
                <td className="py-3 pr-3">
                  <PaymentStatusPill status={p.status} />
                </td>
                <td className="py-3 pr-3 text-xs text-zinc-500 dark:text-zinc-400">
                  {p.mpesaRef ?? "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

// ---------- Local helpers ----------

function PaymentStatusPill({ status }: { status: PaymentStatus }) {
  const map: Record<PaymentStatus, { label: string; cls: string }> = {
    PENDING: {
      label: "Pending",
      cls: "bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-300",
    },
    SUCCESS: {
      label: "Success",
      cls: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300",
    },
    FAILED: {
      label: "Failed",
      cls: "bg-red-100 text-red-800 dark:bg-red-900/60 dark:text-red-300",
    },
  };
  const { label, cls } = map[status];
  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${cls}`}
    >
      {label}
    </span>
  );
}

function Stat({
  label,
  value,
  isString,
}: {
  label: string;
  value: number | string;
  isString?: boolean;
}) {
  return (
    <div className="space-y-1 rounded-md border border-zinc-200 p-3 dark:border-zinc-800">
      <dt className="text-xs font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
        {label}
      </dt>
      <dd className="text-2xl font-semibold text-zinc-900 dark:text-zinc-100">
        {isString ? value : value.toLocaleString()}
      </dd>
    </div>
  );
}

function Empty({ message }: { message: string }) {
  return (
    <div className="rounded-md border border-dashed border-zinc-300 p-6 text-center text-sm text-zinc-500 dark:border-zinc-700 dark:text-zinc-400">
      {message}
    </div>
  );
}
