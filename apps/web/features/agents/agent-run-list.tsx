"use client";

import { useQuery } from "@tanstack/react-query";
import { Bot, CheckCircle2, Clock3, XCircle } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

type AgentRun = { completedAt: string | null; createdAt: string; estimatedCostUsd: number; id: string; model: string; provider: string; status: "CANCELLED" | "FAILED" | "QUEUED" | "RUNNING" | "SUCCEEDED"; totalTokens: number; type: string; workspace: { id: string; title: string } | null };
const statusIcon = { SUCCEEDED: CheckCircle2, FAILED: XCircle, RUNNING: Clock3, QUEUED: Clock3, CANCELLED: XCircle } as const;

export function AgentRunList() {
  const query = useQuery({ queryKey: ["agent-runs"], queryFn: async (): Promise<AgentRun[]> => { const response = await fetch("/api/v1/agents/runs"); if (!response.ok) throw new Error("Unable to load agent activity."); return (await response.json() as { runs: AgentRun[] }).runs; } });
  if (query.isLoading) return <p className="text-sm text-muted-foreground">Loading agent activity…</p>;
  if (query.error) return <p className="text-sm text-red-400">{query.error.message}</p>;
  if (!query.data?.length) return <Card><CardContent className="grid min-h-48 place-items-center text-center"><div><Bot className="mx-auto mb-3 size-6 text-muted-foreground" /><p className="text-sm font-medium">No agent runs yet</p><p className="mt-1 text-sm text-muted-foreground">Generate a workspace to see every planning agent at work.</p></div></CardContent></Card>;
  return <div className="space-y-3">{query.data.map((run) => { const Icon = statusIcon[run.status]; return <Card key={run.id}><CardHeader className="flex-row items-start justify-between space-y-0"><div className="flex items-start gap-3"><Icon className="mt-0.5 size-4 text-muted-foreground" /><div><CardTitle>{run.type.replaceAll("_", " ")}</CardTitle><p className="mt-1 text-xs text-muted-foreground">{run.workspace?.title ?? "Standalone run"} · {run.provider} / {run.model}</p></div></div><span className="rounded-full border px-2 py-1 font-mono text-[10px] text-muted-foreground">{run.status}</span></CardHeader><CardContent className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-muted-foreground"><span>{run.totalTokens.toLocaleString()} tokens</span><span>${run.estimatedCostUsd.toFixed(4)} estimated</span><span>{new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(new Date(run.createdAt))}</span></CardContent></Card>; })}</div>;
}
