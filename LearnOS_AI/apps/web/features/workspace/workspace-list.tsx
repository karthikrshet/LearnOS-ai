"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Archive, ArrowUpRight, FolderKanban, RotateCcw, Search } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

type Workspace = { _count: { artifacts: number }; id: string; status: string; title: string; updatedAt: string };
type StatusFilter = "ALL" | "ARCHIVED" | "FAILED" | "GENERATING" | "READY";

async function loadWorkspaces(): Promise<Workspace[]> {
  const response = await fetch("/api/v1/workspaces");
  if (!response.ok) throw new Error("Unable to load workspaces.");
  return (await response.json() as { workspaces: Workspace[] }).workspaces;
}

async function updateWorkspace(workspaceId: string, status: "ARCHIVED" | "READY"): Promise<void> {
  const response = await fetch(`/api/v1/workspaces/${workspaceId}`, {
    body: JSON.stringify({ status }),
    headers: { "Content-Type": "application/json" },
    method: "PATCH",
  });
  if (!response.ok) throw new Error("Unable to update this workspace.");
}

const filterLabels: Record<StatusFilter, string> = {
  ALL: "All statuses",
  ARCHIVED: "Archived",
  FAILED: "Needs attention",
  GENERATING: "Generating",
  READY: "Ready",
};

export function WorkspaceList() {
  const [queryText, setQueryText] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const queryClient = useQueryClient();
  const query = useQuery({ queryKey: ["workspaces"], queryFn: loadWorkspaces });
  const updateMutation = useMutation({
    mutationFn: ({ workspaceId, status }: { workspaceId: string; status: "ARCHIVED" | "READY" }) => updateWorkspace(workspaceId, status),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      await queryClient.invalidateQueries({ queryKey: ["workspaces"] });
    },
  });

  const workspaces = useMemo(() => (query.data ?? [])
    .filter((workspace) => workspace.title.toLowerCase().includes(queryText.trim().toLowerCase()))
    .filter((workspace) => statusFilter === "ALL" || workspace.status === statusFilter)
    .sort((left, right) => new Date(right.updatedAt).getTime() - new Date(left.updatedAt).getTime()), [query.data, queryText, statusFilter]);

  if (query.isLoading) return <p className="text-sm text-muted-foreground">Loading workspaces…</p>;
  if (query.error) return <p className="text-sm text-red-400">{query.error.message}</p>;
  if (!query.data?.length) return <p className="rounded-lg border border-dashed p-6 text-sm text-muted-foreground">Generate a workspace from a goal to see it here.</p>;

  return (
    <section className="space-y-4">
      <div className="flex flex-col gap-3 rounded-xl border bg-card/40 p-3 sm:flex-row sm:items-center">
        <label className="flex h-9 min-w-0 flex-1 items-center gap-2 rounded-md border bg-background px-3 sm:max-w-sm">
          <Search className="size-4 text-muted-foreground" />
          <input aria-label="Search workspaces" className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground" onChange={(event) => setQueryText(event.target.value)} placeholder="Search workspaces" value={queryText} />
        </label>
        <label className="flex h-9 items-center gap-2 text-xs text-muted-foreground">
          <span className="sr-only">Filter workspaces by status</span>
          <select aria-label="Filter workspaces by status" className="h-9 rounded-md border bg-background px-2 text-sm text-foreground" onChange={(event) => setStatusFilter(event.target.value as StatusFilter)} value={statusFilter}>
            {Object.entries(filterLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
        <span className="font-mono text-[10px] uppercase tracking-wide text-muted-foreground">{workspaces.length} shown</span>
      </div>

      {updateMutation.error ? <p className="text-sm text-red-400">{updateMutation.error.message}</p> : null}
      {workspaces.length === 0 ? <p className="rounded-lg border border-dashed p-6 text-sm text-muted-foreground">No workspaces match this search or status filter.</p> : <div className="grid gap-3 md:grid-cols-2">{workspaces.map((workspace) => <Card key={workspace.id}><CardHeader className="flex-row items-start justify-between gap-3 space-y-0"><div className="flex min-w-0 items-start gap-3"><FolderKanban className="mt-0.5 size-4 shrink-0 text-muted-foreground" /><div className="min-w-0"><CardTitle className="truncate">{workspace.title}</CardTitle><p className="mt-1 text-xs text-muted-foreground">{workspace._count.artifacts} generated files · {workspace.status.toLowerCase()}</p></div></div><div className="flex items-center gap-1"><Button aria-label={workspace.status === "ARCHIVED" ? `Restore ${workspace.title}` : `Archive ${workspace.title}`} disabled={updateMutation.isPending} onClick={() => updateMutation.mutate({ workspaceId: workspace.id, status: workspace.status === "ARCHIVED" ? "READY" : "ARCHIVED" })} size="icon" title={workspace.status === "ARCHIVED" ? "Restore workspace" : "Archive workspace"} variant="ghost">{workspace.status === "ARCHIVED" ? <RotateCcw className="size-4" /> : <Archive className="size-4" />}</Button><Link aria-label={`Open ${workspace.title}`} className="rounded p-2 text-muted-foreground hover:bg-muted hover:text-foreground" href={`/workspaces/${workspace.id}`}><ArrowUpRight className="size-4" /></Link></div></CardHeader><CardContent><p className="text-xs text-muted-foreground">Updated {new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(new Date(workspace.updatedAt))}</p></CardContent></Card>)}</div>}
    </section>
  );
}
