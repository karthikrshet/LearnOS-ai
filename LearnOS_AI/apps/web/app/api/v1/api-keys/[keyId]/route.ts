import { auth } from "@learnos/auth";
import { PrismaAuditRepository, PrismaUserApiKeyRepository } from "@learnos/infrastructure";
import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";

const paramsSchema = z.object({ keyId: z.string().cuid() });

export async function DELETE(_: Request, context: { params: Promise<{ keyId: string }> }): Promise<NextResponse> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) {
    return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  }

  const params = paramsSchema.safeParse(await context.params);
  if (!params.success) {
    return NextResponse.json({ error: "INVALID_API_KEY_ID" }, { status: 400 });
  }

  const result = await new PrismaUserApiKeyRepository().updateStatus(params.data.keyId, session.user.id, "REVOKED");
  if (result.count !== 1) {
    return NextResponse.json({ error: "API_KEY_NOT_FOUND" }, { status: 404 });
  }

  await new PrismaAuditRepository().append({
    action: "API_KEY_DELETED",
    actorId: session.user.id,
    resourceId: params.data.keyId,
    resourceType: "UserApiKey",
  });

  return new NextResponse(null, { status: 204 });
}
