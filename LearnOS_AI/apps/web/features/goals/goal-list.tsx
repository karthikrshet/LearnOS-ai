"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Archive, ArrowUpRight, CheckCircle2, RotateCcw, Target } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";

type GoalStatus = "ACTIVE" | "ARCHIVED" | "COMPLETED" | "DRAFT";
type Goal = { id: string; status: GoalStatus; title: string; _count: { workspaces: number } };

async function loadGoals(): Promise<Goal[]> {
  const response = await fetch("/api/v1/goals");
  if (!response.ok) throw new Error("Unable to load goals.");
  return (await response.json() as { goals: Goal[] }).goals;
}

async function updateGoalStatus(goalId: string, status: GoalStatus): Promise<void> {
  const response = await fetch(`/api/v1/goals/${goalId}`, {
    body: JSON.stringify({ status }),
    headers: { "Content-Type": "application/json" },
    method: "PATCH",
  });
  if (!response.ok) throw new Error("Unable to update this goal.");
}

export function GoalList() {
  const queryClient = useQueryClient();
  const query = useQuery({ queryKey: ["goals"], queryFn: loadGoals });
  const statusMutation = useMutation({
    mutationFn: ({ goalId, status }: { goalId: string; status: GoalStatus }) => updateGoalStatus(goalId, status),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      await queryClient.invalidateQueries({ queryKey: ["goals"] });
    },
  });

  if (query.isLoading) return <p className="text-sm text-muted-foreground">Loading goals…</p>;
  if (query.error) return <p className="text-sm text-red-400">{query.error.message}</p>;
  if (!query.data?.length) return <p className="rounded-lg border border-dashed p-5 text-sm text-muted-foreground">Your saved learning outcomes will appear here.</p>;

  return (
    <div className="grid gap-3">
      {statusMutation.error ? <p className="text-sm text-red-400">{statusMutation.error.message}</p> : null}
      {query.data.map((goal) => (
        <Card key={goal.id}>
          <CardHeader className="flex-row items-center justify-between gap-3 space-y-0">
            <div className="flex min-w-0 items-center gap-3">
              <Target className="size-4 shrink-0 text-muted-foreground" />
              <div className="min-w-0">
                <CardTitle className="truncate">{goal.title}</CardTitle>
                <p className="mt-1 text-xs text-muted-foreground">{goal.status.toLowerCase()} · {goal._count.workspaces} workspaces</p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              {goal.status === "ACTIVE" ? <Button aria-label={`Complete ${goal.title}`} disabled={statusMutation.isPending} onClick={() => statusMutation.mutate({ goalId: goal.id, status: "COMPLETED" })} size="icon" title="Complete goal" variant="ghost"><CheckCircle2 className="size-4" /></Button> : null}
              {(goal.status === "ARCHIVED" || goal.status === "COMPLETED") ? <Button aria-label={`Reactivate ${goal.title}`} disabled={statusMutation.isPending} onClick={() => statusMutation.mutate({ goalId: goal.id, status: "ACTIVE" })} size="icon" title="Reactivate goal" variant="ghost"><RotateCcw className="size-4" /></Button> : null}
              {goal.status !== "ARCHIVED" ? <Button aria-label={`Archive ${goal.title}`} disabled={statusMutation.isPending} onClick={() => statusMutation.mutate({ goalId: goal.id, status: "ARCHIVED" })} size="icon" title="Archive goal" variant="ghost"><Archive className="size-4" /></Button> : null}
              <Link aria-label={`Open workspaces for ${goal.title}`} className="rounded p-2 text-muted-foreground hover:bg-muted hover:text-foreground" href="/workspaces"><ArrowUpRight className="size-4" /></Link>
            </div>
          </CardHeader>
        </Card>
      ))}
    </div>
  );
}
