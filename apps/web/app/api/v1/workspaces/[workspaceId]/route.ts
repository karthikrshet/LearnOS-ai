import { auth } from "@learnos/auth";
import { PrismaAuditRepository, prisma } from "@learnos/infrastructure";
import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";

const paramsSchema = z.object({ workspaceId: z.string().cuid() });
const updateWorkspaceSchema = z
  .object({
    status: z.enum(["ARCHIVED", "READY"]).optional(),
    title: z.string().trim().min(3).max(240).optional(),
  })
  .refine((value) => value.status !== undefined || value.title !== undefined, {
    message: "Provide a title or status to update.",
  });

export async function GET(_: Request, context: { params: Promise<{ workspaceId: string }> }): Promise<NextResponse> {
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session?.user) {
    return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  }

  const parsedParams = paramsSchema.safeParse(await context.params);
  if (!parsedParams.success) {
    return NextResponse.json({ error: "INVALID_WORKSPACE_ID" }, { status: 400 });
  }

  const workspace = await prisma.workspace.findFirst({
    where: { id: parsedParams.data.workspaceId, ownerId: session.user.id },
    include: { artifacts: { orderBy: { createdAt: "asc" } } },
  });

  if (!workspace) {
    return NextResponse.json({ error: "WORKSPACE_NOT_FOUND" }, { status: 404 });
  }

  return NextResponse.json({
    workspace: {
      id: workspace.id,
      title: workspace.title,
      status: workspace.status,
      artifacts: workspace.artifacts.map((artifact) => ({
        id: artifact.id,
        kind: artifact.kind,
        title: artifact.title,
        content: artifact.content,
        version: artifact.version,
        updatedAt: artifact.updatedAt.toISOString(),
      })),
    },
  });
}

export async function PATCH(request: Request, context: { params: Promise<{ workspaceId: string }> }): Promise<NextResponse> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });

  const parsedParams = paramsSchema.safeParse(await context.params);
  if (!parsedParams.success) return NextResponse.json({ error: "INVALID_WORKSPACE_ID" }, { status: 400 });

  const parsedBody = updateWorkspaceSchema.safeParse(await request.json());
  if (!parsedBody.success) {
    return NextResponse.json({ error: "INVALID_REQUEST", details: parsedBody.error.flatten() }, { status: 400 });
  }

  const updated = await prisma.workspace.updateMany({
    where: { id: parsedParams.data.workspaceId, ownerId: session.user.id },
    data: parsedBody.data,
  });
  if (updated.count !== 1) return NextResponse.json({ error: "WORKSPACE_NOT_FOUND" }, { status: 404 });

  const workspace = await prisma.workspace.findFirstOrThrow({
    where: { id: parsedParams.data.workspaceId, ownerId: session.user.id },
    select: { id: true, status: true, title: true, updatedAt: true },
  });
  await new PrismaAuditRepository().append({
    action: parsedBody.data.status === "ARCHIVED" ? "WORKSPACE_ARCHIVED" : "WORKSPACE_UPDATED",
    actorId: session.user.id,
    metadata: { changedFields: Object.keys(parsedBody.data), status: workspace.status },
    resourceId: workspace.id,
    resourceType: "Workspace",
    workspaceId: workspace.id,
  });
  return NextResponse.json({ workspace: { ...workspace, updatedAt: workspace.updatedAt.toISOString() } });
}
