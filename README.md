# AI Agent Control Tower (AgentOps) — v1

One place to see, control, and audit every AI agent you run.

**This is a demo build.** Mock data, mock policy evaluation. Nothing here enforces
anything in a real system — a real distributed enforcement engine is v2. See
[PRD.md](PRD.md) for scope and [DIAGRAMS.md](DIAGRAMS.md) for the architecture.

## Run it

```bash
npm install && npm run dev
```

Then open http://localhost:3000. In a second terminal:

```bash
npm run demo
```

That drives the real HTTP API through the seven acceptance steps and prints the
PRD §6 success metrics. Walkthrough: [docs/DEMO.md](docs/DEMO.md).

```bash
npm test
```

15 unit tests — the hash chain (including two tamper cases) and all seven branches
of the decision path.

## What's built

| PRD §4 scope | Where |
|---|---|
| Agent Registry | `/agents`, `app/api/agents/` |
| Audit Log (tamper-evident) | `/audit`, `lib/domain/auditChain.ts` |
| RBAC | step 3 of `lib/domain/evaluate.ts`, tools declared per agent |
| Approval Gates | `/approvals`, `app/api/approvals/` |
| Monitoring + Kill-switch | `/`, `app/api/monitor`, `app/api/agents/[id]/status` |

## How a decision is made

`evaluateAction()` in [lib/domain/evaluate.ts](lib/domain/evaluate.ts) — pure, no I/O,
seven ordered branches implementing DIAGRAMS.md §2:

1. not registered → **blocked** (and alerted)
2. disabled by kill-switch → denied
3. action type not in the agent's declared tools → denied (RBAC)
4. matching policy denies → denied
5. matching policy requires approval → pending
6. hourly rate limit exceeded → denied
7. otherwise → allowed

Precedence: a policy naming an agent beats one naming a risk level beats a catch-all;
an exact action type beats `*`.

## Enforced vs monitored

Every policy carries `enforcement: "enforced" | "monitor_only"`. A monitor-only match
returns **allowed** and records `wouldHaveBeen` — what an enforcing engine would have
done. The UI renders both, differently, everywhere. This is deliberate: PRD §7's third
risk is a false sense of safety, so the product never implies it blocked something it
only watched.

## Audit integrity

Entries are append-only and sealed with SHA-256 over a canonical field order plus the
previous entry's hash. `verifyChain()` recomputes the whole chain and reports the exact
`seq` where it breaks. Editing or deleting any entry is therefore *evident* — not
impossible. Approval decisions append a new entry referencing the original; they never
amend it.

## Stack

Next.js 15 (App Router) · TypeScript strict · Tailwind 4. State is an in-memory store
seeded from [data/seed.json](data/seed.json) — no database, no auth (the role switcher
in the header is a labelled mock). `POST /api/dev/reset` reseeds it.
