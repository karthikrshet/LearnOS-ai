import { auth, requirePermission } from "@learnos/auth";
import { prisma } from "@learnos/infrastructure";
import { headers } from "next/headers";
import { NextResponse } from "next/server";

export async function GET(): Promise<NextResponse> {
  const session = await auth.api.getSession({ headers: await headers() });
  const user = session?.user as { role?: "SUPER_ADMIN" | "ADMIN" | "MENTOR" | "STUDENT" } | undefined;

  if (!session?.user || !user?.role) {
    return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  }

  try {
    requirePermission(user.role, "admin:read");
  } catch {
    return NextResponse.json({ error: "PERMISSION_DENIED" }, { status: 403 });
  }

  const [users, workspaces, uploads, usage] = await Promise.all([
    prisma.user.count(),
    prisma.workspace.count(),
    prisma.upload.count(),
    prisma.tokenUsageEvent.aggregate({ _sum: { totalTokens: true, estimatedCostUsd: true } }),
  ]);

  return NextResponse.json({
    users,
    workspaces,
    uploads,
    tokenUsage: {
      totalTokens: usage._sum.totalTokens ?? 0,
      estimatedCostUsd: usage._sum.estimatedCostUsd?.toString() ?? "0",
    },
  });
}
