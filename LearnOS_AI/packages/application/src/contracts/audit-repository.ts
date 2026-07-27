import type { UserId, WorkspaceId } from "@learnos/domain";

export interface AuditEvent {
  action: string;
  resourceType: string;
  resourceId?: string;
  actorId?: UserId;
  workspaceId?: WorkspaceId;
  ipAddress?: string;
  userAgent?: string;
  requestId?: string;
  metadata?: Record<string, unknown>;
}

export interface AuditRepository { append(event: AuditEvent): Promise<void>; }
