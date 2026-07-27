import type { GoalId, UserId, WorkspaceId, WorkspaceStatus } from "../types/index.js";

export interface Workspace {
  id: WorkspaceId;
  ownerId: UserId;
  goalId: GoalId | null;
  title: string;
  slug: string;
  status: WorkspaceStatus;
  generationVersion: number;
  metadata: Record<string, unknown> | null;
  generatedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}
