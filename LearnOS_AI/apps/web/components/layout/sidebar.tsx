"use client";

import { Bot, FileText, FolderKanban, GraduationCap, LayoutDashboard, Settings, ShieldCheck, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Route } from "next";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { NavigationItem } from "@/types/navigation";

const navigation: readonly NavigationItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/goals", label: "Goals", icon: FileText },
  { href: "/workspaces", label: "Workspaces", icon: FolderKanban },
  { href: "/lecture-assistant", label: "Lecture Assistant", icon: GraduationCap },
  // The typed route union is generated during the Next build. Keep this link
  // available to the shell on a fresh checkout before that first generation.
  { href: "/agents" as Route, label: "Agent Operations", icon: Bot },
  { href: "/interview-prep", label: "Interview Prep", icon: Bot },
  { href: "/settings", label: "Settings", icon: Settings },
];

function NavigationLinks({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  return <nav aria-label="Main navigation" className="flex-1 space-y-1 p-3">{navigation.map((item) => { const active = pathname === item.href || pathname.startsWith(`${item.href}/`); const Icon = item.icon; return <Link className={cn("flex items-center gap-3 rounded-md px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground", active && "bg-muted text-foreground")} href={item.href} key={item.href} onClick={onNavigate}><Icon aria-hidden="true" className="size-4" />{item.label}</Link>; })}</nav>;
}

function Brand() { return <Link className="flex h-16 items-center gap-2 border-b px-5 font-semibold tracking-tight" href="/dashboard"><span className="grid size-7 place-items-center rounded-md bg-foreground text-background">L</span><span>LearnOS AI</span></Link>; }

export function Sidebar() { return <aside className="hidden min-h-screen border-r border-border bg-card/40 lg:sticky lg:top-0 lg:flex lg:flex-col"><Brand /><NavigationLinks /><div className="border-t p-3"><Link className="flex items-center gap-3 rounded-md px-3 py-2 text-sm text-muted-foreground hover:bg-muted hover:text-foreground" href="/admin"><ShieldCheck aria-hidden="true" className="size-4" />Admin</Link></div></aside>; }

export function MobileNavigation({ open, onClose }: { onClose: () => void; open: boolean }) { if (!open) return null; return <div className="fixed inset-0 z-50 lg:hidden"><button aria-label="Close navigation" className="absolute inset-0 bg-black/50" onClick={onClose} type="button" /><aside className="relative flex h-full w-72 flex-col border-r bg-background shadow-2xl"><div className="flex items-center justify-between border-b pr-2"><Brand /><Button aria-label="Close navigation" onClick={onClose} size="icon" variant="ghost"><X className="size-4" /></Button></div><NavigationLinks onNavigate={onClose} /><div className="border-t p-3"><Link className="flex items-center gap-3 rounded-md px-3 py-2 text-sm text-muted-foreground hover:bg-muted hover:text-foreground" href="/admin" onClick={onClose}><ShieldCheck className="size-4" />Admin</Link></div></aside></div>; }
