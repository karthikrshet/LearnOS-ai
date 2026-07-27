import { auth } from "@learnos/auth";
import { prisma } from "@learnos/infrastructure";
import { headers } from "next/headers";
import { NextResponse } from "next/server";

export async function GET(): Promise<NextResponse> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  const workspaces = await prisma.workspace.findMany({
    where: { ownerId: session.user.id },
    select: { id: true, title: true, status: true, updatedAt: true, _count: { select: { artifacts: true } } },
    orderBy: { updatedAt: "desc" },
  });
  return NextResponse.json({ workspaces: workspaces.map((workspace) => ({ ...workspace, updatedAt: workspace.updatedAt.toISOString() })) });
}
