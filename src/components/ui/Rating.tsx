// Pure presentational rating display. The server pre-computes avg + count via
// prisma.review.aggregate and passes them down; this component does no data
// fetching. Used on three pages (contractor dashboard, contractor browse
// job-detail, client jobs/[id]) — keep the markup in one place so they stay
// visually consistent.

type RatingProps = {
  /** Average rating across all reviews for the target user. 0 when none. */
  avg: number;
  /** Total number of reviews for the target user. 0 when none. */
  count: number;
  className?: string;
};

export function Rating({ avg, count, className = "" }: RatingProps) {
  if (count === 0) {
    return (
      <span
        className={
          "inline-flex items-center text-xs text-zinc-500 dark:text-zinc-400 " +
          className
        }
      >
        No reviews yet
      </span>
    );
  }

  return (
    <span
      className={
        "inline-flex items-center gap-1 text-xs text-zinc-700 dark:text-zinc-300 " +
        className
      }
      aria-label={`Average rating ${avg.toFixed(1)} out of 5 across ${count} reviews`}
    >
      <span aria-hidden className="text-amber-500">★</span>
      <span className="font-medium">{avg.toFixed(1)}</span>
      <span className="text-zinc-500 dark:text-zinc-400">
        ({count} review{count === 1 ? "" : "s"})
      </span>
    </span>
  );
}