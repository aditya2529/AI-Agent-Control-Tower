# Team Brief — hand this to your AI Scrum Team

One prompt. Paste the whole block below to your team's orchestrator/PO agent. It assumes the team can read files in this repo.

~~~text
MISSION
Build v1 of the AI Agent Control Tower (internally: AgentOps).
One line: one place to see, control, and audit every AI agent you run.

Read PRD.md and DIAGRAMS.md in this repo first. DIAGRAMS.md section 2 is the exact
decision flow you must implement. PROMPTS.md contains a task-by-task breakdown —
use it as the backlog source, not as gospel.

WHY IT EXISTS
As an org runs more AI agents there is no single place to track, control and audit
them. Regulated buyers (bank risk / IT leadership) will not allow agents to scale
without this. Users: delivery leads, platform team, security/compliance.

DELIVERABLE
A running Next.js (App Router) + TypeScript (strict) + Tailwind app. Single app:
React dashboard plus API routes. State is an in-memory store seeded from JSON.
No database, no ORM, no auth library.

SCOPE — v1 ONLY
1. Agent Registry — name, purpose, owner, tools it may use, risk level.
2. Audit Log — append-only, SHA-256 hash-chained (each entry seals the previous
   entry's hash), with a verifyChain() integrity check exposed in the UI.
3. RBAC + Policies + Approval Gates — modelled as DATA, evaluated by ONE simple
   mock function. Not a real policy engine.
4. Monitoring + Kill-switch — live activity, alerts, disable any agent instantly.
5. Human approval queue over mock requests.

OUT OF SCOPE — do not build, do not add dependencies for:
real policy engine or rules DSL; integrations with real agent frameworks or cloud
providers; authentication/SSO (hardcode a role switcher); any database; model-risk
sign-off or EU AI Act reporting.

THE CORE FUNCTION
evaluateAction(request, ctx) — pure, no I/O. Evaluate in this order, stop at first match:
  1. agent not registered      -> blocked_unregistered
  2. agent status disabled     -> denied (kill-switch)
  3. actionType not in agent.tools -> denied (RBAC)
  4. matching policy effect deny   -> denied
  5. matching policy require_approval -> pending_approval
  6. rate limit exceeded       -> denied
  7. otherwise                 -> allowed
Policy precedence: agentId beats riskLevel beats catch-all; exact actionType beats '*'.
Every result carries a one-sentence human-readable reason and the matched policyId.
Every result writes exactly one audit entry — including blocked_unregistered.

NON-NEGOTIABLE CONSTRAINTS
1. Honesty over polish. Every policy carries enforcement: 'enforced' | 'monitor_only'.
   A monitor_only match returns 'allowed' plus wouldHaveBeen = the decision an
   enforcing engine would have made. The UI must render both, visibly differently.
   Never imply the tower blocked something it only observed.
2. The audit log is append-only. No code path edits or deletes an entry. Approval
   decisions append a NEW entry referencing the original seq.
3. Keep the layer thin. POST /api/actions sits in an agent's hot path — no blocking
   or unbounded work in it.
4. TypeScript strict. No `any` in domain types.
5. No dependency added without a one-line justification.
6. Visual tone: dense, calm, information-first. This is shown to bank risk teams.
   Neutral greys, one accent colour, no gradients, no marketing copy.

SUGGESTED SPRINT SPLIT
Sprint 1 — scaffold + domain model + hash-chained audit log + seed data + registry UI.
Sprint 2 — audit log UI with integrity panel + evaluateAction + POST /api/actions.
Sprint 3 — monitoring dashboard + kill-switch + approval queue + demo script.
Seed the registry with the three agents named in DIAGRAMS.md: Scrum Team Agent,
APA (Automated Process Agent), Legacy Modernizer. Seed four policies that between
them exercise every branch above, including at least one monitor_only.

DEFINITION OF DONE (per story)
- `npx tsc --noEmit` clean; tests pass; no `any` in lib/domain.
- At least one NEGATIVE test per story (duplicate name creates nothing; tampering
  with a seeded entry breaks the chain at that exact seq; deciding an approval twice
  returns 409; a role without agent:disable gets 403).
- The chain still verifies after the story's writes.
- Anything mocked is labelled as mocked in the UI.

ACCEPTANCE DEMO — the build is done when this run passes end to end
 1. An allowed action by Scrum Team Agent.
 2. An RBAC denial (agent requests a tool it never declared).
 3. A policy denial (APA attempts payment.initiate above threshold).
 4. A gate: Legacy Modernizer requests repo.write -> pending -> approved.
 5. A bypass attempt: unregistered agent id posts an action -> blocked + alert.
 6. Kill-switch: disable APA, next APA action denied. Print time-to-disable.
 7. verifyChain() returns ok.
Print a summary: agents governed, actions attempted, % logged (must be 100),
decisions by type, time to disable, chain integrity. These are the PRD §6 metrics.

WORKING AGREEMENT
- Ask before guessing if this brief conflicts with what you find in the repo.
- Report blockers with the failing acceptance item, not a summary.
- Small commits, one per story.
~~~
