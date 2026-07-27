"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery } from "@tanstack/react-query";
import { BookOpenText, FileText, GraduationCap, Layers3, ListChecks, Sparkles, Upload, WandSparkles } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { extractLectureText } from "@/features/lecture/document-text-extractor";

const formSchema = z.object({ content: z.string().trim().min(100, "Paste or upload at least 100 characters of lecture material.").max(48_080), title: z.string().trim().min(3).max(160), workspaceId: z.string().min(1, "Choose a workspace to keep this study pack.") });
type FormValues = z.infer<typeof formSchema>;
type Workspace = { id: string; status: string; title: string };
type StudyPack = { flashcards: { back: string; front: string }[]; notes: { heading: string; points: string[] }[]; quiz: { answer: string; explanation: string; question: string }[]; summary: string; vivaQuestions: { guidance: string; question: string }[] };
type StudyPackResponse = { error?: string; packId?: string; studyPack?: StudyPack; workspaceId?: string };
type StoredStudyPack = { createdAt: string; id: string; studyPack: StudyPack; title: string };
type ResultTab = "FLASHCARDS" | "NOTES" | "QUIZ" | "SUMMARY" | "VIVA";

const resultTabs: { icon: typeof FileText; id: ResultTab; label: string }[] = [
  { icon: FileText, id: "SUMMARY", label: "Summary" },
  { icon: BookOpenText, id: "NOTES", label: "Notes" },
  { icon: Layers3, id: "FLASHCARDS", label: "Flashcards" },
  { icon: ListChecks, id: "QUIZ", label: "Quiz" },
  { icon: GraduationCap, id: "VIVA", label: "Viva" },
];

async function loadWorkspaces(): Promise<Workspace[]> {
  const response = await fetch("/api/v1/workspaces");
  if (!response.ok) return [];
  return (await response.json() as { workspaces: Workspace[] }).workspaces.filter((workspace) => workspace.status !== "ARCHIVED");
}

async function loadStudyPacks(workspaceId: string): Promise<StoredStudyPack[]> {
  const response = await fetch(`/api/v1/lecture-assistant?workspaceId=${encodeURIComponent(workspaceId)}`);
  if (!response.ok) return [];
  return (await response.json() as { packs: StoredStudyPack[] }).packs;
}

export function LectureStudyPackForm() {
  const workspaces = useQuery({ queryKey: ["workspaces"], queryFn: loadWorkspaces });
  const form = useForm<FormValues>({ defaultValues: { content: "", title: "Lecture study pack", workspaceId: "" }, resolver: zodResolver(formSchema) });
  const selectedWorkspaceId = form.watch("workspaceId");
  const storedPacks = useQuery({
    enabled: selectedWorkspaceId.length > 0,
    queryFn: () => loadStudyPacks(selectedWorkspaceId),
    queryKey: ["lecture-study-packs", selectedWorkspaceId],
  });
  const [importing, setImporting] = useState(false);
  const [importMessage, setImportMessage] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<ResultTab>("SUMMARY");
  const mutation = useMutation({ mutationFn: async (values: FormValues): Promise<StudyPackResponse> => { const response = await fetch("/api/v1/lecture-assistant/generate", { body: JSON.stringify(values), headers: { "Content-Type": "application/json" }, method: "POST" }); const payload = await response.json() as StudyPackResponse; if (!response.ok || !payload.studyPack) throw new Error(payload.error ?? "Unable to generate a study pack."); return payload; } });
  const studyPack = mutation.data?.workspaceId === selectedWorkspaceId ? mutation.data.studyPack : storedPacks.data?.[0]?.studyPack;

  async function importDocument(file: File | undefined): Promise<void> {
    if (!file) return;
    setImporting(true);
    setImportMessage(null);
    try {
      const extracted = await extractLectureText(file);
      form.setValue("content", extracted.text, { shouldDirty: true, shouldValidate: true });
      if (form.getValues("title") === "Lecture study pack") form.setValue("title", extracted.sourceName.replace(/\.(docx|md|pdf|pptx|txt)$/i, ""));
      setImportMessage(extracted.truncated ? `Imported ${extracted.sourceName}. The source was shortened to fit the AI context window.` : `Imported ${extracted.sourceName}. Ready to generate.`);
    } catch (error: unknown) {
      setImportMessage(error instanceof Error ? error.message : "Unable to read that document.");
    } finally {
      setImporting(false);
    }
  }

  return <section className="space-y-6"><Card className="overflow-hidden"><div className="border-b bg-[radial-gradient(circle_at_85%_0%,rgba(148,163,184,0.16),transparent_50%)] px-6 py-6"><p className="font-mono text-[11px] uppercase tracking-[0.18em] text-muted-foreground">Lecture Assistant V2</p><CardTitle className="mt-2 text-xl">Turn source material into active recall.</CardTitle><p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">Upload lecture material or paste notes. LearnOS extracts readable text locally in your browser, then generates a workspace-scoped study pack.</p></div><CardContent className="p-6"><form className="space-y-5" onSubmit={form.handleSubmit((values) => mutation.mutate(values))}><div className="grid gap-4 md:grid-cols-2"><label className="block text-sm font-medium">Study pack title<input className="mt-2 h-10 w-full rounded-md border bg-background px-3 text-sm" {...form.register("title")} /></label><label className="block text-sm font-medium">Workspace<select className="mt-2 h-10 w-full rounded-md border bg-background px-3 text-sm" {...form.register("workspaceId")}><option value="">Choose a workspace</option>{workspaces.data?.map((workspace) => <option key={workspace.id} value={workspace.id}>{workspace.title}</option>)}</select></label></div><label className="flex min-h-32 cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed bg-muted/20 p-5 text-center transition-colors hover:border-foreground/40 hover:bg-muted/40"><Upload className="size-5 text-muted-foreground" /><span className="mt-3 text-sm font-medium">{importing ? "Extracting readable text…" : "Upload a lecture document"}</span><span className="mt-1 text-xs text-muted-foreground">PDF, DOCX, PPTX, TXT, or MD · up to 10 MB</span><input accept=".pdf,.docx,.pptx,.txt,.md,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.openxmlformats-officedocument.presentationml.presentation,text/markdown,text/plain" className="sr-only" disabled={importing} onChange={(event) => { void importDocument(event.target.files?.[0]); }} type="file" /></label>{importMessage ? <p className={`text-sm ${importMessage.startsWith("Imported") ? "text-emerald-400" : "text-red-400"}`}>{importMessage}</p> : null}<div><label className="text-sm font-medium" htmlFor="lecture-content">Or paste lecture material</label><textarea className="mt-2 min-h-52 w-full rounded-xl border bg-background p-3 text-sm outline-none focus:ring-2 focus:ring-primary/40" id="lecture-content" placeholder="Paste a transcript, reading material, or lecture notes…" {...form.register("content")} /></div>{form.formState.errors.content || form.formState.errors.workspaceId || form.formState.errors.title ? <p className="text-sm text-red-400">{form.formState.errors.content?.message ?? form.formState.errors.workspaceId?.message ?? form.formState.errors.title?.message}</p> : null}{mutation.error ? <p className="text-sm text-red-400">{mutation.error.message}</p> : null}<Button disabled={mutation.isPending || importing || workspaces.isLoading} type="submit"><WandSparkles className="mr-2 size-4" />{mutation.isPending ? "Generating study pack…" : "Generate study pack"}</Button></form></CardContent></Card>{studyPack ? <StudyPackTabs activeTab={activeTab} onTabChange={setActiveTab} pack={studyPack} /> : null}</section>;
}

