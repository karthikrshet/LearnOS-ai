"use client";

import { authClient } from "@learnos/auth/client";
import Link from "next/link";
import type { FormEvent } from "react";
import { useState } from "react";

import { Button } from "@/components/ui/button";

export default function ForgotPasswordPage() { const [message, setMessage] = useState<string | null>(null); const [error, setError] = useState<string | null>(null); const [pending, setPending] = useState(false); async function handleSubmit(event: FormEvent<HTMLFormElement>) { event.preventDefault(); setPending(true); setError(null); const email = String(new FormData(event.currentTarget).get("email")); const result = await authClient.requestPasswordReset({ email, redirectTo: "/reset-password" }); setPending(false); if (result.error) { setError(result.error.message ?? "Unable to request a reset link."); return; } setMessage("If an account exists, a password reset link is on its way."); } return <main className="grid min-h-screen place-items-center p-6"><section className="w-full max-w-sm rounded-xl border bg-card p-6 shadow-sm"><Link className="font-mono text-xs text-muted-foreground" href="/sign-in">LEARNOS / PASSWORD RESET</Link><h1 className="mt-3 text-2xl font-semibold tracking-tight">Reset your password</h1><p className="mt-2 text-sm text-muted-foreground">We will send a secure, time-limited reset link.</p><form className="mt-6 space-y-4" onSubmit={handleSubmit}><input className="h-10 w-full rounded-md border bg-background px-3" name="email" placeholder="you@example.com" required type="email" />{message ? <p className="text-sm text-emerald-400">{message}</p> : null}{error ? <p className="text-sm text-red-400">{error}</p> : null}<Button className="w-full" disabled={pending} type="submit">{pending ? "Sending…" : "Send reset link"}</Button></form></section></main>; }
