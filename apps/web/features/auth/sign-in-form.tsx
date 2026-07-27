"use client";

import { authClient } from "@learnos/auth/client";
import type { Route } from "next";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { FormEvent } from "react";
import { useState } from "react";

import { Button } from "@/components/ui/button";

export function SignInForm() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);

    const form = new FormData(event.currentTarget);
    const result = await authClient.signIn.email({
      email: String(form.get("email")),
      password: String(form.get("password")),
      callbackURL: "/dashboard",
    });

    setPending(false);
    if (result.error) {
      setError(result.error.message ?? "Unable to sign in.");
      return;
    }

    router.push("/dashboard");
    router.refresh();
  }

  return (
    <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
      <label className="block text-sm font-medium">Email<input className="mt-2 h-10 w-full rounded-md border bg-background px-3" name="email" required type="email" /></label>
      <label className="block text-sm font-medium">Password<input className="mt-2 h-10 w-full rounded-md border bg-background px-3" name="password" required type="password" /></label>
      {error ? <p className="text-sm text-red-400">{error}</p> : null}
      <Button className="w-full" disabled={pending} type="submit">{pending ? "Signing in…" : "Sign in"}</Button>
      <div className="flex justify-between text-xs text-muted-foreground"><Link className="hover:text-foreground" href={"/forgot-password" as Route}>Forgot password?</Link><Link className="hover:text-foreground" href={"/register" as Route}>Create account</Link></div>
    </form>
  );
}
