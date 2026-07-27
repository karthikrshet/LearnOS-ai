import { auth } from "@learnos/auth";
import { prisma } from "@learnos/infrastructure";
import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";

import { createZip, sanitizeZipEntryName } from "@/lib/server/zip";

const paramsSchema = z.object({ workspaceId: z.string().cuid() });

export async function GET(_: Request, context: { params: Promise<{ workspaceId: string }> }): Promise<NextResponse> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  const params = paramsSchema.safeParse(await context.params);
  if (!params.success) return NextResponse.json({ error: "INVALID_WORKSPACE_ID" }, { status: 400 });
  const workspace = await prisma.workspace.findFirst({ where: { id: params.data.workspaceId, ownerId: session.user.id }, include: { artifacts: true } });
  if (!workspace) return NextResponse.json({ error: "WORKSPACE_NOT_FOUND" }, { status: 404 });

  const archive = createZip(workspace.artifacts.map((artifact) => ({ name: artifact.title, content: artifact.content })));
  const filename = `${sanitizeZipEntryName(workspace.slug, new Set<string>())}.zip`;
  const body = archive.buffer.slice(archive.byteOffset, archive.byteOffset + archive.byteLength) as ArrayBuffer;
  return new NextResponse(body, { headers: { "Content-Type": "application/zip", "Content-Disposition": `attachment; filename="${filename}"`, "Cache-Control": "private, no-store" } });
}
