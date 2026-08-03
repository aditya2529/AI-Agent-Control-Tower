# PROMPTS — AI Agent Control Tower (v1)

Build prompts that take this repo from empty to a demoable **v1**: agent registry + tamper-evident audit log + dashboard, on mock data.

Companion docs: [PRD.md](PRD.md) (scope, metrics, risks) and [DIAGRAMS.md](DIAGRAMS.md) (architecture + the action-governance flow these prompts implement).

---

## How to use this file

1. Run the prompts **in order**. Each one assumes the previous one landed.
2. **Paste `P0 · Context Primer` at the top of every prompt.** It is the scope fence; without it the coding agent drifts into v2/v3 territory (real policy engines, integrations, auth).
3. **One prompt per session, one commit per prompt.** Keeps the diff reviewable and lets you re-run a prompt cleanly if the output is wrong.
4. Check the **Done when** list before moving on. If an item fails, reply with the failing item rather than starting the next prompt.
5. Prompts are copy-paste blocks. Everything inside a `~~~` fence is the prompt.

### Prompt index

| # | Prompt | Produces |
|---|---|---|
| P0 | Context Primer | Reusable preamble (not a build step) |
| P1 | Scaffold | Next.js + TS + Tailwind app shell |
| P2 | Domain model + mock store | Types, hash-chained audit log, seed data |
| P3 | Agent Registry | Registry list / detail / register form |
| P4 | Audit Log | Filterable log + integrity check UI |
| P5 | Governance decision path | `evaluateAction()` + action endpoint |
| P6 | Monitoring + kill-switch | Live feed, alerts, disable/enable |
| P7 | Approval queue | Gate config + pending queue |
| P8 | Demo scenario | Scripted run covering the success metrics |
| P9 | Review | Self-review against PRD §6 and §7 |

### Coverage map (PRD §4 → prompts)

| MVP scope item | Covered by |
|---|---|
| Agent Registry | P2, P3 |
| Audit Log (tamper-evident) | P2, P4 |
| Access Control (RBAC) | P2, P3, P5 |
| Approval Gates | P2, P5, P7 |
| Monitoring + Kill-switch | P5, P6 |

Architecture nodes from [DIAGRAMS.md](DIAGRAMS.md): Agent Registry → P3 · Policy/RBAC Engine → P5 · Audit Log → P2/P4 · Human Approver → P7 · Monitoring + Alerts → P6 · Kill-switch → P6 · Dashboard → P1/P3/P4/P6 · the agents themselves → simulated in P8 (real agent SDKs are out of scope, see P0).

### A note on two PRD sections that disagree

PRD §4 lists **RBAC** and **Approval Gates** as MVP scope, but §8 puts "real RBAC + policy enforcement + approval gates" in **v2**. These prompts resolve it as:

> **v1 ships the shape, not the engine.** Roles, policies, and approval gates are modelled as data, evaluated by one deliberately simple mock function, and displayed in the UI. Every policy carries an `enforcement` field (`enforced` or `monitor_only`) that the UI must surface. The real distributed enforcement layer is v2.

This exists to defuse PRD §7's third risk ("false sense of safety") — the product must never imply it is blocking something it is only watching.

---

## P0 · Context Primer

Paste this above every build prompt.

~~~text
CONTEXT — AI Agent Control Tower (internally: AgentOps)

Product in one line: one place to see, control, and audit every AI agent you run.

Why it exists: as an org builds more AI agents, there is no single place to track,
control, and audit them. Regulated buyers (bank risk / IT leadership) will not allow
agents to scale without this. Users are delivery leads, the platform team, and
security/compliance.

Read PRD.md and DIAGRAMS.md in this repo before writing code. DIAGRAMS.md section 2
is the exact decision flow the governance path must implement.

WE ARE BUILDING v1 ONLY: agent registry + tamper-evident audit log + dashboard,
running entirely on mock data.

IN SCOPE for v1:
- Agent registry: name, purpose, owner, tools it may use, risk level.
- Append-only, hash-chained audit log of every agent action.
- RBAC, policies, and approval gates modelled as DATA and evaluated by ONE simple
  mock function. Not a real policy engine.
- Monitoring view and a working kill-switch (disable any agent instantly).
- A human approval queue over mock requests.

OUT OF SCOPE for v1 — do not build, do not scaffold, do not add dependencies for:
- A real policy engine, rules DSL, or distributed enforcement (v2).
- Integrations with real agent frameworks, ticketing, or cloud providers (v2).
- Authentication, SSO, or user accounts. Simulate the current user with a hardcoded
  role switcher.
