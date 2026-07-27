"use client";

import { BookOpen, Bot, FolderKanban, GraduationCap, LayoutDashboard, Settings, Sparkles } from "lucide-react";
import type { Route } from "next";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

const commands = [
  { href: "/dashboard", icon: LayoutDashboard, keywords: "home overview metrics", label: "Open dashboard" },
  { href: "/goals", icon: Sparkles, keywords: "create generate workspace", label: "Generate workspace" },
  { href: "/workspaces", icon: FolderKanban, keywords: "files explorer artifacts", label: "Browse workspaces" },
  { href: "/lecture-assistant", icon: GraduationCap, keywords: "upload notes flashcards quiz", label: "Open lecture assistant" },
  { href: "/agents", icon: Bot, keywords: "runs cost usage models orchestration", label: "Open agent operations" },
  { href: "/interview-prep", icon: BookOpen, keywords: "technical behavioral prep", label: "Open interview prep" },
  { href: "/settings", icon: Settings, keywords: "account api key provider", label: "Open settings" },
] as const;

export function CommandPalette({ onClose, open }: { onClose: () => void; open: boolean }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  useEffect(() => { if (!open) return; const handler = (event: KeyboardEvent) => { if (event.key === "Escape") onClose(); }; window.addEventListener("keydown", handler); return () => window.removeEventListener("keydown", handler); }, [onClose, open]);
  const filtered = useMemo(() => { const normalized = query.trim().toLowerCase(); return normalized ? commands.filter((command) => `${command.label} ${command.keywords}`.includes(normalized)) : commands; }, [query]);
  if (!open) return null;
  return <div className="fixed inset-0 z-[60] grid place-items-start bg-black/55 px-4 pt-[14vh]" role="dialog" aria-modal="true" aria-label="Command palette"><button aria-label="Close command palette" className="absolute inset-0" onClick={onClose} type="button" /><section className="relative w-full max-w-xl overflow-hidden rounded-xl border bg-card shadow-2xl"><input autoFocus className="h-12 w-full border-b bg-transparent px-4 text-sm outline-none placeholder:text-muted-foreground" onChange={(event) => setQuery(event.target.value)} placeholder="Search commands…" value={query} /><div className="max-h-[22rem] overflow-y-auto p-2">{filtered.map((command) => { const Icon = command.icon; return <button className="flex w-full items-center gap-3 rounded-md px-3 py-3 text-left text-sm hover:bg-muted" key={command.href} onClick={() => { router.push(command.href as Route); onClose(); }} type="button"><Icon className="size-4 text-muted-foreground" />{command.label}</button>; })}{filtered.length === 0 ? <p className="p-4 text-sm text-muted-foreground">No matching commands.</p> : null}</div><p className="border-t px-4 py-2 font-mono text-[10px] text-muted-foreground">ESC to close · ⌘K / CTRL+K to open</p></section></div>;
}
