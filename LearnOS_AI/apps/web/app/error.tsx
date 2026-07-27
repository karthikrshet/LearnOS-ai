"use client";

import { useEffect } from "react";

import { Button } from "@/components/ui/button";

export default function GlobalError({
  error,
  reset
}: Readonly<{ error: Error & { digest?: string }; reset: () => void }>) {
  useEffect(() => {
    console.error("Unhandled route error", error);
  }, [error]);

  return (
    <main className="grid min-h-screen place-items-center p-6">
      <section className="max-w-md space-y-4 text-center">
        <p className="text-sm font-medium text-muted-foreground">Unexpected error</p>
        <h1 className="text-2xl font-semibold tracking-tight">The workspace could not load.</h1>
        <p className="text-sm text-muted-foreground">Your work is safe. Try loading this view again.</p>
        <Button onClick={reset}>Try again</Button>
      </section>
    </main>
  );
}
