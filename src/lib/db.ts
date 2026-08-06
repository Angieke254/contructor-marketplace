import { prisma } from "@/lib/prisma";

// Re-export the singleton so existing imports (`import { prisma } from "@/lib/db"`)
// keep working. Server Components only — do NOT import this file from auth.ts
// or anything that ends up in the Edge middleware bundle; use `@/lib/prisma`
// instead.
export { prisma };

/**
 * Read a Job by id with everything the client detail page needs.
 *
 * NOTE: a previous version wrapped these helpers in `cache()` from `react`,
 * but that is a React 19 API and we're on react@18. Without render-pass
 * dedupe, repeated reads on the same render (e.g. generateMetadata + page
 * body) hit Postgres twice. Acceptable for an MVP — revisit when bumping
 * to React 19 + Next 15.
 */
export async function getJobForRender(id: string) {
  return prisma.job.findUnique({
    where: { id },
    select: {
      id: true,
      title: true,
      description: true,
      budget: true,
      location: true,
      status: true,
      deadline: true,
      createdAt: true,
      updatedAt: true,
      clientId: true,
      client: { select: { phone: true } },
      _count: { select: { quotes: true } },
      quotes: {
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          amount: true,
          message: true,
          status: true,
          createdAt: true,
          contractorId: true,
          contractor: { select: { id: true, name: true } },
        },
      },
      payments: {
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          status: true,
          amount: true,
          mpesaRef: true,
          createdAt: true,
        },
      },
    },
  });
}

/**
 * Narrower helper for the contractor browse-detail page.
 */
export async function getJobSummaryForRender(id: string) {
  return prisma.job.findUnique({
    where: { id },
    select: {
      id: true,
      title: true,
      description: true,
      budget: true,
      location: true,
      status: true,
      deadline: true,
      createdAt: true,
      _count: { select: { quotes: true } },
    },
  });
}

/**
 * Title-only helper for generateMetadata on the client job-detail page.
 */
export async function getJobTitleForRender(id: string) {
  return prisma.job.findUnique({
    where: { id },
    select: { title: true },
  });
}