import { createHash } from "node:crypto";
import type { z } from "zod";
import type { AgentType } from "@learnos/domain";
import { prisma } from "@learnos/infrastructure/prisma";
import { agentInputSchema, type AgentInput, type LearnOSAgent } from "./contracts.js";
import { AiBudgetExceededError, type OpenAIProvider } from "./openai-provider.js";
import type { UsageBudget } from "./provider.js";

const defaultDailyTokenLimit = 500_000;
const defaultMonthlyTokenLimit = 3_000_000;
const defaultDailyRequestLimit = 80;

function startOfDay(): Date {
  const value = new Date();
  value.setHours(0, 0, 0, 0);
  return value;
}

function startOfMonth(): Date {
  const value = new Date();
  value.setDate(1);
  value.setHours(0, 0, 0, 0);
  return value;
}

export abstract class StructuredAgent<TOutput> implements LearnOSAgent<AgentInput,TOutput> {
  abstract readonly type: AgentType;
  readonly inputSchema=agentInputSchema; abstract readonly outputSchema:z.ZodType<TOutput>; abstract readonly system:string;
  constructor(protected readonly provider:OpenAIProvider, protected readonly model:string, protected readonly budget:UsageBudget) {}
  async execute(raw:AgentInput):Promise<TOutput> {
    const input=this.inputSchema.parse(raw);
    const prompt=JSON.stringify({goal:input.goal,context:input.context});
    const promptHash=createHash("sha256").update(prompt).digest("hex");
    const estimatedInputTokens = await this.provider.countTokens(`${this.system}\n${prompt}`, this.model);
    const dailyTokenLimit = this.budget.dailyTokenLimit ?? defaultDailyTokenLimit;
    const monthlyTokenLimit = this.budget.monthlyTokenLimit ?? defaultMonthlyTokenLimit;
    if (estimatedInputTokens > this.budget.maxInputTokens) throw new AiBudgetExceededError("AI input exceeds the configured token limit.");

    const [dailyRequestCount, dailyUsage, monthlyUsage] = await Promise.all([
      prisma.agentRun.count({ where: { createdAt: { gte: startOfDay() }, requestedById: input.userId } }),
      prisma.tokenUsageEvent.aggregate({ _sum: { totalTokens: true }, where: { createdAt: { gte: startOfDay() }, userId: input.userId } }),
      prisma.tokenUsageEvent.aggregate({ _sum: { totalTokens: true }, where: { createdAt: { gte: startOfMonth() }, userId: input.userId } }),
    ]);
    if (dailyRequestCount >= defaultDailyRequestLimit) throw new AiBudgetExceededError("Daily AI request limit reached.");

    const projectedTokens = estimatedInputTokens + this.budget.maxOutputTokens;
    if ((dailyUsage._sum.totalTokens ?? 0) + projectedTokens > dailyTokenLimit) throw new AiBudgetExceededError("Daily AI token limit reached.");
    if ((monthlyUsage._sum.totalTokens ?? 0) + projectedTokens > monthlyTokenLimit) throw new AiBudgetExceededError("Monthly AI token limit reached.");

    const run=await prisma.agentRun.create({data:{workspaceId:input.workspaceId,requestedById:input.userId,agentType:this.type,provider:"OPENAI",model:this.model,promptTemplateKey:this.type,promptVersion:"1",promptHash,input:{goal:input.goal,context:input.context} as never,budgetDecision:{dailyTokenLimit,estimatedInputTokens,monthlyTokenLimit,projectedTokens} as never,status:"RUNNING"}});
    try {
      const result=await this.provider.generateStructuredOutput({model:this.model,system:this.system,prompt,schema:this.outputSchema,budget:this.budget});
      await prisma.$transaction([prisma.agentRun.update({where:{id:run.id},data:{status:"SUCCEEDED",output:result.value as never,completedAt:new Date()}}),prisma.tokenUsageEvent.create({data:{userId:input.userId,workspaceId:input.workspaceId,agentRunId:run.id,provider:"OPENAI",model:this.model,inputTokens:result.usage.inputTokens,outputTokens:result.usage.outputTokens,cachedTokens:result.usage.cachedTokens,totalTokens:result.usage.totalTokens,estimatedCostUsd:result.usage.estimatedCostUsd,actualCostUsd:result.usage.actualCostUsd,currency:result.usage.currency,providerRequestId:result.requestId,pricingVersion:result.usage.pricingVersion,usageDate:new Date()}})]);
      return result.value;
    } catch(error:unknown) {
      await prisma.agentRun.update({where:{id:run.id},data:{status:"FAILED",errorCode:error instanceof AiBudgetExceededError?"AI_BUDGET_EXCEEDED":"AGENT_EXECUTION_FAILED",errorMessage:error instanceof Error?error.message:"Agent execution failed",completedAt:new Date()}});
      throw error;
    }
  }
}
