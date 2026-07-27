"use client";

import { motion } from "framer-motion";
import { Activity, ArrowRight, BookOpenCheck, BrainCircuit, Coins, FolderKanban, GraduationCap, Sparkles, Target } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

import { useQuery } from "@tanstack/react-query";

type DashboardResponse = {
  activeGoals: number;
  educationMetrics: { interviewReadiness: number; learningProgress: number; projectsGenerated: number; skillsPlanned: number };
  recentActivity: { action: string; createdAt: string; id: string; resourceId: string | null; resourceType: string; workspaceId: string | null }[];
  recentWorkspaces: { id: string; status: string; title: string; updatedAt: string }[];
  tokenUsage: { estimatedCostUsd: string; totalTokens: number };
  workspaces: number;
};

async function loadDashboard(): Promise<DashboardResponse> {
  const response = await fetch("/api/v1/dashboard");
  if (!response.ok) throw new Error("Unable to load dashboard data.");
  return response.json() as Promise<DashboardResponse>;
}

function MetricCard({ icon: Icon, label, note, value }: { icon: typeof Target; label: string; note: string; value: string }) {
  return <motion.div initial={{ opacity: 0, y: 10 }} transition={{ duration: 0.28 }} whileHover={{ y: -2 }}><Card className="relative overflow-hidden"><div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-foreground/50 to-transparent" /><CardHeader className="flex-row items-center justify-between space-y-0"><CardTitle className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</CardTitle><span className="grid size-8 place-items-center rounded-lg border bg-muted/50"><Icon className="size-4 text-muted-foreground" /></span></CardHeader><CardContent><p className="text-3xl font-semibold tracking-tight">{value}</p><p className="mt-2 text-xs text-muted-foreground">{note}</p></CardContent></Card></motion.div>;
}

export function DashboardOverview() {
  const query = useQuery({ queryKey: ["dashboard"], queryFn: loadDashboard });
  const data = query.data;
  const metrics = [
    { icon: FolderKanban, label: "Workspaces created", note: "Buildable learning systems", value: data?.workspaces.toString() ?? "—" },
    { icon: BrainCircuit, label: "Skills planned", note: "Roadmap phases and skill gaps", value: data?.educationMetrics.skillsPlanned.toString() ?? "—" },
    { icon: Sparkles, label: "Projects generated", note: "Portfolio and practice projects", value: data?.educationMetrics.projectsGenerated.toString() ?? "—" },
    { icon: BookOpenCheck, label: "Interview readiness", note: "From your latest prep session", value: data ? `${data.educationMetrics.interviewReadiness}%` : "—" },
    { icon: Target, label: "Learning progress", note: "Completed learning outcomes", value: data ? `${data.educationMetrics.learningProgress}%` : "—" },
    { icon: Coins, label: "AI tokens used", note: data ? `$${data.tokenUsage.estimatedCostUsd} estimated spend` : "Usage this period", value: data ? data.tokenUsage.totalTokens.toLocaleString() : "—" },
  ];

  return <div className="space-y-6">{query.error ? <p className="text-sm text-red-400">{query.error.message}</p> : null}<section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{metrics.map((metric) => <MetricCard {...metric} key={metric.label} />)}</section><section className="grid gap-4 xl:grid-cols-[1.35fr_0.65fr]"><Card><CardHeader className="flex-row items-center justify-between space-y-0"><div><CardTitle>Recent workspaces</CardTitle><p className="mt-1 text-sm text-muted-foreground">Pick up where you left off.</p></div><Button asChild size="sm" variant="ghost"><Link href="/workspaces">View all</Link></Button></CardHeader><CardContent><div className="divide-y rounded-xl border">{data?.recentWorkspaces.map((workspace) => <Link className="group flex items-center justify-between gap-4 p-4 text-sm transition-colors hover:bg-muted/60" href={`/workspaces/${workspace.id}`} key={workspace.id}><div className="min-w-0"><p className="truncate font-medium">{workspace.title}</p><p className="mt-1 text-xs text-muted-foreground">Updated {new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(new Date(workspace.updatedAt))}</p></div><span className="rounded-full border px-2 py-1 font-mono text-[10px] uppercase tracking-wide text-muted-foreground">{workspace.status}</span></Link>)}{data && data.recentWorkspaces.length === 0 ? <p className="p-5 text-sm text-muted-foreground">Generate your first workspace to make this command center yours.</p> : null}</div></CardContent></Card><Card className="bg-[radial-gradient(circle_at_85%_0%,rgba(148,163,184,0.16),transparent_52%)]"><CardHeader><CardTitle>Quick actions</CardTitle><p className="text-sm text-muted-foreground">Move your learning forward.</p></CardHeader><CardContent className="space-y-2"><Button asChild className="w-full justify-between" variant="secondary"><Link href="/goals">Generate a workspace <ArrowRight className="size-4" /></Link></Button><Button asChild className="w-full justify-between" variant="ghost"><Link href="/lecture-assistant">Create study pack <GraduationCap className="size-4" /></Link></Button><Button asChild className="w-full justify-between" variant="ghost"><Link href="/interview-prep">Prepare interview <BrainCircuit className="size-4" /></Link></Button></CardContent></Card></section><Card><CardHeader className="flex-row items-center gap-3 space-y-0"><span className="grid size-8 place-items-center rounded-lg border bg-muted/50"><Activity className="size-4 text-muted-foreground" /></span><div><CardTitle>Learning activity</CardTitle><p className="mt-1 text-sm text-muted-foreground">Everything happening across your learning system.</p></div></CardHeader><CardContent><ol className="divide-y rounded-xl border">{data?.recentActivity.map((event) => <li className="flex items-center justify-between gap-4 p-4 text-sm" key={event.id}><span className="font-medium capitalize">{event.action.replaceAll("_", " ").toLowerCase()}</span><time className="shrink-0 text-xs text-muted-foreground" dateTime={event.createdAt}>{new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(new Date(event.createdAt))}</time></li>)}{data && data.recentActivity.length === 0 ? <li className="p-5 text-sm text-muted-foreground">Your learning activity will appear as you build workspaces and study packs.</li> : null}</ol></CardContent></Card></div>;
}