- A database, ORM, or migrations. State is an in-memory store seeded from JSON.
- Model-risk sign-off and compliance/EU AI Act reporting (v3).

HARD CONSTRAINTS:
1. Honesty over polish. Anything mocked must be visibly labelled as mocked in the UI.
   Any policy that is monitor-only must render differently from one that is enforced.
   Never imply the tower blocked something it merely observed. (PRD §7, risk 3.)
2. The audit log is append-only. No code path edits or deletes an existing entry.
3. Keep the layer thin. It is a control point, not a workflow engine. (PRD §7, risk 2.)
4. TypeScript strict mode. No `any` in domain types.
5. Do not add a dependency without saying why in one line.

If a requirement here conflicts with something you find in the code, stop and ask
rather than guessing.
~~~

---

## P1 · Scaffold

~~~text
[paste P0 above this line]

GOAL
Scaffold the app shell. No features yet — routes exist and render placeholders.

BUILD
- Next.js (App Router) + TypeScript (strict) + Tailwind CSS, in the repo root.
  Single app: the React dashboard and the API routes live together.
- No database, no auth library, no state library. Nothing else.
- Folder layout:
    app/
      layout.tsx            app shell: sidebar nav + header
      page.tsx              dashboard (placeholder)
      agents/page.tsx       registry (placeholder)
      agents/[id]/page.tsx  agent detail (placeholder)
      audit/page.tsx        audit log (placeholder)
      approvals/page.tsx    approval queue (placeholder)
      policies/page.tsx     policies, read-only (placeholder)
      api/                  route handlers, added in later prompts
    lib/
      domain/               types + pure logic (added in P2)
      store/                in-memory store (added in P2)
    data/
      seed.json             seed data (added in P2)
    scripts/                demo script (added in P8)
- App shell: left sidebar linking Dashboard / Agents / Audit Log / Approvals /
  Policies, with the active route highlighted. Header shows the product name and a
  role switcher stub (Delivery Lead / Platform / Security) that is visibly labelled
  as a mock stand-in for real auth.
- A persistent, dismissible banner: "Demo build — mock data, mock policy evaluation.
  Nothing here enforces anything in a real system."
- Visual tone: dense, calm, information-first. This gets shown to bank risk teams,
  not consumers. Neutral greys, one accent colour, no gradients or marketing copy.
  Risk levels and decisions will need consistent colour treatment later — define those
  tokens now in one place (Tailwind config or a single constants module) rather than
  hardcoding colours per component.
- README.md: what this is, how to run it, and a one-line statement that it is a mock.

DONE WHEN
- `npm install && npm run dev` serves the app with no errors or warnings.
- All six routes render and are reachable from the sidebar.
- `npx tsc --noEmit` passes.
- The mock banner and the role switcher stub are visible.
- `git status` shows no stray build output (`.gitignore` covers `.next/`, `node_modules/`).

SWAP-IN
If the backend must be Python instead: FastAPI + Pydantic for `lib/domain` and
`lib/store` equivalents, SQLite only if a DB becomes unavoidable, and a separate
Vite + React dashboard. Everything from P2 onward maps one-to-one; only the transport
changes.
~~~

---

## P2 · Domain model + mock store

This is the prompt to get right. Everything after it is a view over these types.

~~~text
[paste P0 above this line]

GOAL
Define the domain types, the append-only hash-chained audit log, the in-memory store,
and seed data. No UI in this prompt.

BUILD — lib/domain/types.ts
- Agent: id, name, purpose, owner { name, team }, tools: string[],
  riskLevel: 'low' | 'medium' | 'high', status: 'active' | 'disabled',
  registeredAt: string (ISO), lastSeenAt: string | null.
- ActionRequest: agentId, actionType, target, params: Record<string, unknown>,
  requestedAt: string.
- Decision: 'allowed' | 'denied' | 'pending_approval' | 'blocked_unregistered'.
- AuditEntry: seq (monotonic from 1), id, timestamp, agentId,
  agentNameSnapshot (denormalised — the log must stay readable if an agent is renamed),
  actionType, target, decision, reason (human-readable, one sentence),
  policyId: string | null, actor: string (agent id, or the approver for approval events),
  wouldHaveBeen: Decision | null (set when a monitor_only policy matched — what an
  enforcing engine would have done), prevHash: string, hash: string.
