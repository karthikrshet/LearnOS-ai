export const roles = ["SUPER_ADMIN", "ADMIN", "STUDENT", "MENTOR"] as const;
export type Role = (typeof roles)[number];

export const goalStatuses = ["DRAFT", "ACTIVE", "ARCHIVED", "COMPLETED"] as const;
export type GoalStatus = (typeof goalStatuses)[number];

export const workspaceStatuses = ["DRAFT", "QUEUED", "GENERATING", "READY", "FAILED", "ARCHIVED"] as const;
export type WorkspaceStatus = (typeof workspaceStatuses)[number];

export const agentTypes = [
  "CAREER_PLANNER",
  "LEARNING_MENTOR",
  "PROJECT_GENERATOR",
  "ARCHITECT",
  "CODEX_PLANNER",
  "INTERVIEW_COACH",
  "LECTURE_ASSISTANT"
] as const;
export type AgentType = (typeof agentTypes)[number];

export const agentRunStatuses = ["QUEUED", "RUNNING", "SUCCEEDED", "FAILED", "CANCELLED"] as const;
export type AgentRunStatus = (typeof agentRunStatuses)[number];

export const aiProviders = ["OPENAI", "ANTHROPIC", "GOOGLE"] as const;
export type AiProvider = (typeof aiProviders)[number];
