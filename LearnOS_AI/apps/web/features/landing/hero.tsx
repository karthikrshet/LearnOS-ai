"use client";

import { motion } from "framer-motion";
import {
  ArrowRight,
  BrainCircuit,
  Check,
  Code2,
  FileCode2,
  FileText,
  GraduationCap,
  LayoutDashboard,
  ListChecks,
  Sparkles,
  Target,
} from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";

const features = [
  { description: "Turn vague ambition into a phased, practical path.", icon: Target, title: "Learning roadmaps" },
  { description: "Build portfolio work that proves real technical depth.", icon: Code2, title: "Portfolio projects" },
  { description: "Learn the decisions behind scalable systems and APIs.", icon: BrainCircuit, title: "System architectures" },
  { description: "Open a workspace with build tasks and Codex-ready prompts.", icon: FileCode2, title: "Codex workspaces" },
  { description: "Convert lecture material into durable recall practice.", icon: GraduationCap, title: "Flashcards and quizzes" },
  { description: "Practice directly from the projects you are building.", icon: ListChecks, title: "Interview preparation" },
] as const;

const outcomes = [
  "Build a portfolio you can explain with confidence",
  "Know what to learn next and why it matters",
  "Turn study time into concrete, shippable work",
  "Practice interviews from your own technical story",
] as const;

const workspaceFiles = ["ROADMAP.md", "PROJECT_PLAN.md", "ARCHITECTURE.md", "TASKS.md", "CODEX_PROMPTS.md"] as const;

function ProductPreview() {
  return (
    <div className="relative mx-auto w-full max-w-xl">
      <div className="absolute -inset-8 -z-10 rounded-full bg-[radial-gradient(circle,rgba(148,163,184,0.22),transparent_66%)] blur-2xl" />
      <motion.div animate={{ opacity: 1, rotateX: 0, y: 0 }} className="overflow-hidden rounded-2xl border bg-card shadow-2xl shadow-black/30" initial={{ opacity: 0, rotateX: 7, y: 18 }} transition={{ delay: 0.12, duration: 0.65, ease: "easeOut" }}>
        <div className="flex items-center justify-between border-b bg-muted/20 px-4 py-3">
          <div className="flex items-center gap-2"><span className="size-2 rounded-full bg-red-400/70" /><span className="size-2 rounded-full bg-amber-300/70" /><span className="size-2 rounded-full bg-emerald-400/70" /></div>
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">LearnOS workspace</p>
          <span className="w-8" />
        </div>
        <div className="grid min-h-[25rem] grid-cols-[11rem_minmax(0,1fr)]">
          <aside className="border-r bg-muted/15 p-3">
            <p className="mb-3 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">Explorer</p>
            <div className="space-y-1">{workspaceFiles.map((file, index) => <div className={`flex items-center gap-2 rounded px-2 py-1.5 font-mono text-[11px] ${index === 0 ? "bg-muted text-foreground" : "text-muted-foreground"}`} key={file}><FileText className="size-3.5" />{file}</div>)}</div>
          </aside>
          <article className="min-w-0 p-5">
            <p className="font-mono text-[10px] text-muted-foreground">workspace / ROADMAP.md</p>
            <div className="mt-5 space-y-4">
              <div><p className="text-lg font-semibold">Backend Engineer Roadmap</p><p className="mt-1 text-sm text-muted-foreground">A focused path to production-ready backend systems.</p></div>
              {["Foundations: HTTP, SQL, and testing", "Build services with Redis and queues", "Ship an observable production project"].map((item, index) => <div className="flex gap-3" key={item}><span className="grid size-6 shrink-0 place-items-center rounded border font-mono text-[10px] text-muted-foreground">0{index + 1}</span><p className="pt-1 text-sm">{item}</p></div>)}
            </div>
          </article>
        </div>
      </motion.div>
    </div>
  );
}