- Policy: id, description, appliesTo: { agentId?: string; riskLevel?: Agent['riskLevel'] }
  (both absent means all agents), actionType: string (or '*'),
  effect: 'allow' | 'deny' | 'require_approval',
  enforcement: 'enforced' | 'monitor_only',
  limits?: { maxPerHour?: number }.
- ApprovalRequest: id, auditSeq, agentId, actionType, target, requestedAt,
  status: 'pending' | 'approved' | 'rejected', decidedBy: string | null,
  decidedAt: string | null, note: string | null.
- Role: id, name, permissions: string[] using the verbs
  'agent:register' | 'agent:disable' | 'approval:decide' | 'audit:read' | 'policy:read'.

BUILD — lib/domain/auditChain.ts
- `hashEntry(entry, prevHash)`: SHA-256 (node:crypto) over a CANONICAL serialisation of
  the entry's content fields — fixed key order, `hash` itself excluded, prevHash
  included. Document the canonical field order in a comment; the whole chain depends
  on it being stable.
- Genesis prevHash is 64 zeros.
- `appendEntry(log, content)`: pure — returns a NEW array with the sealed entry added.
  Never mutates or rewrites an existing entry.
- `verifyChain(log)`: returns { ok: boolean; brokenAtSeq: number | null } — recomputes
  every hash and checks each prevHash links to the previous entry's hash.
- Unit tests (built-in `node:test` or Vitest — your call, justify it in one line):
  append-then-verify passes; tampering with a middle entry's field fails and reports
  that seq; deleting a middle entry fails.

BUILD — lib/store/store.ts
- A single module-level in-memory store: agents, auditLog, policies, approvals, roles.
- Seeded from data/seed.json on first access. Survives hot reload within a dev session
  (guard the singleton on globalThis) — a log that resets on every save is useless
  for demoing.
- Reads return copies, not internal references.
- Writes go through named functions only: registerAgent, setAgentStatus,
  recordAudit, createApproval, decideApproval, touchAgent. No exported mutable state.
- Export a `resetStore()` for the demo script and tests.

BUILD — data/seed.json
- The three agents named in DIAGRAMS.md, fleshed out plausibly:
  "Scrum Team Agent" (medium risk; tools: jira.read, jira.write, confluence.read),
  "APA — Automated Process Agent" (high risk; tools: erp.read, payment.initiate,
  email.send), "Legacy Modernizer" (medium risk; tools: repo.read, repo.write, ci.trigger).
- Four policies that together exercise every branch of the flow in DIAGRAMS.md §2:
  a broad allow for read-only action types; a deny for 'payment.initiate' above a
  threshold; a require_approval for any 'repo.write' by a medium-or-higher risk agent;
  and one monitor_only policy, so the enforced-vs-observed distinction is visible from
  the first run.
- Three roles matching PRD §3: Delivery Lead, Platform, Security — with sensible
  permission sets (only Security and Platform get 'agent:disable').
- ~20 audit entries spanning the last 48 hours, mixed decisions, generated as a proper
  chain so `verifyChain()` passes on a fresh boot. If generating a valid chain in static
  JSON is awkward, seed the raw content and build the chain at load time — but a fresh
  boot MUST verify clean.

DONE WHEN
- `npx tsc --noEmit` passes; no `any` in lib/domain.
- Chain tests pass, including both tamper cases.
- A scratch call to `verifyChain(store.auditLog)` on a fresh boot returns ok: true.
- Nothing imports lib/store from a client component yet.
~~~

---

## P3 · Agent Registry

~~~text
[paste P0 above this line]

GOAL
The registry: see every agent, inspect one, register a new one. PRD §4 bullet 1.

BUILD — API (app/api/agents/...)
- GET /api/agents → list.
- POST /api/agents → register. Validate: name required and unique, purpose required,
  owner name + team required, at least one tool, riskLevel one of the three.
  Return 400 with per-field messages, not a bare string.
- GET /api/agents/[id] → agent + its most recent 20 audit entries + a count of its
  actions in the last 24h.
- Registering writes an audit entry (actionType 'agent.register', decision 'allowed').
  Registration is itself a governed event.

BUILD — UI
- /agents: table of all agents — name, owner + team, risk level, tool count, status,
  last seen (relative), 24h action count. Sortable by risk and last seen; filter by
  risk level and by status. Row click → detail.
- Risk level and status use the shared tokens from P1 — consistent everywhere.
- /agents/[id]: header with name, status, risk, owner; a "Permitted tools" list;
  purpose; and that agent's recent activity. Leave a slot in the header for the
  kill-switch (P6) — do not build the control yet.
