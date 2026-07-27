import type { AgentType, UserId, WorkspaceId } from "@learnos/domain";

export interface TokenUsageSummary {
  inputTokens: number;
  outputTokens: number;
  cachedTokens: number;
  totalTokens: number;
  estimatedCostUsd: string;
}

export interface TokenUsageRepository {
  summarizeForUser(userId: UserId, from: Date, to: Date): Promise<TokenUsageSummary>;
  summarizeForWorkspace(workspaceId: WorkspaceId, from: Date, to: Date): Promise<TokenUsageSummary>;
  summarizeForAgent(userId: UserId, agentType: AgentType, from: Date, to: Date): Promise<TokenUsageSummary>;
}
