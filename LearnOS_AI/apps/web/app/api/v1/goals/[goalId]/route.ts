import { auth } from "@learnos/auth";
import { PrismaAuditRepository, prisma } from "@learnos/infrastructure";
import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";

const goalIdSchema = z.object({ goalId: z.string().cuid() });
const updateGoalSchema = z
  .object({
    description: z.string().trim().max(5_000).nullable().optional(),
    status: z.enum(["DRAFT", "ACTIVE", "ARCHIVED", "COMPLETED"]).optional(),
    title: z.string().trim().min(3).max(240).optional(),
  })
  .refine((value) => value.description !== undefined || value.status !== undefined || value.title !== undefined, {
    message: "Provide at least one field to update.",
  });

export async function PATCH(request: Request, context: { params: Promise<{ goalId: string }> }): Promise<NextResponse> {
  const parsedParams = goalIdSchema.safeParse(await context.params);
  if (!parsedParams.success) return NextResponse.json({ error: "INVALID_GOAL_ID" }, { status: 400 });

  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });

  const parsedBody = updateGoalSchema.safeParse(await request.json());
  if (!parsedBody.success) {
    return NextResponse.json({ error: "INVALID_REQUEST", details: parsedBody.error.flatten() }, { status: 400 });
  }

  const goal = await prisma.goal.findFirst({
    where: { id: parsedParams.data.goalId, userId: session.user.id },
    select: { id: true },
  });
  if (!goal) return NextResponse.json({ error: "GOAL_NOT_FOUND" }, { status: 404 });

  try {
    const updatedGoal = await prisma.goal.update({
      where: { id: goal.id },
      data: parsedBody.data,
      include: { _count: { select: { workspaces: true } } },
    });
    await new PrismaAuditRepository().append({
      action: parsedBody.data.status ? "GOAL_STATUS_UPDATED" : "GOAL_UPDATED",
      actorId: session.user.id,
      metadata: { changedFields: Object.keys(parsedBody.data), status: updatedGoal.status },
      resourceId: updatedGoal.id,
      resourceType: "Goal",
    });
    return NextResponse.json({ goal: updatedGoal });
  } catch {
    return NextResponse.json({ error: "GOAL_UPDATE_FAILED" }, { status: 500 });
  }
}