- Register form: modal or /agents/new, your call. Tools as add/remove chips. Inline
  field errors from the API response. On success, land on the new agent's detail page.
- Empty and error states for every fetch. No bare spinners that can hang forever.

CONSTRAINTS
- The tools list is a declaration of what the agent MAY use. Label it that way — it is
  the RBAC surface P5 evaluates against, not a description of what the agent does.
- Server components for reads; a small client component for the form only.

DONE WHEN
- All three agents from the seed render with correct risk styling.
- Registering an agent with a duplicate name shows a field-level error and creates
  nothing.
- A successful registration appears in the registry AND as a new audit entry, and
  `verifyChain()` still returns ok.
- Sorting and both filters work; `npx tsc --noEmit` passes.
~~~

---

## P4 · Audit Log

~~~text
[paste P0 above this line]

GOAL
The audit log view. This is the feature the buyer actually cares about: PRD §6 asks
to be "audit-ready — can show a full trail on demand".

BUILD — API
- GET /api/audit with query params: agentId, decision, actionType, from, to,
  q (free text over agentNameSnapshot / actionType / target / reason), limit, cursor.
  Cursor-paginate on seq descending.
- GET /api/audit/verify → the result of verifyChain() plus entry count and the time
  the check ran.

BUILD — UI (/audit)
- Dense table, newest first: seq, timestamp (absolute, with a relative tooltip),
  agent, action type, target, decision, reason.
- Decision rendered as a consistent badge. An entry with `wouldHaveBeen` set shows
  BOTH: what happened, and what an enforcing policy would have done — visibly distinct
  from an enforced decision.
- Filters for agent, decision, action type, and date range; free-text search; all
  filter state in the URL so a filtered view can be shared or screenshotted.
- Expandable row revealing the entry's hash, prevHash, and policyId.
- An integrity panel at the top: chain status, entry count, last verified, and a
  "Verify chain" button that re-runs the check. Green when intact; when broken, state
  the exact seq where the chain fails.
- Explain the guarantee in one plain sentence next to the panel — each entry is sealed
  with a hash of the entry before it, so any edit or deletion breaks the chain and is
  detectable. Do not overclaim: this makes tampering *evident*, not impossible.
- "Export filtered view (CSV)" — an auditor asking for the trail is the core demo moment.

DONE WHEN
- Seeded entries render; every filter and the search work and are URL-encoded.
- The integrity panel reports intact on a fresh boot.
- Temporarily hand-editing one seeded entry's reason makes the panel report broken at
  that exact seq. Revert after checking.
- CSV export respects the active filters.
- Pagination works with more than one page of entries.
~~~

---

## P5 · Governance decision path (mock)

~~~text
[paste P0 above this line]

GOAL
The one function that governs an action, implementing DIAGRAMS.md §2 branch for branch.
Deliberately simple and readable — a mock, not an engine.

BUILD — lib/domain/evaluate.ts
`evaluateAction(request, ctx)` where ctx supplies agents, policies and a clock.
Pure: no store writes, no I/O. Evaluate in this exact order and stop at the first
match:

  1. Agent not in the registry        → 'blocked_unregistered'  (PRD §7 risk 1)
  2. Agent status is 'disabled'       → 'denied', reason names the kill-switch
  3. actionType not in agent.tools    → 'denied', reason names RBAC
  4. Matching policy, effect 'deny'   → 'denied', reason cites the policy
  5. Matching policy, 'require_approval' → 'pending_approval'
  6. Rate limit from policy.limits exceeded → 'denied'
  7. Otherwise                        → 'allowed'

Policy matching: most specific wins — agentId beats riskLevel beats catch-all, and an
exact actionType beats '*'. Document the precedence in a comment.

Monitor-only handling: if the matched policy is `monitor_only`, the returned decision
is 'allowed' and `wouldHaveBeen` carries what an enforcing policy would have decided.
This is the honesty requirement in code — do not collapse the two.

Every return includes a one-sentence human-readable `reason` and the matched
`policyId`. Return a discriminated union, not a loose object.

Unit-test all seven branches plus both precedence rules and the monitor_only case.

BUILD — API (POST /api/actions)
The endpoint an agent calls before acting. Body: agentId, actionType, target, params.
Steps: evaluate → append an audit entry for the outcome (always, including
blocked_unregistered) → create an ApprovalRequest when pending → touch lastSeenAt →
respond { decision, reason, auditSeq, approvalId? }.
Respond 200 for allowed, 202 for pending_approval, 403 for denied and blocked. Keep it
fast; this sits in an agent's hot path (PRD §7 risk 2).

