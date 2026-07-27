import { ArrowRight, Sparkles } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { WorkspaceExplorer, type WorkspaceArtifactPreview } from "@/features/workspace/workspace-explorer";

const artifacts: readonly WorkspaceArtifactPreview[] = [
  { id: "demo-roadmap", title: "ROADMAP.md", updatedAt: "2026-07-16T00:00:00.000Z", version: 1, content: `# Backend Engineer at Stripe Roadmap

## Phase 1 — Foundations

- Master HTTP, REST, authentication, PostgreSQL, and TypeScript services.
- Practice query design, indexes, transactions, migrations, and test strategy.

## Phase 2 — Reliable Services

- Design idempotent payment-style APIs with safe retries.
- Add Redis caching, queues, rate limits, and background workers.

## Phase 3 — Production Systems

- Ship an observable multi-service project with runbooks and recovery paths.
- Explain consistency, availability, data integrity, and operational trade-offs.
` },
  { id: "demo-project-plan", title: "PROJECT_PLAN.md", updatedAt: "2026-07-16T00:00:00.000Z", version: 1, content: `# Project Plan

## Payment Ledger API

Build a double-entry ledger API with idempotency keys, transactional writes, and reconciliation.

## Subscription Billing Worker

Create a queue-backed worker that processes billing events, retries safely, and writes audit records.

## Usage Metering Platform

Design a metering pipeline that aggregates events into customer usage with explicit retention rules.
` },
  { id: "demo-architecture", title: "ARCHITECTURE.md", updatedAt: "2026-07-16T00:00:00.000Z", version: 1, content: `# Architecture

## System

~~~text
Client → API Gateway → Billing Service → PostgreSQL
                       ↘ Redis Cache
                       ↘ Event Queue → Worker → Ledger
~~~

## Key Decisions

- Require idempotency keys for state-changing requests.
- Commit ledger writes and event records in one transaction.
- Make retries asynchronous and consumers idempotent.
- Add audit logs and least-privilege access to sensitive actions.
` },
  { id: "demo-tasks", title: "TASKS.md", updatedAt: "2026-07-16T00:00:00.000Z", version: 1, content: `# Tasks

## Sprint 1 — API Foundation

- [ ] Define payment request and response schemas.
- [ ] Add transactional repository methods.
- [ ] Implement idempotency-key lookup and conflict handling.

## Sprint 2 — Reliability

- [ ] Publish events using an outbox pattern.
- [ ] Add a queue worker with exponential backoff.
- [ ] Add metrics, traces, and a health endpoint.

## Sprint 3 — Production Readiness

- [ ] Add integration tests for retries and duplicate submissions.
- [ ] Write a failed-event runbook and architecture walkthrough.
` },
  { id: "demo-codex", title: "CODEX_PROMPTS.md", updatedAt: "2026-07-16T00:00:00.000Z", version: 1, content: `# Codex Prompts

## Implement an idempotent payment endpoint

~~~text
Implement POST /v1/payments in strict TypeScript. Validate input with Zod,
require an Idempotency-Key header, persist the request and ledger entries in a
single database transaction, and return the original response for duplicate keys.
Include tests for duplicate requests, invalid input, and transaction failure.
~~~

## Design the event outbox

~~~text
Add an outbox table and worker design for reliably publishing payment events.
Explain retry strategy, ordering assumptions, idempotent consumer behavior,
observability, and failure recovery. Keep the implementation production-safe.
~~~
` },
];

export function DemoWorkspace() {
  return <main className="mx-auto max-w-7xl px-6 py-6 sm:py-10"><header className="mb-10 flex items-center justify-between gap-4"><Link className="flex items-center gap-2 font-semibold tracking-tight" href="/"><span className="grid size-8 place-items-center rounded-lg bg-foreground text-sm text-background">L</span>LearnOS AI</Link><Button asChild size="sm" variant="outline"><Link href="/goals">Build your own <ArrowRight className="ml-2 size-3.5" /></Link></Button></header><section className="mb-8 rounded-2xl border bg-[radial-gradient(circle_at_85%_0%,rgba(148,163,184,0.16),transparent_45%)] p-6 md:p-8"><p className="inline-flex items-center gap-2 rounded-full border bg-card/60 px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground"><Sparkles className="size-3" />Demo mode</p><h1 className="mt-4 text-3xl font-semibold tracking-[-0.04em]">Become a Backend Engineer at Stripe</h1><p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">Explore a pre-built, read-only LearnOS workspace. It demonstrates the complete artifact flow from career goal to roadmap, projects, architecture, tasks, and Codex prompts.</p></section><WorkspaceExplorer artifacts={artifacts} /></main>;
}
