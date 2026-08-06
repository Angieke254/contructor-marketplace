import { NextResponse } from "next/server";
import { Role } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";

// GET /api/jobs/[id] — fetch a single job.
//
// Read access is granted to:
//   - the client who owns the job (always)
//   - any contractor who has an ACCEPTED quote on it (so they can poll
//     status after being accepted). Pending / rejected contractors
//     are bounced to /contractor/browse/<id> instead — the page route
//     already gates on quote presence for that job.
export async function GET(_req: Request, { params }: { params: { id: string } }) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }
  const role = session.user.role;
  if (role !== Role.CLIENT && role !== Role.CONTRACTOR) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const job = await prisma.job.findUnique({
    where: { id: params.id },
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
      _count: { select: { quotes: true } },
      quotes: {
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          amount: true,
          message: true,
          status: true,
          createdAt: true,
          contractor: { select: { id: true, name: true } },
        },
      },
    },
  });

  if (!job) {
    return NextResponse.json({ error: "Job not found" }, { status: 404 });
  }

  const isOwner = job.clientId === session.user.id;
  const isAcceptedContractor =
    role === Role.CONTRACTOR &&
    job.quotes.some((q) => q.status === "ACCEPTED" && q.contractor.id === session.user.id);
  if (!isOwner && !isAcceptedContractor) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  // Strip clientId from the response shape; it's no longer needed.
  const { clientId, quotes, ...rest } = job;
  void clientId;
  return NextResponse.json({ ...rest, quotes });
}