import { createHash, randomUUID } from "node:crypto";

import { InterviewCoachAgent, interviewCoachOutputSchema, OpenAIProvider } from "@learnos/agents";
import { auth } from "@learnos/auth";
import { PrismaAuditRepository, prisma } from "@learnos/infrastructure";
import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";

const requestSchema = z.object({
  focus: z.enum(["BEHAVIORAL", "SYSTEM_DESIGN", "TECHNICAL", "MIXED"]).default("MIXED"),
  workspaceId: z.string().cuid(),
});

function checksum(content: string): string {
  return createHash("sha256").update(content).digest("hex");
}

function renderInterviewPack(output: z.infer<typeof interviewCoachOutputSchema>): string {
  return `# Interview Preparation\n\n## Candidate Brief\n\n${output.candidateBrief}\n\n## Talking Points\n\n${output.talkingPoints.map((item) => `### ${item.title}\n\n${item.description}`).join("\n\n")}\n\n## Practice Questions\n\n${output.questions.map((item, index) => `### ${index + 1}. ${item.question}\n\n**Category:** ${item.category}\n\n**What good looks like:** ${item.whatGoodLooksLike}\n\n**Practice guidance:** ${item.practiceGuidance}`).join("\n\n")}\n\n## Mock Interview Plan\n\n${output.mockInterviewPlan.map((item) => `### ${item.title}\n\n${item.description}`).join("\n\n")}`;
}

export async function POST(request: Request): Promise<NextResponse> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "INVALID_JSON" }, { status: 400 });
  }
  const parsed = requestSchema.safeParse(payload);
  if (!parsed.success) return NextResponse.json({ error: "INVALID_REQUEST", details: parsed.error.flatten() }, { status: 400 });

  const workspace = await prisma.workspace.findFirst({
    where: { id: parsed.data.workspaceId, ownerId: session.user.id },
    include: { artifacts: { orderBy: { createdAt: "asc" }, select: { content: true, title: true } } },
  });
  if (!workspace) return NextResponse.json({ error: "WORKSPACE_NOT_FOUND" }, { status: 404 });
  if (!workspace.artifacts.length) return NextResponse.json({ error: "WORKSPACE_NOT_READY" }, { status: 409 });

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return NextResponse.json({ error: "AI_PROVIDER_UNAVAILABLE" }, { status: 503 });

  try {
    const model = process.env.OPENAI_MODEL ?? "gpt-5";
    const agent = new InterviewCoachAgent(new OpenAIProvider(apiKey, model), model, {
      maxEstimatedCostUsd: 2,
      maxInputTokens: 24_000,
      maxOutputTokens: 6_000,
    });
    const output = await agent.execute({
      userId: session.user.id,
      workspaceId: workspace.id,
      goal: workspace.title,
      context: {
        focus: parsed.data.focus,
        workspaceArtifacts: workspace.artifacts.map((artifact) => ({ content: artifact.content.slice(0, 12_000), title: artifact.title })),
      },
    });
    const packId = randomUUID();
    const content = renderInterviewPack(output);
    await prisma.workspaceFile.create({
      data: { workspaceId: workspace.id, kind: "INTERVIEW_PREP", path: `interview/${packId}/INTERVIEW_PREP.md`, content, checksum: checksum(content), isGenerated: true },
    });
    await new PrismaAuditRepository().append({
      action: "INTERVIEW_PREP_GENERATED",
      actorId: session.user.id,
      metadata: { focus: parsed.data.focus, packId },
      resourceId: packId,
      resourceType: "InterviewPreparation",
      workspaceId: workspace.id,
    });
    return NextResponse.json({ packId, preparation: interviewCoachOutputSchema.parse(output) }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "INTERVIEW_PREP_GENERATION_FAILED" }, { status: 500 });
  }
}
