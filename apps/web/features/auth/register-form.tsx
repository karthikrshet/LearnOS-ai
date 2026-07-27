"use client";

import { authClient } from "@learnos/auth/client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { FormEvent } from "react";
import { useState } from "react";

import { Button } from "@/components/ui/button";

export function RegisterForm() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  async function handleSubmit(event: FormEvent<HTMLFormElement>) { event.preventDefault(); setPending(true); setError(null); const form = new FormData(event.currentTarget); const result = await authClient.signUp.email({ name: String(form.get("name")), email: String(form.get("email")), password: String(form.get("password")), callbackURL: "/dashboard" }); setPending(false); if (result.error) { setError(result.error.message ?? "Unable to create your account."); return; } router.push("/dashboard"); router.refresh(); }
  return <form className="mt-6 space-y-4" onSubmit={handleSubmit}><label className="block text-sm font-medium">Name<input className="mt-2 h-10 w-full rounded-md border bg-background px-3" name="name" required /></label><label className="block text-sm font-medium">Email<input className="mt-2 h-10 w-full rounded-md border bg-background px-3" name="email" required type="email" /></label><label className="block text-sm font-medium">Password<input className="mt-2 h-10 w-full rounded-md border bg-background px-3" minLength={12} name="password" required type="password" /></label>{error ? <p className="text-sm text-red-400">{error}</p> : null}<Button className="w-full" disabled={pending} type="submit">{pending ? "Creating account…" : "Create account"}</Button><p className="text-center text-xs text-muted-foreground">Already have an account? <Link className="text-foreground hover:underline" href="/sign-in">Sign in</Link></p></form>;
}
