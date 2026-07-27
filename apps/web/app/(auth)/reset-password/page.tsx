"use client";

import { authClient } from "@learnos/auth/client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import type { FormEvent } from "react";
import { Suspense, useState } from "react";

import { Button } from "@/components/ui/button";

function ResetPasswordForm() { const params = useSearchParams(); const [error, setError] = useState<string | null>(null); const [complete, setComplete] = useState(false); const [pending, setPending] = useState(false); async function handleSubmit(event: FormEvent<HTMLFormElement>) { event.preventDefault(); const token = params.get("token"); if (!token) { setError("This reset link is invalid or expired."); return; } setPending(true); const result = await authClient.resetPassword({ token, newPassword: String(new FormData(event.currentTarget).get("password")) }); setPending(false); if (result.error) { setError(result.error.message ?? "Unable to reset password."); return; } setComplete(true); } return <main className="grid min-h-screen place-items-center p-6"><section className="w-full max-w-sm rounded-xl border bg-card p-6 shadow-sm"><Link className="font-mono text-xs text-muted-foreground" href="/">LEARNOS / NEW PASSWORD</Link><h1 className="mt-3 text-2xl font-semibold tracking-tight">Set a new password</h1>{complete ? <p className="mt-5 text-sm text-emerald-400">Password updated. <Link className="underline" href="/sign-in">Sign in</Link></p> : <form className="mt-6 space-y-4" onSubmit={handleSubmit}><input className="h-10 w-full rounded-md border bg-background px-3" minLength={12} name="password" placeholder="New password" required type="password" />{error ? <p className="text-sm text-red-400">{error}</p> : null}<Button className="w-full" disabled={pending} type="submit">{pending ? "Updating…" : "Update password"}</Button></form>}</section></main>; }

export default function ResetPasswordPage() { return <Suspense fallback={<main className="grid min-h-screen place-items-center text-sm text-muted-foreground">Loading secure reset form…</main>}><ResetPasswordForm /></Suspense>; }
