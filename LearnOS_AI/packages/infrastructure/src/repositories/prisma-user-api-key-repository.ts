import type { AiProvider, ApiKeyStatus, UserApiKey } from "@prisma/client";

import { prisma } from "../prisma/client.js";

export type CreateUserApiKeyInput = {
  authTag: string;
  ciphertext: string;
  iv: string;
  keyFingerprint: string;
  label: string;
  provider: AiProvider;
  userId: string;
};

export class PrismaUserApiKeyRepository {
  create(data: CreateUserApiKeyInput): Promise<UserApiKey> {
    return prisma.userApiKey.create({ data });
  }

  findActive(userId: string, provider: AiProvider): Promise<UserApiKey | null> {
    return prisma.userApiKey.findFirst({
      where: { userId, provider, status: "ACTIVE" },
      orderBy: { updatedAt: "desc" },
    });
  }

  listForUser(userId: string): Promise<UserApiKey[]> {
    return prisma.userApiKey.findMany({
      where: { userId },
      orderBy: { updatedAt: "desc" },
    });
  }

  updateStatus(id: string, userId: string, status: ApiKeyStatus): Promise<{ count: number }> {
    return prisma.userApiKey.updateMany({
      where: { id, userId },
      data: { status, revokedAt: status === "REVOKED" ? new Date() : null },
    });
  }
}
