import type { AgentRunId, AgentRunStatus, AgentType, AiProvider, UserId, WorkspaceId } from "../types/index.js";

export interface AgentRun {
  id: AgentRunId;
  workspaceId: WorkspaceId | null;
  requestedById: UserId;
  agentType: AgentType;
  provider: AiProvider;
  model: string;
  status: AgentRunStatus;
  promptTemplateKey: string;
  promptVersion: string;
  input: Record<string, unknown>;
  output: Record<string, unknown> | null;
  createdAt: Date;
  updatedAt: Date;
}
