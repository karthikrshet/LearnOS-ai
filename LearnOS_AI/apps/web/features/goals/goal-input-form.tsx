"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { motion } from "framer-motion";
import { CheckCircle2, Circle, LoaderCircle, Sparkles } from "lucide-react";
import type { Route } from "next";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { Button } from "@/components/ui/button";

const goalInputSchema = z.object({ goal: z.string().trim().min(10, "Describe a learning goal in at least 10 characters.").max(2_000) });
const streamEventSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("stage"), stage: z.enum(["CREATING_WORKSPACE", "CAREER_PLANNER", "PROJECT_GENERATOR", "ARCHITECT", "CODEX_PLANNER", "BUILDING_ARTIFACTS", "FINALIZING"]), status: z.enum(["COMPLETE", "RUNNING"]), workspaceId: z.string().optional() }),
  z.object({ type: z.literal("complete"), workspaceId: z.string() }),
  z.object({ type: z.literal("error"), error: z.literal("GENERATION_FAILED") }),
]);

const templates = ["Become a Backend Engineer at Stripe", "Master System Design", "Build an Airbnb Clone", "Learn Machine Learning", "Learn Redis"] as const;
const generationStages = [
  { id: "CREATING_WORKSPACE", label: "Creating workspace", note: "Setting up your learning environment" },
  { id: "CAREER_PLANNER", label: "Career Planner Agent", note: "Mapping the path to your goal" },
  { id: "PROJECT_GENERATOR", label: "Project Generator Agent", note: "Designing portfolio-ready projects" },
  { id: "ARCHITECT", label: "Architect Agent", note: "Planning systems, data, and APIs" },
  { id: "CODEX_PLANNER", label: "Codex Planner Agent", note: "Breaking work into buildable tasks" },
  { id: "BUILDING_ARTIFACTS", label: "Building artifacts", note: "Rendering your workspace files" },
  { id: "FINALIZING", label: "Finalizing workspace", note: "Saving your LearnOS workspace" },
] as const;

type GoalInputValues = z.infer<typeof goalInputSchema>;
type GenerationStageId = (typeof generationStages)[number]["id"];
type StageStatus = "COMPLETE" | "PENDING" | "RUNNING";
type StageState = Record<GenerationStageId, StageStatus>;

function initialStageState(): StageState {
  return Object.fromEntries(generationStages.map((stage) => [stage.id, "PENDING"])) as StageState;
}

function parseError(payload: unknown): string {
  if (typeof payload === "object" && payload !== null && "error" in payload && typeof payload.error === "string") return payload.error;
  return "Unable to generate your workspace.";
}

export function GoalInputForm() {
  const router = useRouter();
  const form = useForm<GoalInputValues>({ defaultValues: { goal: "" }, resolver: zodResolver(goalInputSchema) });
  const [stageState, setStageState] = useState<StageState>(initialStageState);
  const [generating, setGenerating] = useState(false);
  const [generationError, setGenerationError] = useState<string | null>(null);
  const [completed, setCompleted] = useState(false);
  const formError = form.formState.errors.goal?.message ?? generationError;

  function updateStage(stage: GenerationStageId, status: "COMPLETE" | "RUNNING"): void {
    setStageState((current) => {
      const next = { ...current };
      const currentIndex = generationStages.findIndex((item) => item.id === stage);
      if (status === "RUNNING") {
        generationStages.slice(0, currentIndex).forEach((item) => { if (next[item.id] !== "COMPLETE") next[item.id] = "COMPLETE"; });
      }
      next[stage] = status;
      return next;
    });
  }

  async function generate(values: GoalInputValues): Promise<void> {
    setGenerating(true);
    setCompleted(false);
    setGenerationError(null);
    setStageState(initialStageState());
    try {
      const response = await fetch("/api/v1/workspaces/generate", {
        body: JSON.stringify(values),
        headers: { "Content-Type": "application/json", "Idempotency-Key": crypto.randomUUID() },
        method: "POST",
      });
      if (!response.ok) {
        const payload: unknown = await response.json().catch(() => null);
        const inProgress = z.object({ error: z.literal("GENERATION_IN_PROGRESS"), workspaceId: z.string().cuid() }).safeParse(payload);
        if (inProgress.success) {
          router.push(`/workspaces/${inProgress.data.workspaceId}` as Route);
          return;
        }
        throw new Error(parseError(payload));
      }
      if (!response.body) throw new Error("The generation stream was unavailable.");

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let workspaceId: string | null = null;
      while (true) {
        const chunk = await reader.read();
        if (chunk.done) break;
        buffer += decoder.decode(chunk.value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          if (!line.trim()) continue;
          const event = streamEventSchema.safeParse(JSON.parse(line) as unknown);
          if (!event.success) continue;
          if (event.data.type === "error") throw new Error("Generation could not be completed. Please try again.");
          if (event.data.type === "stage") updateStage(event.data.stage, event.data.status);
          if (event.data.type === "complete") workspaceId = event.data.workspaceId;
        }
      }
      if (!workspaceId) throw new Error("Generation finished without a workspace.");
      setStageState((current) => Object.fromEntries(Object.keys(current).map((stage) => [stage, "COMPLETE"])) as StageState);
      setCompleted(true);
      window.setTimeout(() => router.push(`/workspaces/${workspaceId}` as Route), 900);
    } catch (error: unknown) {
      setGenerationError(error instanceof Error ? error.message : "Unable to generate your workspace.");
      setGenerating(false);
    }
  }

  return <><form className="max-w-3xl space-y-4" onSubmit={form.handleSubmit((values) => { void generate(values); })}><div className="rounded-2xl border bg-card/70 p-2 shadow-2xl shadow-black/5"><label className="sr-only" htmlFor="goal">What do you want to learn or build?</label><textarea className="min-h-36 w-full resize-none rounded-xl bg-transparent p-4 text-base outline-none placeholder:text-muted-foreground" disabled={generating} id="goal" placeholder="I want to become a Backend Engineer at Stripe" {...form.register("goal")} /><div className="flex flex-col gap-3 border-t px-2 pt-3 sm:flex-row sm:items-center sm:justify-between"><div className="flex flex-wrap gap-1.5">{templates.map((template) => <button className="rounded-full border px-3 py-1.5 text-xs text-muted-foreground transition-colors hover:border-foreground/30 hover:bg-muted hover:text-foreground" disabled={generating} key={template} onClick={() => form.setValue("goal", template, { shouldValidate: true })} type="button">{template}</button>)}</div><Button className="shrink-0" disabled={generating} type="submit"><Sparkles className="mr-2 size-4" />Generate workspace</Button></div></div>{formError ? <p className="text-sm text-red-400">{formError}</p> : null}</form><GenerationProgress completed={completed} open={generating || completed} stages={stageState} /></>;
}

