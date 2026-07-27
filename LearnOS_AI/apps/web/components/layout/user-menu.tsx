"use client";

import { authClient } from "@learnos/auth/client";
import { LogOut, Settings, UserRound } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/ui/button";

function initialFor(name: string | null | undefined, email: string | null | undefined): string {
  return (name?.trim().charAt(0) || email?.trim().charAt(0) || "U").toUpperCase();
}

export function UserMenu() {
  const router = useRouter();
  const session = authClient.useSession();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const user = session.data?.user;

  async function signOut(): Promise<void> {
    setPending(true);
    setError(null);
    const result = await authClient.signOut();
    setPending(false);
    if (result.error) {
      setError(result.error.message ?? "Unable to sign out.");
      return;
    }
    router.replace("/sign-in");
    router.refresh();
  }

  return (
    <details className="relative ml-2">
      <summary aria-label="Open account menu" className="grid size-7 cursor-pointer list-none place-items-center rounded-full bg-muted text-xs font-semibold outline-none ring-offset-background focus-visible:ring-2 focus-visible:ring-primary/50">{initialFor(user?.name, user?.email)}</summary>
      <div className="absolute right-0 top-9 z-30 w-64 rounded-lg border bg-popover p-2 text-popover-foreground shadow-xl">
        <div className="border-b px-2 py-2"><p className="truncate text-sm font-medium">{user?.name ?? "LearnOS member"}</p><p className="truncate text-xs text-muted-foreground">{user?.email ?? "Loading account…"}</p></div>
        <Link className="mt-1 flex items-center gap-2 rounded-md px-2 py-2 text-sm hover:bg-muted" href="/settings"><Settings className="size-4" />Settings</Link>
        <Link className="flex items-center gap-2 rounded-md px-2 py-2 text-sm hover:bg-muted" href="/dashboard"><UserRound className="size-4" />Account overview</Link>
        <Button className="mt-1 w-full justify-start gap-2" disabled={pending} onClick={signOut} size="sm" variant="ghost"><LogOut className="size-4" />{pending ? "Signing out…" : "Sign out"}</Button>
        {error ? <p className="px-2 pb-1 text-xs text-red-400">{error}</p> : null}
      </div>
    </details>
  );
}
