"use client";

import { authClient } from "@learnos/auth/client";
import Link from "next/link";
import type { FormEvent } from "react";
import { useState } from "react";

import { Button } from "@/components/ui/button";

export default function VerifyEmailPage() { const [message, setMessage] = useState<string | null>(null); const [error, setError] = useState<string | null>(null); async function handleSubmit(event: FormEvent<HTMLFormElement>) { event.preventDefault(); const result = await authClient.sendVerificationEmail({ email: String(new FormData(event.currentTarget).get("email")), callbackURL: "/dashboard" }); if (result.error) { setError(result.error.message ?? "Unable to send verification email."); return; } setMessage("If the account exists, a verification link has been sent."); } return <main className="grid min-h-screen place-items-center p-6"><section className="w-full max-w-sm rounded-xl border bg-card p-6 shadow-sm"><Link className="font-mono text-xs text-muted-foreground" href="/">LEARNOS / VERIFY EMAIL</Link><h1 className="mt-3 text-2xl font-semibold tracking-tight">Verify your email</h1><p className="mt-2 text-sm text-muted-foreground">A verified address keeps your workspace secure.</p><form className="mt-6 space-y-4" onSubmit={handleSubmit}><input className="h-10 w-full rounded-md border bg-background px-3" name="email" placeholder="you@example.com" required type="email" />{message ? <p className="text-sm text-emerald-400">{message}</p> : null}{error ? <p className="text-sm text-red-400">{error}</p> : null}<Button className="w-full" type="submit">Resend verification email</Button></form></section></main>; }
