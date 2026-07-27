import { auth } from "@learnos/auth";
import { PrismaAuditRepository, prisma } from "@learnos/infrastructure";
import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";

const createGoalSchema = z.object({
  description: z.string().trim().max(5_000).optional(),
  title: z.string().trim().min(3).max(240),
});

export async function GET(): Promise<NextResponse> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) {
    return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  }

  const goals = await prisma.goal.findMany({
    where: { userId: session.user.id },
    orderBy: { updatedAt: "desc" },
    include: { _count: { select: { workspaces: true } } },
  });

  return NextResponse.json({ goals });
}

export async function POST(request: Request): Promise<NextResponse> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) {
    return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  }

  const body = createGoalSchema.safeParse(await request.json());
  if (!body.success) {
    return NextResponse.json({ error: "INVALID_REQUEST", details: body.error.flatten() }, { status: 400 });
  }

  const goal = await prisma.goal.create({
    data: {
      userId: session.user.id,
      title: body.data.title,
      description: body.data.description,
      status: "ACTIVE",
    },
  });

  await new PrismaAuditRepository().append({
    action: "GOAL_CREATED",
    actorId: session.user.id,
    resourceId: goal.id,
    resourceType: "Goal",
  });

  return NextResponse.json({ goal }, { status: 201 });
}
