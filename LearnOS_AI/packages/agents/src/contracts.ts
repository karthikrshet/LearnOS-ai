import { z } from "zod";
import type { AgentType, AiProvider } from "@learnos/domain";
import { budgetSchema, providerPreferenceSchema } from "./provider.js";
import type { tokenUsageSchema } from "./provider.js";
export const agentInputSchema=z.object({userId:z.string().min(1),workspaceId:z.string().min(1),goal:z.string().min(1),context:z.record(z.unknown()).default({})});
export const orchestrationInputSchema=z.object({userId:z.string().min(1),workspaceId:z.string().min(1).optional(),goal:z.string().min(1),providerPreference:providerPreferenceSchema.optional(),budget:budgetSchema});
export type AgentInput=z.infer<typeof agentInputSchema>;
export type OrchestrationInput=z.infer<typeof orchestrationInputSchema>;
export interface AgentResult<T extends z.ZodType> { agent:AgentType; provider:AiProvider; model:string; output:z.infer<T>; usage:z.infer<typeof tokenUsageSchema>; }
export interface LearnOSAgent<TInput,TOutput> { readonly type:AgentType; readonly inputSchema:z.ZodType<TInput,z.ZodTypeDef,unknown>; readonly outputSchema:z.ZodType<TOutput>; execute(input:TInput):Promise<TOutput>; }
