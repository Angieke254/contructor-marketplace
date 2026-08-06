import { JobStatus } from "@prisma/client";
import * as React from "react";

const STATUS_STYLES: Record<JobStatus, string> = {
  // Dark-mode panel fills were bumped from `*-950/XX` to `*-900/XX` so they
  // stay visibly distinct from the wine-950 page bg (#2A0810). At 950/60
  // the badge blended into the canvas; at 900/60 it lifts cleanly while
  // keeping the same wine hue.
  OPEN: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300",
  IN_PROGRESS:
    "bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-300",
  COMPLETED: "bg-zinc-200 text-zinc-800 dark:bg-zinc-800 dark:text-zinc-200",
  CANCELLED: "bg-red-100 text-red-800 dark:bg-red-900/60 dark:text-red-300",
};

const STATUS_LABELS: Record<JobStatus, string> = {
  OPEN: "Open",
  IN_PROGRESS: "In progress",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
};

export function StatusBadge({
  status,
  className = "",
}: {
  status: JobStatus;
  className?: string;
}) {
  return (
    <span
      className={
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium " +
        STATUS_STYLES[status] +
        " " +
        className
      }
    >
      {STATUS_LABELS[status]}
    </span>
  );
}
