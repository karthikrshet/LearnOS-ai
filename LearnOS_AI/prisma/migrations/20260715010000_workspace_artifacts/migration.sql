CREATE TYPE "public"."WorkspaceArtifactKind" AS ENUM ('ROADMAP', 'PROJECT_PLAN', 'ARCHITECTURE', 'TASKS', 'CODEX_PROMPTS');
CREATE TABLE "public"."WorkspaceArtifact" ("id" TEXT NOT NULL, "workspaceId" TEXT NOT NULL, "kind" "public"."WorkspaceArtifactKind" NOT NULL, "title" VARCHAR(240) NOT NULL, "content" TEXT NOT NULL, "version" INTEGER NOT NULL DEFAULT 1, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL, CONSTRAINT "WorkspaceArtifact_pkey" PRIMARY KEY ("id"));
CREATE UNIQUE INDEX "WorkspaceArtifact_workspaceId_kind_key" ON "public"."WorkspaceArtifact"("workspaceId", "kind");
CREATE INDEX "WorkspaceArtifact_workspaceId_updatedAt_idx" ON "public"."WorkspaceArtifact"("workspaceId", "updatedAt");
ALTER TABLE "public"."WorkspaceArtifact" ADD CONSTRAINT "WorkspaceArtifact_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "public"."Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;
