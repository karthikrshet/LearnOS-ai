import type { AgentRun, AgentRunId, UserId, WorkspaceId } from "@learnos/domain";

export interface AgentRunRepository {
  findByIdForRequester(id: AgentRunId, requesterId: UserId): Promise<AgentRun | null>;
  listByWorkspaceForOwner(workspaceId: WorkspaceId, ownerId: UserId): Promise<readonly AgentRun[]>;
}
