"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Menu, Moon, Search, Sun } from "lucide-react";
import { useEffect, useState } from "react";
import { useTheme } from "next-themes";

import { MobileNavigation } from "@/components/layout/sidebar";
import { CommandPalette } from "@/components/layout/command-palette";
import { UserMenu } from "@/components/layout/user-menu";
import { Button } from "@/components/ui/button";

type Workspace = { id: string; title: string };
type ActiveWorkspace = { workspaceId: string | null };

export function TopNavigation() {
  const { resolvedTheme, setTheme } = useTheme();
  const [menuOpen, setMenuOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const queryClient = useQueryClient();
  const workspaces = useQuery({ queryKey: ["workspaces"], queryFn: async (): Promise<Workspace[]> => { const response = await fetch("/api/v1/workspaces"); if (!response.ok) return []; return (await response.json() as { workspaces: Workspace[] }).workspaces; } });
  const activeWorkspace = useQuery({ queryKey: ["active-workspace"], queryFn: async (): Promise<ActiveWorkspace> => { const response = await fetch("/api/v1/workspaces/active"); if (!response.ok) return { workspaceId: null }; return response.json() as Promise<ActiveWorkspace>; } });
  const switcher = useMutation({ mutationFn: async (workspaceId: string) => { const response = await fetch("/api/v1/workspaces/active", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ workspaceId }) }); if (!response.ok) throw new Error("Unable to switch workspace."); }, onSuccess: async () => { await queryClient.invalidateQueries({ queryKey: ["active-workspace"] }); await queryClient.invalidateQueries({ queryKey: ["dashboard"] }); } });
  useEffect(() => { const handler = (event: KeyboardEvent) => { if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") { event.preventDefault(); setCommandOpen(true); } }; window.addEventListener("keydown", handler); return () => window.removeEventListener("keydown", handler); }, []);
  return <><header className="sticky top-0 z-10 flex h-16 items-center justify-between border-b bg-background/85 px-4 backdrop-blur sm:px-8"><div className="flex min-w-0 items-center gap-2"><Button aria-label="Open navigation" className="lg:hidden" onClick={() => setMenuOpen(true)} size="icon" variant="ghost"><Menu className="size-4" /></Button><span className="hidden font-mono text-xs text-foreground sm:inline">LEARNOS</span><select aria-label="Active workspace" className="max-w-44 truncate rounded-md border bg-background px-2 py-1.5 text-xs text-muted-foreground outline-none focus:ring-2 focus:ring-primary/40" disabled={switcher.isPending || !workspaces.data?.length} onChange={(event) => { if (event.target.value) switcher.mutate(event.target.value); }} value={activeWorkspace.data?.workspaceId ?? ""}><option value="">{workspaces.data?.length ? "Select workspace" : "No workspaces"}</option>{workspaces.data?.map((workspace) => <option key={workspace.id} value={workspace.id}>{workspace.title}</option>)}</select></div><div className="flex items-center gap-1"><Button aria-label="Search commands" onClick={() => setCommandOpen(true)} size="icon" variant="ghost"><Search className="size-4" /></Button><Button aria-label="Toggle color theme" onClick={() => setTheme(resolvedTheme === "light" ? "dark" : "light")} size="icon" variant="ghost">{resolvedTheme === "light" ? <Moon className="size-4" /> : <Sun className="size-4" />}</Button><UserMenu /></div></header><MobileNavigation onClose={() => setMenuOpen(false)} open={menuOpen} /><CommandPalette onClose={() => setCommandOpen(false)} open={commandOpen} /></>;
}
