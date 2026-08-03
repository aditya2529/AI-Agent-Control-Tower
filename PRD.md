# PRD — AI Agent Control Tower (AgentOps)

**Status:** Draft (small PRD) · **One-liner:** *One place to see, control, and audit every AI agent you run.*

## 1. Problem
As we build more AI agents, there's no single place to track, control, and audit them. Banks won't deploy agents at scale without this.

## 2. Goal
A central "control tower" that registers, monitors, governs, and audits all AI agents — so they're safe to deploy.

## 3. Users
- **Users:** delivery leads, platform team, security/compliance.
- **Buyer:** bank risk / IT leadership (they demand governance before go-live).

## 4. Scope (MVP)
- **Agent Registry** — every agent listed: name, purpose, owner, tools it can use, risk level.
- **Audit Log** — every agent action recorded (tamper-evident, who/what/when).
- **Access Control (RBAC)** — what each agent is allowed to do.
- **Approval Gates** — configure which actions need a human sign-off.
- **Monitoring + Kill-switch** — see live activity; disable any agent instantly.

**Out of scope (v1):** deep integrations, real policy engine (mock first).

## 5. How it works
Each agent registers with the tower and reports its actions. Policies (limits, approvals) are enforced centrally. A dashboard shows all agents, their activity, and alerts.

## 6. Success Metrics
- No. of agents governed · % of actions logged · time to disable a bad agent · "audit-ready" (can show a full trail on demand).

## 7. Risks
- Agents bypassing the tower → make registration + logging mandatory.
- Too heavy/slow → keep it a light layer, not a bottleneck.
- False sense of safety → be clear what's enforced vs. only monitored.

## 8. Roadmap
- **v1:** registry + audit log + dashboard (mock data).
- **v2:** real RBAC + policy enforcement + approval gates.
- **v3:** model-risk sign-off + compliance reporting (EU AI Act ready).
