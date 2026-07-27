import OpenAI from "openai";
import type { z } from "zod";
import type { AiProviderClient, ProviderHealth, TokenUsage, UsageBudget } from "./provider.js";

export interface ProviderModel { provider:"OPENAI"; modelId:string; }
export class AiBudgetExceededError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AiBudgetExceededError";
  }
}

export class OpenAIProvider implements AiProviderClient {
  readonly provider="OPENAI" as const;
  private readonly model:ProviderModel;
  constructor(apiKey:string, modelId=process.env.OPENAI_MODEL ?? "gpt-5") { this.client=new OpenAI({apiKey}); this.model={provider:"OPENAI",modelId}; }
  private readonly client:OpenAI;
  async healthCheck():Promise<ProviderHealth> { const start=Date.now(); await this.client.models.retrieve(this.model.modelId); return {available:true,checkedAt:new Date(),latencyMs:Date.now()-start}; }
  async countTokens(text:string,_model:string):Promise<number> { return Math.ceil(text.length/4); }
  estimateCost(usage:Omit<TokenUsage,"estimatedCostUsd">,_model:string):number { return usage.inputTokens/1_000_000*1.25+usage.outputTokens/1_000_000*10; }
  async generateText(request:{model:string;system:string;prompt:string;budget:UsageBudget}):Promise<{text:string;usage:TokenUsage;requestId:string}> {
    const model = request.model || this.model.modelId;
    const inputTokens = await this.countTokens(`${request.system}\n${request.prompt}`, model);
    if (inputTokens > request.budget.maxInputTokens) throw new AiBudgetExceededError("AI input exceeds the configured token limit.");
    const projectedUsage: Omit<TokenUsage, "estimatedCostUsd"> = {
      actualCostUsd: undefined,
      cachedTokens: 0,
      currency: "USD",
      inputTokens,
      outputTokens: request.budget.maxOutputTokens,
      providerRequestId: undefined,
      pricingVersion: undefined,
      totalTokens: inputTokens + request.budget.maxOutputTokens,
    };
    if (this.estimateCost(projectedUsage, model) > request.budget.maxEstimatedCostUsd) {
      throw new AiBudgetExceededError("AI request exceeds the configured cost limit.");
    }
    const response=await this.client.responses.create({model,instructions:request.system,input:request.prompt,max_output_tokens:request.budget.maxOutputTokens});
    const input=response.usage?.input_tokens??0, output=response.usage?.output_tokens??0;
    const usage={inputTokens:input,outputTokens:output,cachedTokens:0,totalTokens:input+output,currency:"USD",actualCostUsd:undefined,providerRequestId:response.id,pricingVersion:undefined};
    return {text:response.output_text,usage:{...usage,estimatedCostUsd:this.estimateCost(usage,model)},requestId:response.id};
  }
  async generateStructuredOutput<T extends z.ZodType>(request:{model:string;system:string;prompt:string;schema:T;budget:UsageBudget}):Promise<{value:z.infer<T>;usage:TokenUsage;requestId:string}> { const generated=await this.generateText(request); return {value:request.schema.parse(JSON.parse(generated.text)),usage:generated.usage,requestId:generated.requestId}; }
}
