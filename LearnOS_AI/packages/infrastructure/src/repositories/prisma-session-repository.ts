import type { SessionRecord, SessionRepository } from "@learnos/application";
import type { UserId, WorkspaceId } from "@learnos/domain";
import type { Prisma } from "@prisma/client";

import { prisma } from "../prisma/client.js";

export class PrismaSessionRepository implements SessionRepository {
  async findByToken(token: string): Promise<SessionRecord | null> {
    return prisma.session.findUnique({
      where: { token },
      select: { id: true, userId: true, activeWorkspaceId: true, expiresAt: true },
    });
  }

  async setActiveWorkspace(
    sessionId: string,
    userId: UserId,
    workspaceId: WorkspaceId,
  ): Promise<SessionRecord | null> {
    const result: Prisma.BatchPayload = await prisma.session.updateMany({
      where: {
        id: sessionId,
        userId,
        activeWorkspace: { is: { ownerId: userId, id: workspaceId } },
      },
      data: { activeWorkspaceId: workspaceId },
    });

    return result.count === 1 ? this.findById(sessionId) : null;
  }

  async invalidate(sessionId: string, userId: UserId): Promise<boolean> {
    const result: Prisma.BatchPayload = await prisma.session.deleteMany({
      where: { id: sessionId, userId },
    });

    return result.count === 1;
  }

  private async findById(id: string): Promise<SessionRecord | null> {
    return prisma.session.findUnique({
      where: { id },
      select: { id: true, userId: true, activeWorkspaceId: true, expiresAt: true },
    });
  }
}
