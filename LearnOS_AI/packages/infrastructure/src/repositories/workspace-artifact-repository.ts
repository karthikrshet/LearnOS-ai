import type { WorkspaceArtifact, WorkspaceArtifactKind } from "@prisma/client";

import { prisma } from "../prisma/client.js";

export type CreateWorkspaceArtifactInput = {
  content: string;
  kind: WorkspaceArtifactKind;
  title: string;
  workspaceId: string;
};

export type UpdateWorkspaceArtifactInput = {
  content?: string;
  title?: string;
  version?: number;
};

export class WorkspaceArtifactRepository {
  create(data: CreateWorkspaceArtifactInput): Promise<WorkspaceArtifact> {
    return prisma.workspaceArtifact.create({ data });
  }

  findByWorkspace(workspaceId: string): Promise<WorkspaceArtifact[]> {
    return prisma.workspaceArtifact.findMany({
      where: { workspaceId },
      orderBy: { updatedAt: "desc" },
    });
  }

  update(id: string, data: UpdateWorkspaceArtifactInput): Promise<WorkspaceArtifact> {
    return prisma.workspaceArtifact.update({ where: { id }, data });
  }

  delete(id: string): Promise<WorkspaceArtifact> {
    return prisma.workspaceArtifact.delete({ where: { id } });
  }
}
