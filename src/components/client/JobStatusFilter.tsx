"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { JobStatus } from "@prisma/client";

const STATUS_LABELS: Record<JobStatus, string> = {
  OPEN: "Open",
  IN_PROGRESS: "In progress",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
};

const STATUS_ORDER: JobStatus[] = [
  JobStatus.OPEN,
  JobStatus.IN_PROGRESS,
  JobStatus.COMPLETED,
  JobStatus.CANCELLED,
];

interface JobStatusFilterProps {
  /** Pre-computed counts per status (from server). Pass as: { OPEN: 3, ... }. */
  counts: Partial<Record<JobStatus | "ALL", number>>;
}

export function JobStatusFilter({ counts }: JobStatusFilterProps) {
  const pathname = usePathname();
  const params = useSearchParams();
  const active = params.get("status") ?? "ALL";

  function hrefFor(value: string) {
    const search = new URLSearchParams(params.toString());
    if (value === "ALL") search.delete("status");
    else search.set("status", value);
    const qs = search.toString();
    return qs ? `${pathname}?${qs}` : pathname;
  }

  return (
    <div
      role="tablist"
      aria-label="Filter jobs by status"
      className="flex flex-wrap gap-1 border-b border-zinc-200 dark:border-zinc-800"
    >
      <FilterTab
        href={hrefFor("ALL")}
        isActive={active === "ALL"}
        label="All"
        count={counts.ALL}
      />
      {STATUS_ORDER.map((status) => (
        <FilterTab
          key={status}
          href={hrefFor(status)}
          isActive={active === status}
          label={STATUS_LABELS[status]}
          count={counts[status]}
        />
      ))}
    </div>
  );
}

function FilterTab({
  href,
  isActive,
  label,
  count,
}: {
  href: string;
  isActive: boolean;
  label: string;
  count?: number;
}) {
  return (
    <Link
      href={href}
      role="tab"
      aria-selected={isActive}
      className={
        "inline-flex items-center gap-1.5 border-b-2 px-3 py-2 text-sm font-medium transition-colors " +
        (isActive
          ? "border-emerald-600 text-emerald-700 dark:border-emerald-400 dark:text-emerald-300"
          : "border-transparent text-zinc-600 hover:border-zinc-300 hover:text-zinc-900 dark:text-zinc-400 dark:hover:border-zinc-700 dark:hover:text-zinc-100")
      }
    >
      {label}
      {typeof count === "number" ? (
        <span
          className={
            "inline-flex h-5 min-w-[1.25rem] items-center justify-center rounded-full px-1.5 text-xs " +
            (isActive
              ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900 dark:text-emerald-300"
              : "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300")
          }
        >
          {count}
        </span>
      ) : null}
    </Link>
  );
}
