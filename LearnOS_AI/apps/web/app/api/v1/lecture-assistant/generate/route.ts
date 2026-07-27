import { createHash, randomUUID } from "node:crypto";

import { LectureAssistantAgent, lectureAssistantOutputSchema, OpenAIProvider } from "@learnos/agents";
import { auth } from "@learnos/auth";
import { PrismaAuditRepository, prisma } from "@learnos/infrastructure";
import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";

const requestSchema = z.object({
  content: z.string().trim().min(100, "Add at least 100 characters of lecture material.").max(48_000),
  title: z.string().trim().min(3).max(160).default("Lecture study pack"),
  workspaceId: z.string().cuid(),
});

function checksum(content: string): string {
  return createHash("sha256").update(content).digest("hex");
}

function renderNotes(output: z.infer<typeof lectureAssistantOutputSchema>): string {
  return `# Study Notes\n\n## Summary\n\n${output.summary}\n\n${output.notes.map((topic) => `## ${topic.heading}\n\n${topic.points.map((point) => `- ${point}`).join("\n")}`).join("\n\n")}`;
}

function renderFlashcards(output: z.infer<typeof lectureAssistantOutputSchema>): string {
  return `# Flashcards\n\n${output.flashcards.map((card, index) => `## ${index + 1}. ${card.front}\n\n${card.back}`).join("\n\n")}`;
}

function renderQuiz(output: z.infer<typeof lectureAssistantOutputSchema>): string {
  return `# Quiz\n\n${output.quiz.map((item, index) => `## ${index + 1}. ${item.question}\n\n**Answer:** ${item.answer}\n\n${item.explanation}`).join("\n\n")}`;
}

function renderViva(output: z.infer<typeof lectureAssistantOutputSchema>): string {
  return `# Viva Questions\n\n${output.vivaQuestions.map((item, index) => `## ${index + 1}. ${item.question}\n\n${item.guidance}`).join("\n\n")}`;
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
    select: { id: true },
  });
  if (!workspace) return NextResponse.json({ error: "WORKSPACE_NOT_FOUND" }, { status: 404 });

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return NextResponse.json({ error: "AI_PROVIDER_UNAVAILABLE" }, { status: 503 });

  try {
    const model = process.env.OPENAI_MODEL ?? "gpt-5";
    const provider = new OpenAIProvider(apiKey, model);
    const agent = new LectureAssistantAgent(provider, model, {
      maxEstimatedCostUsd: 2,
      maxInputTokens: 20_000,
      maxOutputTokens: 6_000,
    });
    const output = await agent.execute({
      userId: session.user.id,
      workspaceId: workspace.id,
      goal: parsed.data.title,
      context: { lectureMaterial: parsed.data.content },
    });
    const packId = randomUUID();
    const prefix = `lecture/${packId}`;
    const files = [
      { content: parsed.data.content, path: `${prefix}/SOURCE.txt` },
      { content: JSON.stringify({ studyPack: output, title: parsed.data.title }), path: `${prefix}/STUDY_PACK.json` },
      { content: renderNotes(output), path: `${prefix}/NOTES.md` },
      { content: renderFlashcards(output), path: `${prefix}/FLASHCARDS.md` },
      { content: renderQuiz(output), path: `${prefix}/QUIZ.md` },
      { content: renderViva(output), path: `${prefix}/VIVA_QUESTIONS.md` },
    ];
    await prisma.workspaceFile.createMany({
      data: files.map((file) => ({
        workspaceId: workspace.id,
        kind: "CUSTOM",
        path: file.path,
        content: file.content,
        checksum: checksum(file.content),
        isGenerated: true,
      })),
    });
    await new PrismaAuditRepository().append({
      action: "LECTURE_STUDY_PACK_GENERATED",
      actorId: session.user.id,
      metadata: { packId, title: parsed.data.title },
      resourceId: packId,
      resourceType: "LectureStudyPack",
      workspaceId: workspace.id,
    });
    return NextResponse.json({ packId, studyPack: lectureAssistantOutputSchema.parse(output), workspaceId: workspace.id }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "LECTURE_GENERATION_FAILED" }, { status: 500 });
  }
}
