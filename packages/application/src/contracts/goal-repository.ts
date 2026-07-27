import type { Goal, GoalId, GoalStatus, UserId } from "@learnos/domain";

import type { Page, PaginationInput } from "./repository.js";

export interface GoalRepository {
  findByIdForOwner(id: GoalId, ownerId: UserId): Promise<Goal | null>;
  listByOwner(ownerId: UserId, pagination: PaginationInput, status?: GoalStatus): Promise<Page<Goal>>;
}
