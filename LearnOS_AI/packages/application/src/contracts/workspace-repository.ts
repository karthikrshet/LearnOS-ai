import type { UserId, Workspace, WorkspaceId } from "@learnos/domain";

import type { Page, PaginationInput } from "./repository.js";

export interface WorkspaceRepository {
  findByIdForOwner(id: WorkspaceId, ownerId: UserId): Promise<Workspace | null>;
  listByOwner(ownerId: UserId, pagination: PaginationInput): Promise<Page<Workspace>>;
}
