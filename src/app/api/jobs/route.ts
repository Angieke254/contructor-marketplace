import { NextResponse } from "next/server";
import { Prisma, Role } from "@prisma/client";
import { auth } from "@/lib/auth";
import { requireActiveUserInRoute } from "@/lib/auth-route";
import { prisma } from "@/lib/db";
import { createJobSchema } from "@/lib/validation/job";

// POST /api/jobs — create a new job (client-only).
export async function POST(req: Request) {
  const session = await auth();
  const r = await requireActiveUserInRoute(session);
  if (!r.ok) return r.response;
  if (r.session.user.role !== Role.CLIENT) {
    return NextResponse.json({ error: "Only clients can post jobs" }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = createJobSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", issues: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const data = parsed.data;
  // Prisma's `Float` column maps to JS `number`; we've already coerced above.
  const job = await prisma.job.create({
    data: {
      clientId: r.session.user.id,
      title: data.title,
      description: data.description,
      budget: data.budget as number,
      location: data.location,
      deadline: data.deadline,
    },
    select: { id: true, status: true, createdAt: true },
  });

  return NextResponse.json(job, { status: 201 });
}

// GET /api/jobs — list the calling client's own jobs, newest first.
export async function GET() {
  const session = await auth();
  const r = await requireActiveUserInRoute(session);
  if (!r.ok) return r.response;
  if (r.session.user.role !== Role.CLIENT) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const jobs = await prisma.job.findMany({
      where: { clientId: r.session.user.id },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        title: true,
        budget: true,
        location: true,
        status: true,
        deadline: true,
        createdAt: true,
        _count: { select: { quotes: true } },
      },
    });
    return NextResponse.json({ jobs });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError) {
      console.error("list jobs error", err);
    }
    return NextResponse.json({ error: "Failed to load jobs" }, { status: 500 });
  }
}
