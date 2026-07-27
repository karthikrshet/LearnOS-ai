import { auth } from "@learnos/auth";
import { ApiKeyEncryptionService, PrismaAuditRepository, PrismaUserApiKeyRepository } from "@learnos/infrastructure";
import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";

const createApiKeySchema = z.object({
  key: z.string().trim().min(16).max(1_024),
  label: z.string().trim().min(1).max(100),
  provider: z.enum(["OPENAI", "ANTHROPIC", "GOOGLE"]),
});

function getEncryptionService(): ApiKeyEncryptionService {
  const masterKey = process.env.API_KEY_ENCRYPTION_KEY;
  if (!masterKey) {
    throw new Error("API_KEY_ENCRYPTION_KEY is not configured.");
  }
  return new ApiKeyEncryptionService(masterKey);
}

export async function GET(): Promise<NextResponse> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) {
    return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  }

  const keys = await new PrismaUserApiKeyRepository().listForUser(session.user.id);
  return NextResponse.json({
    keys: keys.map((key) => ({
      id: key.id,
      provider: key.provider,
      label: key.label,
      status: key.status,
      lastUsedAt: key.lastUsedAt?.toISOString() ?? null,
      createdAt: key.createdAt.toISOString(),
    })),
  });
}

export async function POST(request: Request): Promise<NextResponse> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) {
    return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  }

  const body = createApiKeySchema.safeParse(await request.json());
  if (!body.success) {
    return NextResponse.json({ error: "INVALID_REQUEST", details: body.error.flatten() }, { status: 400 });
  }

  try {
    const encryption = getEncryptionService();
    const encrypted = encryption.encrypt(body.data.key);
    const key = await new PrismaUserApiKeyRepository().create({
      userId: session.user.id,
      provider: body.data.provider,
      label: body.data.label,
      keyFingerprint: encryption.fingerprint(body.data.key),
      ...encrypted,
    });

    await new PrismaAuditRepository().append({
      action: "API_KEY_CREATED",
      actorId: session.user.id,
      resourceId: key.id,
      resourceType: "UserApiKey",
    });

    return NextResponse.json(
      { key: { id: key.id, provider: key.provider, label: key.label, status: key.status } },
      { status: 201 },
    );
  } catch {
    return NextResponse.json({ error: "API_KEY_CREATION_FAILED" }, { status: 500 });
  }
}
