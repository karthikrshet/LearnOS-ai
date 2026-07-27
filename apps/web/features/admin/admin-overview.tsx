"use client";

import { useQuery } from "@tanstack/react-query";
import { Database, FolderKanban, Upload, Users } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

type AdminStats = { estimatedCostUsd: string; totalTokens: number; uploads: number; users: number; workspaces: number };
type AdminStatsResponse = { tokenUsage: Pick<AdminStats, "estimatedCostUsd" | "totalTokens">; uploads: number; users: number; workspaces: number };

export function AdminOverview() {
  const query = useQuery({
    queryKey: ["admin", "stats"],
    queryFn: async (): Promise<AdminStats> => {
      const response = await fetch("/api/v1/admin/stats");
      if (!response.ok) throw new Error("You do not have access to platform analytics.");
      const data = await response.json() as AdminStatsResponse;
      return { users: data.users, workspaces: data.workspaces, uploads: data.uploads, ...data.tokenUsage };
    },
  });
  const stats = query.data;
  const cards = [
    { icon: Users, label: "Users", value: stats?.users.toLocaleString() ?? "—" },
    { icon: FolderKanban, label: "Workspaces", value: stats?.workspaces.toLocaleString() ?? "—" },
    { icon: Upload, label: "Uploads", value: stats?.uploads.toLocaleString() ?? "—" },
    { icon: Database, label: "Estimated AI cost", value: stats ? `$${stats.estimatedCostUsd}` : "—" },
  ];
  return <>{query.error ? <p className="mb-5 text-sm text-red-400">{query.error.message}</p> : null}<div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{cards.map(({ icon: Icon, label, value }) => <Card key={label}><CardHeader className="flex-row items-center justify-between space-y-0"><CardTitle>{label}</CardTitle><Icon className="size-4 text-muted-foreground" /></CardHeader><CardContent><p className="text-2xl font-semibold">{value}</p></CardContent></Card>)}</div></>;
}
