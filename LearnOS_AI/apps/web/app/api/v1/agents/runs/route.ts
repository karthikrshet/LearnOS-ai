import { auth } from "@learnos/auth";
import { prisma } from "@learnos/infrastructure";
import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";

const querySchema = z.object({ workspaceId: z.string().cuid().optional() });

export async function GET(request: Request): Promise<NextResponse> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  const query = querySchema.safeParse(Object.fromEntries(new URL(request.url).searchParams));
  if (!query.success) return NextResponse.json({ error: "INVALID_QUERY", details: query.error.flatten() }, { status: 400 });
  const runs = await prisma.agentRun.findMany({
    where: { requestedById: session.user.id, ...(query.data.workspaceId ? { workspaceId: query.data.workspaceId } : {}) },
    orderBy: { createdAt: "desc" },
    take: 100,
    include: { tokenUsageEvents: { select: { totalTokens: true, estimatedCostUsd: true } }, workspace: { select: { id: true, title: true } } },
  });
  return NextResponse.json({ runs: runs.map((run) => ({ id: run.id, type: run.agentType, status: run.status, provider: run.provider, model: run.model, createdAt: run.createdAt.toISOString(), completedAt: run.completedAt?.toISOString() ?? null, workspace: run.workspace, totalTokens: run.tokenUsageEvents.reduce((total, event) => total + event.totalTokens, 0), estimatedCostUsd: run.tokenUsageEvents.reduce((total, event) => total + Number(event.estimatedCostUsd), 0) })) });
}