BUILD — UI
On /policies, list policies read-only: what they apply to, effect, and an unmissable
enforced / monitor-only marker. Add a short "How a decision is made" panel restating
the seven steps above, marked as a mock evaluation.

DONE WHEN
- All seven branches have passing tests, including precedence and monitor_only.
- POST with an unknown agentId returns 403 AND writes a 'blocked_unregistered' entry.
- POST 'repo.write' as Legacy Modernizer returns 202 and creates a pending approval.
- POST a tool the agent does not declare returns 403 citing RBAC.
- Every POST leaves the chain verifying clean.
~~~

---

## P6 · Monitoring + kill-switch

~~~text
[paste P0 above this line]

GOAL
See live activity and disable any agent instantly. PRD §4 bullet 5, and the
time-to-disable success metric in §6.

BUILD — API
- POST /api/agents/[id]/status  body { status: 'active' | 'disabled', reason }.
  Requires the 'agent:disable' permission from the current mock role — if the role
  lacks it, return 403 and hide the control in the UI.
  Writes an audit entry ('agent.disable' / 'agent.enable') with the actor and reason.
- GET /api/monitor → counts by decision for the last 24h, per-agent action counts,
  active alerts, and the N most recent entries.
- Alerts, derived not stored: any blocked_unregistered in the window (high severity —
  something is bypassing the tower), any agent with 3+ denials in an hour, any
  approval pending longer than 30 minutes.

BUILD — UI
- Dashboard (/): top row of tiles — agents governed, actions in 24h, % allowed,
  pending approvals, chain status. Below: an alerts list (severity-ordered, each
  linking to the filtered audit view) and a live activity feed of the last ~25
  decisions. Poll every 5s; make the polling visible with a "last updated" timestamp
  rather than faking a websocket.
- Kill-switch: a prominent control on the agent detail page and in the activity feed
  row. Two-step confirm — type the agent name, give a reason — because this is the
  destructive action in the product. Disabled state is unmissable across every view
  where the agent appears.
- After disabling, show what changed: the agent's status, the audit entry that was
  written, and a line stating that further actions from it will be denied.
- Re-enable is available but equally deliberate.

CONSTRAINTS
- Tiles must not imply enforcement the tower does not have. If most matched policies
  are monitor-only, say so on the dashboard.
- The 5s poll must not reset the operator's filters or scroll position.

DONE WHEN
- Disabling an agent: subsequent POST /api/actions for it returns 403 at step 2 of
  evaluate, with a reason naming the kill-switch.
- Disable and re-enable both appear in the audit log with actor and reason, and the
  chain still verifies.
- Switching the mock role to one without 'agent:disable' hides the control, and a
  direct API call returns 403.
- An unregistered-agent POST raises a high-severity alert within one poll cycle.
- The feed updates without a full page reload.
~~~

---

## P7 · Approval queue (mock)

~~~text
[paste P0 above this line]

GOAL
The human approver in DIAGRAMS.md: a queue of actions waiting on sign-off. PRD §4
bullet 4.

SCOPE NOTE — read before building
PRD §4 lists approval gates as MVP; §8 defers real gates to v2. v1 builds the shape:
gates are policy data, evaluated by the P5 mock, and decided in this UI. There is no
real callback to a live agent — an approved request is marked approved and logged,
and the UI must say plainly that in v1 nothing is handed back to a running agent.

BUILD — API
- GET /api/approvals?status= → requests, oldest pending first, each with its agent and
  the audit entry that created it.
- POST /api/approvals/[id]/decide  body { decision: 'approved' | 'rejected', note }.
  Requires 'approval:decide'. Rejecting requires a note. Writes a NEW audit entry
  ('approval.decide') referencing the original auditSeq — it never edits the original.
  Deciding an already-decided request returns 409.

BUILD — UI (/approvals)
- Pending queue: agent, action type, target, waiting time (highlighted past 30 min),
  the policy that triggered the gate, and the requesting audit entry. Approve /
  Reject inline; rejection opens a note field.
- A decided tab showing who decided what, when, and why.
- Sidebar and dashboard show a pending count badge.
- One line of copy stating that v1 records the decision and does not resume the agent.

DONE WHEN
- The P5-triggered 'repo.write' request appears in the queue.
- Approving writes a new audit entry linked to the original, leaves the original
  untouched, and the chain verifies.
