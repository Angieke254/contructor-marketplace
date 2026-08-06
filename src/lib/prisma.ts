import { PrismaClient } from "@prisma/client";

// Reuse a single PrismaClient across hot-reloads in dev to avoid exhausting
// the connection pool. In production (single Node process) the global isn't set.
//
// This module is imported from `auth.ts`, which is pulled into the Next.js
// Edge runtime middleware bundle. The Edge runtime does NOT export
// `cache` from `react`, so per-render cache wrappers live in a separate
// file (`src/lib/db.ts`) that's only imported from Server Components.
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;