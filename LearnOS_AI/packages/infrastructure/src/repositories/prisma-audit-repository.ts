import type { AuditEvent, AuditRepository } from "@learnos/application";
import type { Prisma } from "@prisma/client";

import { prisma } from "../prisma/client.js";

function toInputJsonObject(metadata: Record<string, unknown> | undefined): Prisma.InputJsonObject | undefined {
  if (metadata === undefined) {
    return undefined;
  }

  return JSON.parse(JSON.stringify(metadata)) as Prisma.InputJsonObject;
}

export class PrismaAuditRepository implements AuditRepository {
  async append(event: AuditEvent): Promise<void> {
    await prisma.auditLog.create({
      data: {
        actorType: event.actorId ? "USER" : "SYSTEM",
        actorId: event.actorId,
        action: event.action,
        resourceType: event.resourceType,
        resourceId: event.resourceId,
        workspaceId: event.workspaceId,
        ipAddress: event.ipAddress,
        userAgent: event.userAgent,
        requestId: event.requestId,
        metadata: toInputJsonObject(event.metadata),
      },
    });
  }
}
