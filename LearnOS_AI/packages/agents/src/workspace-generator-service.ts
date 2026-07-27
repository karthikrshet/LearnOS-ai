import { z } from "zod";
import type { UsageBudget } from "./provider.js";
import type { ArchitectAgent, CareerPlannerAgent, CodexPlannerAgent, ProjectGeneratorAgent } from "./learnos-agents.js";

export const workspaceGenerationInputSchema=z.object({userId:z.string().min(1),goal:z.string().min(1),workspaceId:z.string().min(1)});
export type WorkspaceGenerationInput=z.infer<typeof workspaceGenerationInputSchema>;
export interface WorkspaceGenerationResult { roadmap:Awaited<ReturnType<CareerPlannerAgent["execute"]>>; projects:Awaited<ReturnType<ProjectGeneratorAgent["execute"]>>; architecture:Awaited<ReturnType<ArchitectAgent["execute"]>>; tasks:Awaited<ReturnType<CodexPlannerAgent["execute"]>>["tasks"]; codexPrompts:Awaited<ReturnType<CodexPlannerAgent["execute"]>>["codexPrompts"]; }
export class WorkspaceGeneratorService {
  constructor(private readonly career:CareerPlannerAgent,private readonly projects:ProjectGeneratorAgent,private readonly architect:ArchitectAgent,private readonly codex:CodexPlannerAgent) {}
  async generate(raw:WorkspaceGenerationInput):Promise<WorkspaceGenerationResult> { const input=workspaceGenerationInputSchema.parse(raw); const roadmap=await this.career.execute({...input,context:{}}); const projects=await this.projects.execute({...input,context:{roadmap}}); const architecture=await this.architect.execute({...input,context:{roadmap,projects}}); const plan=await this.codex.execute({...input,context:{roadmap,projects,architecture}}); return {roadmap,projects,architecture,tasks:plan.tasks,codexPrompts:plan.codexPrompts}; }
}
export function defaultGenerationBudget():UsageBudget { return {dailyTokenLimit:500_000,maxInputTokens:100_000,maxOutputTokens:16_000,maxEstimatedCostUsd:10,monthlyTokenLimit:3_000_000}; }
