"use client";

import { useMutation } from "@tanstack/react-query";
import { Check, Clipboard, Download, FileCode2, FileJson2, FileText, History, Info, Pencil, Save, Search, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { Button } from "@/components/ui/button";

export type WorkspaceArtifactPreview = { content: string; id: string; title: string; updatedAt: string; version: number };
type WorkspaceExplorerProps = { artifacts: readonly WorkspaceArtifactPreview[]; workspaceId?: string };

function ArtifactIcon({ title }: { title: string }) {
  if (title.endsWith(".json")) return <FileJson2 className="size-3.5 text-amber-400" />;
  if (title.includes("ARCHITECTURE") || title.includes("CODEX")) return <FileCode2 className="size-3.5 text-sky-400" />;
  return <FileText className="size-3.5 text-slate-300" />;
}

export function ArtifactTree({ artifacts, onSelect, selectedId }: { artifacts: readonly WorkspaceArtifactPreview[]; onSelect: (artifactId: string) => void; selectedId: string | null }) {
  const [query, setQuery] = useState("");
  const matchingArtifacts = useMemo(() => artifacts.filter((artifact) => artifact.title.toLowerCase().includes(query.trim().toLowerCase())), [artifacts, query]);

  return <aside className="flex min-h-0 flex-col border-r bg-card/40"><div className="border-b p-3"><p className="mb-3 font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">Explorer</p><label className="flex h-8 items-center gap-2 rounded-md border bg-background/50 px-2"><Search className="size-3.5 text-muted-foreground" /><input aria-label="Search workspace files" className="min-w-0 flex-1 bg-transparent text-xs outline-none placeholder:text-muted-foreground" onChange={(event) => setQuery(event.target.value)} placeholder="Find a file" value={query} /></label></div><div className="min-h-0 flex-1 overflow-y-auto p-2"><p className="mb-1 px-2 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">generated</p>{matchingArtifacts.map((artifact) => <button className={`group flex w-full items-center gap-2 rounded-md px-2 py-2 text-left font-mono text-xs transition-colors ${selectedId === artifact.id ? "bg-muted text-foreground" : "text-muted-foreground hover:bg-muted/70 hover:text-foreground"}`} key={artifact.id} onClick={() => onSelect(artifact.id)} type="button"><ArtifactIcon title={artifact.title} /><span className="min-w-0 flex-1 truncate">{artifact.title}</span><span className="opacity-0 transition-opacity group-hover:opacity-100">v{artifact.version}</span></button>)}{matchingArtifacts.length === 0 ? <p className="px-2 py-4 text-xs text-muted-foreground">No matching files.</p> : null}</div><div className="border-t px-3 py-2 font-mono text-[10px] text-muted-foreground">{artifacts.length} generated files</div></aside>;
}

function ArtifactMetadata({ artifact }: { artifact: WorkspaceArtifactPreview }) {
  const wordCount = artifact.content.trim() ? artifact.content.trim().split(/\s+/).length : 0;
  return <aside className="hidden border-l bg-card/20 lg:block"><div className="border-b p-4"><div className="flex items-center gap-2 text-sm font-medium"><Info className="size-4 text-muted-foreground" />Artifact details</div></div><div className="space-y-5 p-4 text-xs"><div><p className="font-mono uppercase tracking-wide text-muted-foreground">File</p><div className="mt-2 flex items-center gap-2"><ArtifactIcon title={artifact.title} /><span className="break-all font-mono">{artifact.title}</span></div></div><div className="grid grid-cols-2 gap-3"><div><p className="font-mono uppercase tracking-wide text-muted-foreground">Words</p><p className="mt-1 text-sm font-medium">{wordCount.toLocaleString()}</p></div><div><p className="font-mono uppercase tracking-wide text-muted-foreground">Updated</p><p className="mt-1 text-sm font-medium">{new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" }).format(new Date(artifact.updatedAt))}</p></div></div><div className="border-t pt-4"><div className="flex items-center gap-2 font-mono uppercase tracking-wide text-muted-foreground"><History className="size-3.5" />Version history</div><div className="relative mt-4 border-l pl-4"><span className="absolute -left-[5px] top-0 size-2 rounded-full bg-foreground" /><p className="text-sm font-medium">Version {artifact.version}</p><p className="mt-1 leading-5 text-muted-foreground">Current saved artifact</p><p className="mt-1 text-[11px] text-muted-foreground">{new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(new Date(artifact.updatedAt))}</p></div></div></div></aside>;
}

export function WorkspaceExplorer({ artifacts: initialArtifacts, workspaceId }: WorkspaceExplorerProps) {
  const [artifacts, setArtifacts] = useState(initialArtifacts);
  const [selectedId, setSelectedId] = useState<string | null>(initialArtifacts[0]?.id ?? null);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const [copied, setCopied] = useState(false);
  const artifact = useMemo(() => artifacts.find((item) => item.id === selectedId), [artifacts, selectedId]);
  useEffect(() => { setArtifacts(initialArtifacts); }, [initialArtifacts]);

  const save = useMutation({
    mutationFn: async () => {
      if (!artifact || !workspaceId) throw new Error("Artifact is unavailable.");
      const response = await fetch(`/api/v1/workspaces/${workspaceId}/artifacts/${artifact.id}`, { body: JSON.stringify({ content: draft, title: artifact.title, version: artifact.version }), headers: { "Content-Type": "application/json" }, method: "PATCH" });
      if (!response.ok) throw new Error(response.status === 409 ? "This file changed elsewhere. Refresh before saving again." : "Unable to save this file.");
      return response.json() as Promise<{ artifact: WorkspaceArtifactPreview }>;
    },
    onSuccess: ({ artifact: saved }) => { setArtifacts((items) => items.map((item) => item.id === saved.id ? saved : item)); setEditing(false); },
  });

  function beginEdit(): void { if (!artifact) return; setDraft(artifact.content); setEditing(true); }
  async function copyContent(): Promise<void> { if (!artifact) return; await navigator.clipboard.writeText(artifact.content); setCopied(true); window.setTimeout(() => setCopied(false), 1_500); }

  return <section className="overflow-hidden rounded-xl border bg-card shadow-xl shadow-black/5"><div className="flex items-center justify-between border-b bg-card/40 px-3 py-2"><div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.15em] text-muted-foreground"><span className="size-2 rounded-full bg-emerald-400" />Workspace ready</div>{workspaceId ? <a className="inline-flex items-center gap-2 rounded-md px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground" href={`/api/v1/workspaces/${workspaceId}/export`}><Download className="size-3.5" />Download ZIP</a> : null}</div><div className="grid min-h-[39rem] md:grid-cols-[15rem_minmax(0,1fr)] lg:grid-cols-[16rem_minmax(0,1fr)_15rem]"><ArtifactTree artifacts={artifacts} onSelect={(id) => { setSelectedId(id); setEditing(false); }} selectedId={selectedId} /><article className="min-w-0 bg-background/20"><div className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-3"><div className="min-w-0"><p className="truncate font-mono text-xs text-foreground">{artifact ? artifact.title : "Select a file"}</p><p className="mt-1 text-[11px] text-muted-foreground">{artifact ? `Version ${artifact.version} · Updated ${new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(new Date(artifact.updatedAt))}` : ""}</p></div><div className="flex gap-1">{editing ? <><Button disabled={save.isPending} onClick={() => save.mutate()} size="sm"><Save className="mr-1 size-3.5" />Save</Button><Button aria-label="Cancel edit" onClick={() => setEditing(false)} size="sm" variant="ghost"><X className="size-3.5" /></Button></> : <><Button onClick={() => { void copyContent(); }} size="sm" variant="ghost">{copied ? <Check className="mr-1 size-3.5" /> : <Clipboard className="mr-1 size-3.5" />}{copied ? "Copied" : "Copy"}</Button>{workspaceId ? <Button onClick={beginEdit} size="sm" variant="ghost"><Pencil className="mr-1 size-3.5" />Edit</Button> : null}</>}</div></div><div className="h-[34rem] overflow-auto p-5 sm:p-7">{save.error ? <p className="mb-4 rounded-md border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">{save.error.message}</p> : null}{artifact ? editing ? <textarea className="min-h-full w-full rounded-lg border bg-background p-4 font-mono text-sm leading-7 outline-none focus:ring-2 focus:ring-primary/40" onChange={(event) => setDraft(event.target.value)} value={draft} /> : <pre className="whitespace-pre-wrap font-mono text-sm leading-7 text-foreground">{artifact.content}</pre> : <div className="grid h-full place-items-center text-sm text-muted-foreground">Select a file to preview it.</div>}</div></article>{artifact ? <ArtifactMetadata artifact={artifact} /> : <aside className="hidden border-l lg:block" />}</div></section>;
}
