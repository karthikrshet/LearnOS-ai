import type { UserId, WorkspaceId } from "@learnos/domain";

export interface SessionRecord {
  id: string;
  userId: UserId;
  activeWorkspaceId: WorkspaceId | null;
  expiresAt: Date;
}

export interface SessionRepository {
  findByToken(token: string): Promise<SessionRecord | null>;
  setActiveWorkspace(sessionId: string, userId: UserId, workspaceId: WorkspaceId): Promise<SessionRecord | null>;
  invalidate(sessionId: string, userId: UserId): Promise<boolean>;
}
