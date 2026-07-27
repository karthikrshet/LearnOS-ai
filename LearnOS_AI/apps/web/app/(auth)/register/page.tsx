import Link from "next/link";

import { RegisterForm } from "@/features/auth/register-form";

export default function RegisterPage() { return <main className="grid min-h-screen place-items-center p-6"><section className="w-full max-w-sm rounded-xl border bg-card p-6 shadow-sm"><Link className="font-mono text-xs text-muted-foreground" href="/">LEARNOS / CREATE ACCOUNT</Link><h1 className="mt-3 text-2xl font-semibold tracking-tight">Build your learning system</h1><p className="mt-2 text-sm text-muted-foreground">Create a private workspace for your goals and AI-generated artifacts.</p><RegisterForm /></section></main>; }
