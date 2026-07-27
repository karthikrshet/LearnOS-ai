"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery } from "@tanstack/react-query";
import { BrainCircuit, MessageSquareText, TimerReset } from "lucide-react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const formSchema = z.object({ focus: z.enum(["BEHAVIORAL", "SYSTEM_DESIGN", "TECHNICAL", "MIXED"]), workspaceId: z.string().min(1, "Choose a generated workspace.") });
type FormValues = z.infer<typeof formSchema>;
type Workspace = { id: string; status: string; title: string; _count: { artifacts: number } };
type Preparation = { candidateBrief: string; mockInterviewPlan: { description: string; title: string }[]; questions: { category: string; practiceGuidance: string; question: string; whatGoodLooksLike: string }[]; talkingPoints: { description: string; title: string }[] };
type PreparationResponse = { error?: string; preparation?: Preparation };

async function loadReadyWorkspaces(): Promise<Workspace[]> {
  const response = await fetch("/api/v1/workspaces");
  if (!response.ok) return [];
  return (await response.json() as { workspaces: Workspace[] }).workspaces.filter((workspace) => workspace.status === "READY" && workspace._count.artifacts > 0);
}

export function InterviewPrepForm() {
  const workspaces = useQuery({ queryKey: ["workspaces"], queryFn: loadReadyWorkspaces });
  const form = useForm<FormValues>({ defaultValues: { focus: "MIXED", workspaceId: "" }, resolver: zodResolver(formSchema) });
  const mutation = useMutation({
    mutationFn: async (values: FormValues): Promise<PreparationResponse> => {
      const response = await fetch("/api/v1/interview-prep/generate", { body: JSON.stringify(values), headers: { "Content-Type": "application/json" }, method: "POST" });
      const payload = await response.json() as PreparationResponse;
      if (!response.ok || !payload.preparation) throw new Error(payload.error ?? "Unable to generate interview preparation.");
      return payload;
    },
  });
  const preparation = mutation.data?.preparation;

  return <section className="space-y-6"><Card><CardHeader><CardTitle>Build a tailored interview session</CardTitle><p className="text-sm text-muted-foreground">LearnOS grounds questions and answer guidance in the roadmap, projects, architecture, and tasks already in your workspace.</p></CardHeader><CardContent><form className="grid gap-4 md:grid-cols-[1fr_12rem_auto] md:items-end" onSubmit={form.handleSubmit((values) => mutation.mutate(values))}><label className="block text-sm font-medium">Workspace<select className="mt-2 h-10 w-full rounded-md border bg-background px-3 text-sm" {...form.register("workspaceId")}><option value="">Choose a generated workspace</option>{workspaces.data?.map((workspace) => <option key={workspace.id} value={workspace.id}>{workspace.title}</option>)}</select></label><label className="block text-sm font-medium">Focus<select className="mt-2 h-10 w-full rounded-md border bg-background px-3 text-sm" {...form.register("focus")}><option value="MIXED">Mixed</option><option value="SYSTEM_DESIGN">System design</option><option value="TECHNICAL">Technical depth</option><option value="BEHAVIORAL">Behavioral</option></select></label><Button disabled={mutation.isPending || workspaces.isLoading} type="submit">{mutation.isPending ? "Preparing…" : "Prepare session"}</Button></form>{form.formState.errors.workspaceId ? <p className="mt-3 text-sm text-red-400">{form.formState.errors.workspaceId.message}</p> : null}{mutation.error ? <p className="mt-3 text-sm text-red-400">{mutation.error.message}</p> : null}</CardContent></Card>{preparation ? <PreparationPreview preparation={preparation} /> : null}</section>;
}

function PreparationPreview({ preparation }: { preparation: Preparation }) {
  return <div className="space-y-4"><Card><CardHeader className="flex-row items-start gap-3 space-y-0"><BrainCircuit className="mt-0.5 size-5 text-muted-foreground" /><div><CardTitle>Candidate brief</CardTitle><p className="mt-2 text-sm leading-6 text-muted-foreground">{preparation.candidateBrief}</p></div></CardHeader></Card><div className="grid gap-4 lg:grid-cols-2"><Card><CardHeader><CardTitle>Talking points</CardTitle></CardHeader><CardContent className="space-y-4">{preparation.talkingPoints.map((point) => <article key={point.title}><h3 className="text-sm font-medium">{point.title}</h3><p className="mt-1 text-sm text-muted-foreground">{point.description}</p></article>)}</CardContent></Card><Card><CardHeader><CardTitle>Mock interview plan</CardTitle></CardHeader><CardContent className="space-y-4">{preparation.mockInterviewPlan.map((step) => <article key={step.title}><h3 className="text-sm font-medium">{step.title}</h3><p className="mt-1 text-sm text-muted-foreground">{step.description}</p></article>)}</CardContent></Card></div><Card><CardHeader className="flex-row items-center gap-3 space-y-0"><MessageSquareText className="size-5 text-muted-foreground" /><CardTitle>Practice questions</CardTitle></CardHeader><CardContent className="grid gap-4 lg:grid-cols-2">{preparation.questions.map((item) => <article className="rounded-lg border p-4" key={item.question}><p className="font-mono text-[11px] uppercase tracking-wide text-muted-foreground">{item.category}</p><h3 className="mt-2 text-sm font-medium">{item.question}</h3><p className="mt-3 text-sm text-muted-foreground"><span className="font-medium text-foreground">Strong answer: </span>{item.whatGoodLooksLike}</p><p className="mt-2 text-xs leading-5 text-muted-foreground">{item.practiceGuidance}</p></article>)}</CardContent></Card><Card><CardHeader className="flex-row items-center gap-3 space-y-0"><TimerReset className="size-5 text-muted-foreground" /><CardTitle>Practice cadence</CardTitle></CardHeader><CardContent><p className="text-sm text-muted-foreground">Use the mock interview plan in 30–45 minute blocks. Re-run this session after you update your workspace to keep questions aligned with your latest work.</p></CardContent></Card></div>;
}
