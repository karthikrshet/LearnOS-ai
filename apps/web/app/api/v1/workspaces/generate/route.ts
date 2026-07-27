import { createHash, randomUUID } from "node:crypto";

import {
  ArchitectAgent,
  ArchitectureRenderer,
  CareerPlannerAgent,
  CodexPlannerAgent,
  CodexPromptsRenderer,
  defaultGenerationBudget,
  OpenAIProvider,
  ProjectGeneratorAgent,
  ProjectPlanRenderer,
  RoadmapRenderer,
  TasksRenderer,
} from "@learnos/agents";
import { auth } from "@learnos/auth";
import { PrismaAuditRepository, prisma, WorkspaceArtifactRepository } from "@learnos/infrastructure";
import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";

const requestSchema = z.object({ goal: z.string().trim().min(10).max(2_000) });
const idempotencyKeySchema = z.string().uuid();

type GenerationStage =
  | "CREATING_WORKSPACE"
  | "CAREER_PLANNER"
  | "PROJECT_GENERATOR"
  | "ARCHITECT"
  | "CODEX_PLANNER"
  | "BUILDING_ARTIFACTS"
  | "FINALIZING";
type GenerationEvent =
  | { type: "stage"; stage: GenerationStage; status: "COMPLETE" | "RUNNING"; workspaceId?: string }
  | { type: "complete"; workspaceId: string }
  | { type: "error"; error: "GENERATION_FAILED" };

function toEvent(event: GenerationEvent): Uint8Array {
  return new TextEncoder().encode(`${JSON.stringify(event)}\n`);
}

async function findExistingGeneration(idempotencyKey: string, userId: string): Promise<NextResponse | null> {
  const existing = await prisma.agentRun.findUnique({
    where: { idempotencyKey },
    select: { requestedById: true, workspaceId: true },
  });

  if (!existing || existing.requestedById !== userId) return null;
  if (!existing.workspaceId) return NextResponse.json({ error: "GENERATION_IN_PROGRESS" }, { status: 409 });
  return NextResponse.json({ error: "GENERATION_IN_PROGRESS", workspaceId: existing.workspaceId }, { status: 409 });
}

