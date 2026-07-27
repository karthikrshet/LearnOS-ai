import { auth } from "@learnos/auth";
import { prisma } from "@learnos/infrastructure";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";

import { PageHeader } from "@/components/shared/page-header";
import { WorkspaceExplorer } from "@/features/workspace/workspace-explorer";

type WorkspacePageProps = {
  params: Promise<{ workspaceId: string }>;
};

export default async function WorkspacePage({ params }: WorkspacePageProps) {
  const [{ workspaceId }, session] = await Promise.all([params, auth.api.getSession({ headers: await headers() })]);

  if (!session?.user) {
    redirect("/sign-in");
  }

  const workspace = await prisma.workspace.findFirst({
    where: { id: workspaceId, ownerId: session.user.id },
    include: { artifacts: { orderBy: { createdAt: "asc" } } },
  });

  if (!workspace) {
    notFound();
  }

  return (
    <>
      <PageHeader description="Review the generated files and use the Codex prompt pack to start building." title={workspace.title} />
      <WorkspaceExplorer
        workspaceId={workspace.id}
        artifacts={workspace.artifacts.map((artifact) => ({
          id: artifact.id,
          title: artifact.title,
          content: artifact.content,
          updatedAt: artifact.updatedAt.toISOString(),
          version: artifact.version,
        }))}
      />
    </>
  );
}
