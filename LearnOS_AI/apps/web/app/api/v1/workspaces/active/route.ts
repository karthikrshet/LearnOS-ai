import { auth } from "@learnos/auth";
import { PrismaAuditRepository, prisma } from "@learnos/infrastructure";
import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";

const requestSchema = z.object({ workspaceId: z.string().cuid() });

export async function GET(): Promise<NextResponse> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user || !session.session) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });

  const activeWorkspaceId = (session.session as { activeWorkspaceId?: string | null }).activeWorkspaceId ?? null;
  if (!activeWorkspaceId) return NextResponse.json({ workspaceId: null });

  const workspace = await prisma.workspace.findFirst({
    where: { id: activeWorkspaceId, ownerId: session.user.id },
    select: { id: true },
  });
  return NextResponse.json({ workspaceId: workspace?.id ?? null });
}

export async function PATCH(request: Request): Promise<NextResponse> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user || !session.session) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  const body = requestSchema.safeParse(await request.json());
  if (!body.success) return NextResponse.json({ error: "INVALID_REQUEST", details: body.error.flatten() }, { status: 400 });
  const workspace = await prisma.workspace.findFirst({ where: { id: body.data.workspaceId, ownerId: session.user.id }, select: { id: true } });
  if (!workspace) return NextResponse.json({ error: "WORKSPACE_NOT_FOUND" }, { status: 404 });

  const updated = await prisma.session.updateMany({ where: { id: session.session.id, userId: session.user.id }, data: { activeWorkspaceId: workspace.id } });
  if (updated.count !== 1) return NextResponse.json({ error: "SESSION_NOT_FOUND" }, { status: 401 });
  await new PrismaAuditRepository().append({ action: "WORKSPACE_SWITCHED", actorId: session.user.id, resourceId: workspace.id, resourceType: "Workspace", workspaceId: workspace.id });
  return NextResponse.json({ workspaceId: workspace.id });
}
