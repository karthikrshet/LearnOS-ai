import type { GoalId, GoalStatus, UserId } from "../types/index.js";

export interface Goal {
  id: GoalId;
  userId: UserId;
  title: string;
  description: string | null;
  status: GoalStatus;
  metadata: Record<string, unknown> | null;
  createdAt: Date;
  updatedAt: Date;
}
