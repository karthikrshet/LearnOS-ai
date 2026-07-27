import { auth } from "@learnos/auth";
import { prisma } from "@learnos/infrastructure";
import { headers } from "next/headers";
import { NextResponse } from "next/server";

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === "object" && value !== null && !Array.isArray(value) ? value as Record<string, unknown> : null;
}

function arrayLength(value: unknown): number {
  return Array.isArray(value) ? value.length : 0;
}

function countCareerSkills(output: unknown): number {
  const record = asRecord(output);
  if (!record) return 0;
  const roadmap = asRecord(record.roadmap);
  return arrayLength(record.skillGaps) + arrayLength(roadmap?.phases);
}

function countProjects(output: unknown): number {
  const record = asRecord(output);
  return record ? arrayLength(record.projects) + arrayLength(record.portfolioProjects) : 0;
}

function interviewReadiness(output: unknown): number {
  const record = asRecord(output);
  return record ? Math.min(100, arrayLength(record.questions) * 10) : 0;
}

export async function GET(): Promise<NextResponse> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  const userId = session.user.id;
  const [activeGoals, completedGoals, totalGoals, workspaces, usage, recentWorkspaces, recentActivity, agentRuns] = await Promise.all([
    prisma.goal.count({ where: { userId, status: "ACTIVE" } }),
    prisma.goal.count({ where: { userId, status: "COMPLETED" } }),
    prisma.goal.count({ where: { userId } }),
    prisma.workspace.count({ where: { ownerId: userId } }),
    prisma.tokenUsageEvent.aggregate({ where: { userId }, _sum: { totalTokens: true, estimatedCostUsd: true } }),
    prisma.workspace.findMany({ where: { ownerId: userId }, orderBy: { updatedAt: "desc" }, take: 5, select: { id: true, title: true, status: true, updatedAt: true } }),
    prisma.auditLog.findMany({
      where: { actorId: userId },
      orderBy: { createdAt: "desc" },
      take: 8,
      select: { action: true, createdAt: true, id: true, resourceId: true, resourceType: true, workspaceId: true },
    }),
    prisma.agentRun.findMany({
      where: { requestedById: userId, status: "SUCCEEDED", agentType: { in: ["CAREER_PLANNER", "PROJECT_GENERATOR", "INTERVIEW_COACH"] } },
      orderBy: { completedAt: "desc" },
      select: { agentType: true, output: true },
    }),
  ]);
  const skillsPlanned = agentRuns.filter((run) => run.agentType === "CAREER_PLANNER").reduce((count, run) => count + countCareerSkills(run.output), 0);
  const projectsGenerated = agentRuns.filter((run) => run.agentType === "PROJECT_GENERATOR").reduce((count, run) => count + countProjects(run.output), 0);
  const latestInterviewRun = agentRuns.find((run) => run.agentType === "INTERVIEW_COACH");
  return NextResponse.json({
    activeGoals,
    educationMetrics: {
      interviewReadiness: latestInterviewRun ? interviewReadiness(latestInterviewRun.output) : 0,
      learningProgress: totalGoals === 0 ? 0 : Math.round((completedGoals / totalGoals) * 100),
      projectsGenerated,
      skillsPlanned,
    },
    workspaces,
    tokenUsage: { totalTokens: usage._sum.totalTokens ?? 0, estimatedCostUsd: usage._sum.estimatedCostUsd?.toString() ?? "0" },
    recentWorkspaces: recentWorkspaces.map((workspace) => ({ ...workspace, updatedAt: workspace.updatedAt.toISOString() })),
    recentActivity: recentActivity.map((event) => ({ ...event, createdAt: event.createdAt.toISOString() })),
  });
}
