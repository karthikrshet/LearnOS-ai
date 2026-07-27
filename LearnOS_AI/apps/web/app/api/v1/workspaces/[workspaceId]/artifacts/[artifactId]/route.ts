import { auth } from "@learnos/auth";
import { PrismaAuditRepository, prisma } from "@learnos/infrastructure";
import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";

const paramsSchema = z.object({ artifactId: z.string().cuid(), workspaceId: z.string().cuid() });
const updateSchema = z.object({ content: z.string().min(1).max(1_000_000), title: z.string().trim().min(1).max(240), version: z.number().int().positive() });

export async function PATCH(request: Request, context: { params: Promise<{ artifactId: string; workspaceId: string }> }): Promise<NextResponse> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  const params = paramsSchema.safeParse(await context.params);
  const body = updateSchema.safeParse(await request.json());
  if (!params.success) return NextResponse.json({ error: "INVALID_REQUEST", details: params.error.flatten() }, { status: 400 });
  if (!body.success) return NextResponse.json({ error: "INVALID_REQUEST", details: body.error.flatten() }, { status: 400 });

  const updated = await prisma.workspaceArtifact.updateMany({
    where: { id: params.data.artifactId, workspaceId: params.data.workspaceId, version: body.data.version, workspace: { ownerId: session.user.id } },
    data: { title: body.data.title, content: body.data.content, version: { increment: 1 } },
  });
  if (updated.count !== 1) return NextResponse.json({ error: "ARTIFACT_CONFLICT" }, { status: 409 });
  const artifact = await prisma.workspaceArtifact.findUniqueOrThrow({ where: { id: params.data.artifactId } });
  await new PrismaAuditRepository().append({ action: "WORKSPACE_ARTIFACT_UPDATED", actorId: session.user.id, resourceId: artifact.id, resourceType: "WorkspaceArtifact", workspaceId: artifact.workspaceId, metadata: { version: artifact.version } });
  return NextResponse.json({ artifact: { id: artifact.id, title: artifact.title, content: artifact.content, version: artifact.version, updatedAt: artifact.updatedAt.toISOString() } });
}