- Rejecting without a note is blocked client- and server-side.
- Deciding twice returns 409 and the UI handles it without breaking.
- A role without 'approval:decide' sees the queue read-only.
~~~

---

## P8 · Demo scenario

~~~text
[paste P0 above this line]

GOAL
A repeatable scripted run that exercises the whole product and produces the numbers in
PRD §6. This is what gets shown to a risk audience.

BUILD — scripts/demo.ts, runnable as `npm run demo`
Reset the store, then drive the real HTTP API (not the store directly — the point is
to prove the endpoints work) through:
 1. A normal allowed action by the Scrum Team Agent.
 2. An RBAC denial — an agent requests a tool it never declared.
 3. A policy denial — APA attempts 'payment.initiate' above the threshold.
 4. A gate — Legacy Modernizer requests 'repo.write' → pending → approved via the API.
 5. A bypass attempt — an unregistered agent id posts an action → blocked + alert.
 6. Kill-switch — disable APA, then attempt one more APA action → denied. Measure and
    print the elapsed time from disable request to the first denial.
 7. Verify the chain and print the result.
Pause briefly between steps so the dashboard can be watched live, and log each step
as a numbered line with its decision and reason.

Print a closing summary mapped to PRD §6: agents governed, actions attempted, % logged
(must be 100), decisions by type, time to disable, chain integrity.

BUILD — docs/DEMO.md
A 5-minute walkthrough: what to open, what to run, what to point at on screen for each
step, and the three sentences to say about what is enforced versus only monitored.

DONE WHEN
- `npm run demo` completes with no unhandled errors and prints all seven steps.
- % of actions logged is 100 and the chain verifies at the end.
- Time to disable is printed and is under a second.
- Following docs/DEMO.md start to finish works without needing anything not written down.
~~~

---

## P9 · Review

~~~text
[paste P0 above this line]

GOAL
Review the v1 build against the PRD before it is shown to anyone. Report findings —
do not fix anything until I have seen the list.

CHECK — scope
- Every PRD §4 bullet is present: registry, tamper-evident audit log, RBAC, approval
  gates, monitoring + kill-switch.
- Nothing from the P0 out-of-scope list crept in. List any dependency added and why.

CHECK — success metrics (PRD §6)
- Agents governed, % of actions logged, time to disable, and audit-readiness are each
  answerable from the UI without reading code. Name where each one is shown.

CHECK — risks (PRD §7)
1. Bypass: what happens when an agent skips the tower? Confirm unregistered calls are
   blocked, logged, and alerted. State plainly what the tower cannot detect — an agent
   that never calls it at all — and whether the UI admits that.
2. Bottleneck: measure the p50 latency of POST /api/actions. Flag any blocking or
   unbounded work in that path.
3. False safety: audit every screen for language or styling that implies enforcement
   where there is none. Every monitor_only policy and every mocked surface must be
   visibly marked. This is the most important check — be adversarial. Read the copy as
   a sceptical bank auditor would.

CHECK — audit integrity
- Find any code path that could mutate or delete an existing audit entry.
- Confirm every decision branch in evaluate.ts writes exactly one entry.
- Confirm approval decisions append rather than amend.

CHECK — code health
- `npx tsc --noEmit` clean; no `any` in lib/domain; all tests pass.
- No duplicated risk/decision colour logic — it should come from the P1 tokens.
- Dead code, unused routes, TODOs left behind.

OUTPUT
A findings list ordered by severity, each with file:line, why it matters, and a
one-line fix. Then the three things you would do first in v2, given PRD §8.
~~~

---

## Appendix · Prompt conventions

Every build prompt above follows the same anatomy. Keep it when adding prompts for v2
and v3:

- **GOAL** — one sentence, plus the PRD reference it satisfies.
- **BUILD** — grouped by artifact (API / UI / lib). Name exact paths and exact type
  fields. Vagueness here is where coding agents improvise.
- **CONSTRAINTS** — only what is non-obvious or easy to get wrong. Anything universal
  belongs in P0 instead.
- **DONE WHEN** — checkable outcomes, not intentions. Prefer "returns 403 and writes an
  entry" over "handles errors properly". At least one item should be a negative test.
- **SWAP-IN** — when a prompt hardcodes a technology choice, note the alternative so the
  file survives a stack change.

Two rules that earned their place:

1. **Restate the scope fence every time.** Long sessions drift; P0 is cheap insurance.
2. **Make every prompt end in something demoable.** A prompt whose output cannot be
   seen or run is a prompt whose failure you will discover three prompts later.