export function LandingHero() {
  return (
    <main className="overflow-hidden">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[50rem] bg-[radial-gradient(circle_at_50%_0%,rgba(148,163,184,0.17),transparent_50%)]" />
      <section className="relative mx-auto max-w-6xl px-6 py-6">
        <header className="flex items-center justify-between">
          <Link className="flex items-center gap-2 font-semibold tracking-tight" href="/"><span className="grid size-8 place-items-center rounded-lg bg-foreground text-sm text-background">L</span>LearnOS AI</Link>
          <div className="flex items-center gap-2"><Button asChild size="sm" variant="ghost"><Link href="/demo">View demo</Link></Button><Button asChild size="sm" variant="ghost"><Link href="/sign-in">Sign in</Link></Button><Button asChild className="hidden sm:inline-flex" size="sm"><Link href="/goals">Start building</Link></Button></div>
        </header>
        <div className="grid min-h-[42rem] items-center gap-14 py-16 lg:grid-cols-[1.05fr_0.95fr]">
          <motion.div animate={{ opacity: 1, y: 0 }} initial={{ opacity: 0, y: 16 }} transition={{ duration: 0.5, ease: "easeOut" }}>
            <p className="mb-5 inline-flex items-center gap-2 rounded-full border bg-card/70 px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground"><Sparkles className="size-3" />The open learning operating system</p>
            <h1 className="max-w-3xl text-5xl font-semibold tracking-[-0.055em] sm:text-6xl lg:text-7xl">Your AI Learning Operating System</h1>
            <p className="mt-6 max-w-xl text-lg leading-8 text-muted-foreground">Transform any career goal into a complete learning system: a roadmap, projects, architecture, tasks, study material, and interview practice built around the work you want to ship.</p>
            <div className="mt-7 grid gap-2 text-sm sm:grid-cols-2">{["Learning Roadmaps", "Portfolio Projects", "System Architectures", "Codex Workspaces", "Flashcards and Quizzes", "Interview Preparation"].map((item) => <p className="flex items-center gap-2" key={item}><Check className="size-4 text-emerald-400" />{item}</p>)}</div>
            <div className="mt-9 flex flex-wrap gap-3"><Button asChild size="lg"><Link href="/goals">Generate your workspace <ArrowRight className="ml-2 size-4" /></Link></Button><Button asChild size="lg" variant="outline"><Link href="/demo">Open demo workspace</Link></Button></div>
          </motion.div>
          <ProductPreview />
        </div>
      </section>
      <section className="border-y bg-card/30"><div className="mx-auto max-w-6xl px-6 py-20"><div className="max-w-2xl"><p className="font-mono text-[11px] uppercase tracking-[0.18em] text-muted-foreground">Built for deliberate learners</p><h2 className="mt-3 text-3xl font-semibold tracking-[-0.035em]">Everything between a goal and a finished project.</h2></div><div className="mt-10 grid gap-3 md:grid-cols-2 lg:grid-cols-3">{features.map(({ description, icon: Icon, title }) => <motion.article className="rounded-xl border bg-background/40 p-5" key={title} whileHover={{ y: -3 }}><span className="grid size-9 place-items-center rounded-lg border bg-muted/50"><Icon className="size-4" /></span><h3 className="mt-5 font-medium">{title}</h3><p className="mt-2 text-sm leading-6 text-muted-foreground">{description}</p></motion.article>)}</div></div></section>
      <section className="mx-auto max-w-6xl px-6 py-24" id="how-it-works"><div className="grid gap-12 lg:grid-cols-[0.8fr_1.2fr]"><div><p className="font-mono text-[11px] uppercase tracking-[0.18em] text-muted-foreground">How it works</p><h2 className="mt-3 text-3xl font-semibold tracking-[-0.035em]">A clear path from intent to execution.</h2><p className="mt-4 text-sm leading-6 text-muted-foreground">LearnOS does not leave you with a chat transcript. It gives you an organized workspace you can inspect, edit, export, and use while you build.</p></div><ol className="grid gap-3">{[["01", "Describe your ambition", "Start with a goal such as becoming a Backend Engineer at Stripe."], ["02", "Let specialized agents plan", "Career, project, architecture, and Codex planning agents work in sequence."], ["03", "Open your buildable workspace", "Review files, edit the plan, export it, and turn the prompts into working software."]].map(([number, title, description]) => <li className="flex gap-4 rounded-xl border bg-card/40 p-5" key={number}><span className="font-mono text-xs text-muted-foreground">{number}</span><div><h3 className="font-medium">{title}</h3><p className="mt-1 text-sm leading-6 text-muted-foreground">{description}</p></div></li>)}</ol></div></section>
      <section className="border-y bg-[radial-gradient(circle_at_75%_20%,rgba(148,163,184,0.13),transparent_45%)]"><div className="mx-auto grid max-w-6xl gap-10 px-6 py-24 lg:grid-cols-[1.1fr_0.9fr]"><div><p className="font-mono text-[11px] uppercase tracking-[0.18em] text-muted-foreground">Product preview</p><h2 className="mt-3 text-3xl font-semibold tracking-[-0.035em]">Your learning should look like a project, not a conversation.</h2><p className="mt-4 max-w-xl text-sm leading-6 text-muted-foreground">Explore a VS Code-inspired file tree, keep versioned plans, download a complete ZIP, and bring the exact context you need into your coding environment.</p><Button asChild className="mt-7" variant="secondary"><Link href="/demo">Explore the demo <ArrowRight className="ml-2 size-4" /></Link></Button></div><div className="rounded-2xl border bg-card p-4 shadow-xl shadow-black/10"><div className="flex items-center gap-2 border-b pb-3 font-mono text-[10px] text-muted-foreground"><LayoutDashboard className="size-3.5" /> Learning command center</div><div className="mt-4 grid grid-cols-2 gap-3">{[["Skills planned", "24"], ["Projects", "4"], ["Readiness", "80%"], ["Tasks", "36"]].map(([label, value]) => <div className="rounded-lg border bg-muted/30 p-4" key={label}><p className="font-mono text-[10px] uppercase tracking-wide text-muted-foreground">{label}</p><p className="mt-2 text-2xl font-semibold">{value}</p></div>)}</div><div className="mt-3 rounded-lg border p-4"><p className="text-sm font-medium">Next: Build Redis-backed rate limiting</p><div className="mt-3 h-1.5 overflow-hidden rounded-full bg-muted"><div className="h-full w-2/3 rounded-full bg-foreground" /></div><p className="mt-2 text-xs text-muted-foreground">12 of 18 learning tasks complete</p></div></div></div></section>
      <section className="mx-auto max-w-6xl px-6 py-24"><div className="grid gap-12 rounded-2xl border bg-card/50 p-8 md:p-12 lg:grid-cols-[0.95fr_1.05fr]"><div><p className="font-mono text-[11px] uppercase tracking-[0.18em] text-muted-foreground">Student outcomes</p><h2 className="mt-3 text-3xl font-semibold tracking-[-0.035em]">Build evidence, not just knowledge.</h2></div><ul className="space-y-4">{outcomes.map((outcome) => <li className="flex gap-3 text-sm leading-6" key={outcome}><span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-emerald-500/15 text-emerald-400"><Check className="size-3" /></span>{outcome}</li>)}</ul></div></section>
      <section className="mx-auto max-w-6xl px-6 pb-24"><div className="relative overflow-hidden rounded-2xl border bg-foreground px-7 py-12 text-background md:px-12"><div className="absolute right-0 top-0 size-64 translate-x-1/3 -translate-y-1/3 rounded-full bg-background/10 blur-3xl" /><div className="relative max-w-2xl"><p className="font-mono text-[11px] uppercase tracking-[0.18em] text-background/60">Start with one ambitious sentence</p><h2 className="mt-3 text-3xl font-semibold tracking-[-0.035em]">Turn your next learning goal into something you can ship.</h2><p className="mt-4 text-sm leading-6 text-background/70">Make the plan concrete. Build the proof. LearnOS will organize the work.</p><Button asChild className="mt-7 bg-background text-foreground hover:bg-background/90" size="lg"><Link href="/goals">Generate Workspace <ArrowRight className="ml-2 size-4" /></Link></Button></div></div></section>
    </main>
  );
}
