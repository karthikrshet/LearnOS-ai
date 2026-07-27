import { lectureAssistantOutputSchema } from "@learnos/agents";
import { auth } from "@learnos/auth";
import { prisma } from "@learnos/infrastructure";
import { headers } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";

const querySchema = z.object({ workspaceId: z.string().cuid() });
const storedStudyPackSchema = z.object({ studyPack: lectureAssistantOutputSchema, title: z.string().trim().min(1).max(160) });

export async function GET(request: NextRequest): Promise<NextResponse> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });

  const query = querySchema.safeParse({ workspaceId: request.nextUrl.searchParams.get("workspaceId") });
  if (!query.success) return NextResponse.json({ error: "INVALID_WORKSPACE_ID" }, { status: 400 });

  const files = await prisma.workspaceFile.findMany({
    where: {
      workspace: { ownerId: session.user.id },
      workspaceId: query.data.workspaceId,
      path: { endsWith: "/STUDY_PACK.json", startsWith: "lecture/" },
    },
    select: { content: true, createdAt: true, path: true },
    orderBy: { createdAt: "desc" },
  });

  const packs = files.flatMap((file) => {
    const match = /^lecture\/([^/]+)\/STUDY_PACK\.json$/.exec(file.path);
    if (!match) return [];
    try {
      const stored = storedStudyPackSchema.safeParse(JSON.parse(file.content) as unknown);
      if (!stored.success) return [];
      return [{ createdAt: file.createdAt.toISOString(), id: match[1], ...stored.data }];
    } catch {
      return [];
    }
  });

  return NextResponse.json({ packs }, { headers: { "Cache-Control": "private, no-store" } });
}