function StudyPackTabs({ activeTab, onTabChange, pack }: { activeTab: ResultTab; onTabChange: (tab: ResultTab) => void; pack: StudyPack }) {
  return <Card><CardHeader><div className="flex items-center gap-3"><span className="grid size-9 place-items-center rounded-lg border bg-muted/50"><Sparkles className="size-4" /></span><div><CardTitle>Study pack ready</CardTitle><p className="mt-1 text-sm text-muted-foreground">Switch views without losing your generated material.</p></div></div></CardHeader><CardContent><div className="flex gap-1 overflow-x-auto border-b pb-3">{resultTabs.map(({ icon: Icon, id, label }) => <button className={`flex shrink-0 items-center gap-2 rounded-md px-3 py-2 text-xs font-medium transition-colors ${activeTab === id ? "bg-muted text-foreground" : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"}`} key={id} onClick={() => onTabChange(id)} type="button"><Icon className="size-3.5" />{label}</button>)}</div><div className="pt-6">{activeTab === "SUMMARY" ? <p className="max-w-3xl text-sm leading-7 text-muted-foreground">{pack.summary}</p> : null}{activeTab === "NOTES" ? <div className="grid gap-4 md:grid-cols-2">{pack.notes.map((topic) => <article className="rounded-xl border p-4" key={topic.heading}><h3 className="font-medium">{topic.heading}</h3><ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-6 text-muted-foreground">{topic.points.map((point) => <li key={point}>{point}</li>)}</ul></article>)}</div> : null}{activeTab === "FLASHCARDS" ? <div className="grid gap-3 md:grid-cols-2">{pack.flashcards.map((card) => <article className="rounded-xl border bg-[linear-gradient(135deg,rgba(148,163,184,0.08),transparent)] p-5" key={`${card.front}-${card.back}`}><p className="font-mono text-[10px] uppercase tracking-wide text-muted-foreground">Recall prompt</p><p className="mt-3 font-medium">{card.front}</p><div className="my-4 border-t" /><p className="text-sm leading-6 text-muted-foreground">{card.back}</p></article>)}</div> : null}{activeTab === "QUIZ" ? <div className="space-y-4">{pack.quiz.map((item, index) => <article className="rounded-xl border p-5" key={item.question}><p className="font-mono text-[10px] uppercase tracking-wide text-muted-foreground">Question {index + 1}</p><h3 className="mt-2 font-medium">{item.question}</h3><p className="mt-4 text-sm text-muted-foreground"><span className="font-medium text-foreground">Answer: </span>{item.answer}</p><p className="mt-2 text-xs leading-5 text-muted-foreground">{item.explanation}</p></article>)}</div> : null}{activeTab === "VIVA" ? <div className="space-y-4">{pack.vivaQuestions.map((item, index) => <article className="rounded-xl border p-5" key={item.question}><p className="font-mono text-[10px] uppercase tracking-wide text-muted-foreground">Viva {index + 1}</p><h3 className="mt-2 font-medium">{item.question}</h3><p className="mt-3 text-sm leading-6 text-muted-foreground">{item.guidance}</p></article>)}</div> : null}</div></CardContent></Card>;
}