export async function POST(request: Request): Promise<Response> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user || !session.session) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });

  const idempotencyKey = idempotencyKeySchema.safeParse(request.headers.get("idempotency-key"));
  if (!idempotencyKey.success) return NextResponse.json({ error: "IDEMPOTENCY_KEY_REQUIRED" }, { status: 400 });

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json({ error: "INVALID_JSON" }, { status: 400 });
  }

  const body = requestSchema.safeParse(rawBody);
  if (!body.success) return NextResponse.json({ error: "INVALID_REQUEST", details: body.error.flatten() }, { status: 400 });

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return NextResponse.json({ error: "AI_PROVIDER_UNAVAILABLE" }, { status: 503 });

  const model = process.env.OPENAI_MODEL ?? "gpt-5";
  const promptHash = createHash("sha256").update(body.data.goal).digest("hex");
  let created: { goal: { id: string }; marker: { id: string }; workspace: { id: string } };

  try {
    created = await prisma.$transaction(async (transaction) => {
      const marker = await transaction.agentRun.create({
        data: {
          agentType: "CAREER_PLANNER",
          budgetDecision: { kind: "WORKSPACE_GENERATION_IDEMPOTENCY" } as never,
          idempotencyKey: idempotencyKey.data,
          input: { goal: body.data.goal } as never,
          model,
          promptHash,
          promptTemplateKey: "WORKSPACE_GENERATION",
          promptVersion: "1",
          provider: "OPENAI",
          requestedById: session.user.id,
          status: "QUEUED",
        },
        select: { id: true },
      });
      const goal = await transaction.goal.create({
        data: { userId: session.user.id, title: body.data.goal, status: "ACTIVE" },
        select: { id: true },
      });
      const workspace = await transaction.workspace.create({
        data: {
          goalId: goal.id,
          ownerId: session.user.id,
          slug: `workspace-${randomUUID()}`,
          status: "GENERATING",
          title: body.data.goal.slice(0, 240),
        },
        select: { id: true },
      });
      await Promise.all([
        transaction.agentRun.update({
          where: { id: marker.id },
          data: { workspaceId: workspace.id, status: "RUNNING", startedAt: new Date() },
        }),
        transaction.session.updateMany({
          where: { id: session.session.id, userId: session.user.id },
          data: { activeWorkspaceId: workspace.id },
        }),
      ]);
      return { goal, marker, workspace };
    });
  } catch {
    const existingResponse = await findExistingGeneration(idempotencyKey.data, session.user.id);
    if (existingResponse) return existingResponse;
    return NextResponse.json({ error: "WORKSPACE_INITIALIZATION_FAILED" }, { status: 500 });
  }

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      const emit = (event: GenerationEvent): void => controller.enqueue(toEvent(event));
      const run = async (): Promise<void> => {
        try {
          emit({ type: "stage", stage: "CREATING_WORKSPACE", status: "COMPLETE", workspaceId: created.workspace.id });
          const provider = new OpenAIProvider(apiKey, model);
          const budget = defaultGenerationBudget();
          const agentInput = { userId: session.user.id, workspaceId: created.workspace.id, goal: body.data.goal };

          emit({ type: "stage", stage: "CAREER_PLANNER", status: "RUNNING" });
          const roadmap = await new CareerPlannerAgent(provider, model, budget).execute({ ...agentInput, context: {} });
          emit({ type: "stage", stage: "CAREER_PLANNER", status: "COMPLETE" });

          emit({ type: "stage", stage: "PROJECT_GENERATOR", status: "RUNNING" });
          const projects = await new ProjectGeneratorAgent(provider, model, budget).execute({ ...agentInput, context: { roadmap } });
          emit({ type: "stage", stage: "PROJECT_GENERATOR", status: "COMPLETE" });

          emit({ type: "stage", stage: "ARCHITECT", status: "RUNNING" });
          const architecture = await new ArchitectAgent(provider, model, budget).execute({ ...agentInput, context: { projects, roadmap } });
          emit({ type: "stage", stage: "ARCHITECT", status: "COMPLETE" });

          emit({ type: "stage", stage: "CODEX_PLANNER", status: "RUNNING" });
          const plan = await new CodexPlannerAgent(provider, model, budget).execute({ ...agentInput, context: { architecture, projects, roadmap } });
          emit({ type: "stage", stage: "CODEX_PLANNER", status: "COMPLETE" });

          emit({ type: "stage", stage: "BUILDING_ARTIFACTS", status: "RUNNING" });
          const artifacts = new WorkspaceArtifactRepository();
          await Promise.all([
            artifacts.create({ workspaceId: created.workspace.id, kind: "ROADMAP", title: "ROADMAP.md", content: new RoadmapRenderer().render(roadmap) }),
            artifacts.create({ workspaceId: created.workspace.id, kind: "PROJECT_PLAN", title: "PROJECT_PLAN.md", content: new ProjectPlanRenderer().render(projects) }),
            artifacts.create({ workspaceId: created.workspace.id, kind: "ARCHITECTURE", title: "ARCHITECTURE.md", content: new ArchitectureRenderer().render(architecture) }),
            artifacts.create({ workspaceId: created.workspace.id, kind: "TASKS", title: "TASKS.md", content: new TasksRenderer().render(plan) }),
            artifacts.create({ workspaceId: created.workspace.id, kind: "CODEX_PROMPTS", title: "CODEX_PROMPTS.md", content: new CodexPromptsRenderer().render(plan) }),
          ]);
          emit({ type: "stage", stage: "BUILDING_ARTIFACTS", status: "COMPLETE" });

          emit({ type: "stage", stage: "FINALIZING", status: "RUNNING" });
          await prisma.$transaction([
            prisma.workspace.update({ where: { id: created.workspace.id }, data: { generatedAt: new Date(), status: "READY" } }),
            prisma.agentRun.update({
              where: { id: created.marker.id },
              data: { completedAt: new Date(), output: { workspaceId: created.workspace.id } as never, status: "SUCCEEDED" },
            }),
          ]);
          await new PrismaAuditRepository().append({
            action: "WORKSPACE_GENERATED",
            actorId: session.user.id,
            metadata: { artifactCount: 5, goalId: created.goal.id, idempotencyKey: idempotencyKey.data },
            resourceId: created.workspace.id,
            resourceType: "Workspace",
            workspaceId: created.workspace.id,
          });
          emit({ type: "stage", stage: "FINALIZING", status: "COMPLETE" });
          emit({ type: "complete", workspaceId: created.workspace.id });
        } catch {
          await prisma.$transaction([
            prisma.workspace.update({ where: { id: created.workspace.id }, data: { status: "FAILED" } }),
            prisma.agentRun.update({
              where: { id: created.marker.id },
              data: { completedAt: new Date(), errorCode: "GENERATION_FAILED", errorMessage: "Workspace generation failed", status: "FAILED" },
            }),
          ]);
          await new PrismaAuditRepository().append({
            action: "WORKSPACE_GENERATION_FAILED",
            actorId: session.user.id,
            resourceId: created.workspace.id,
            resourceType: "Workspace",
            workspaceId: created.workspace.id,
          });
          emit({ type: "error", error: "GENERATION_FAILED" });
        } finally {
          controller.close();
        }
      };
      void run();
    },
  });

  return new Response(stream, {
    headers: {
      "Cache-Control": "no-store, no-transform",
      Connection: "keep-alive",
      "Content-Type": "application/x-ndjson; charset=utf-8",
    },
    status: 201,
  });
}