function GenerationProgress({ completed, open, stages }: { completed: boolean; open: boolean; stages: StageState }) {
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => { if (!open) { setElapsed(0); return; } const timer = window.setInterval(() => setElapsed((seconds) => seconds + 1), 1_000); return () => window.clearInterval(timer); }, [open]);
  const progress = useMemo(() => { const completedStages = generationStages.filter((stage) => stages[stage.id] === "COMPLETE").length; const running = generationStages.some((stage) => stages[stage.id] === "RUNNING"); return Math.round(((completedStages + (running ? 0.45 : 0)) / generationStages.length) * 100); }, [stages]);
  if (!open) return null;

  return <div className="fixed inset-0 z-[70] grid place-items-center bg-background/80 px-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label="Generating LearnOS workspace"><motion.section animate={{ opacity: 1, scale: 1 }} className="w-full max-w-xl overflow-hidden rounded-2xl border bg-card shadow-2xl" initial={{ opacity: 0, scale: 0.97 }}><div className="border-b bg-[radial-gradient(circle_at_50%_0%,rgba(148,163,184,0.18),transparent_65%)] px-6 py-6"><div className="flex items-start justify-between gap-4"><div><p className="font-mono text-[11px] uppercase tracking-[0.18em] text-muted-foreground">LearnOS generation</p><h2 className="mt-2 text-xl font-semibold">{completed ? "Your workspace is ready" : "Building your learning system"}</h2><p className="mt-1 text-sm text-muted-foreground">{completed ? "Opening your generated workspace…" : `Estimated remaining: ${elapsed < 30 ? "under two minutes" : "finishing the current stage"}`}</p></div>{completed ? <motion.div animate={{ rotate: 360, scale: [1, 1.15, 1] }} className="grid size-10 place-items-center rounded-full bg-emerald-500/15 text-emerald-400"><CheckCircle2 className="size-5" /></motion.div> : <LoaderCircle className="size-5 animate-spin text-muted-foreground" />}</div><div className="mt-5 h-1.5 overflow-hidden rounded-full bg-muted"><motion.div animate={{ width: `${Math.max(progress, 4)}%` }} className="h-full rounded-full bg-foreground" transition={{ duration: 0.35 }} /></div><p className="mt-2 text-right font-mono text-[10px] text-muted-foreground">{progress}% complete</p></div><ol className="divide-y px-6 py-2">{generationStages.map((stage) => { const status = stages[stage.id]; const Icon = status === "COMPLETE" ? CheckCircle2 : status === "RUNNING" ? LoaderCircle : Circle; return <li className="flex items-center gap-3 py-3" key={stage.id}><Icon className={`size-4 shrink-0 ${status === "COMPLETE" ? "text-emerald-400" : status === "RUNNING" ? "animate-spin text-foreground" : "text-muted-foreground/60"}`} /><div className="min-w-0"><p className={`text-sm ${status === "PENDING" ? "text-muted-foreground" : "font-medium"}`}>{stage.label}</p>{status === "RUNNING" ? <p className="mt-0.5 text-xs text-muted-foreground">{stage.note}</p> : null}</div><span className="ml-auto font-mono text-[10px] uppercase tracking-wide text-muted-foreground">{status === "COMPLETE" ? "Done" : status === "RUNNING" ? "Running" : "Queued"}</span></li>; })}</ol></motion.section></div>;
}
