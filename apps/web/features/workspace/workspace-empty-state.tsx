import { FolderTree } from "lucide-react";

export function WorkspaceEmptyState() {
  return (
    <div className="grid min-h-80 place-items-center rounded-lg border border-dashed p-8 text-center">
      <div>
        <FolderTree className="mx-auto size-6 text-muted-foreground" />
        <p className="mt-3 text-sm font-medium">Your workspace explorer will appear here.</p>
        <p className="mt-1 text-sm text-muted-foreground">Generate a learning workspace to populate its file tree.</p>
      </div>
    </div>
  );
}
