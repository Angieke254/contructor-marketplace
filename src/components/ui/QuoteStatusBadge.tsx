import { QuoteStatus } from "@prisma/client";
import * as React from "react";

// Dark-mode panel fills bumped from `*-950/60` to `*-900/60` so badges
// stay visibly distinct from the wine-950 page bg (#2A0810).
const STATUS_STYLES: Record<QuoteStatus, string> = {
  PENDING: "bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-300",
  ACCEPTED: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300",
  REJECTED: "bg-zinc-200 text-zinc-800 dark:bg-zinc-800 dark:text-zinc-200",
};

const STATUS_LABELS: Record<QuoteStatus, string> = {
  PENDING: "Pending",
  ACCEPTED: "Accepted",
  REJECTED: "Rejected",
};

export function QuoteStatusBadge({
  status,
  className = "",
}: {
  status: QuoteStatus;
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
