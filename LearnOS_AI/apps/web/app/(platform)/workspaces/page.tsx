import { PageHeader } from "@/components/shared/page-header";
import { WorkspaceList } from "@/features/workspace/workspace-list";

export default function WorkspacesPage() {
  return (
    <>
      <PageHeader description="Open and edit the files generated for each learning goal." title="Workspaces" />
      <WorkspaceList />
    </>
  );
}
