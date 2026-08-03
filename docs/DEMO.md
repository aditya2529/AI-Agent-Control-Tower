# 5-minute demo walkthrough

Audience: delivery leads, platform, security/compliance — and the risk/IT leadership
who have to sign off before agents scale.

## Setup

Terminal 1:

```bash
npm run dev
```

Terminal 2 (after the app is up):

```bash
npm run demo
```

Browser: http://localhost:3000, left on the **Dashboard** so the feed updates live
(it polls every 5s).

## What to say, step by step

**Open on the Dashboard.** "Every agent we run is registered here, and every action it
takes is logged. Top-right tile: the audit chain is intact across N entries."

**1 · Allowed action.** Scrum Team Agent updates a ticket. Point at the feed — it
appears within one poll cycle. "Nothing is hidden; the allowed path is logged too."

**2 · RBAC denial.** The same agent asks for `payment.initiate`, a tool it never
declared. Denied. Open the agent's page → *Permitted tools*. "That list is a
declaration of what it MAY use. Anything outside it is denied."

**3 · Policy denial.** APA attempts a payment. Denied by `pol_payment_deny`. Open
**Policies** and show the rule.

**3.5 · The honest bit.** APA sends an email under a monitor-only policy. It is
**allowed**, and the entry shows *observed only — would have been denied*. Say this
plainly: "This one we watch, we don't block. The tower tells you which is which,
because the dangerous failure mode is thinking you're protected when you aren't."

**4 · Approval gate.** Legacy Modernizer requests a repo write → held for sign-off.
Open **Approvals**, approve it. Show that approval appends a *new* audit entry
referencing the original — the original is never edited.

**5 · Bypass attempt.** An unregistered agent posts an action. Blocked, logged, and a
high-severity alert appears on the dashboard. "Registration is mandatory. What we
cannot see is an agent that never calls the tower at all — that's why registration is
enforced at the platform layer, not left optional."

**6 · Kill-switch.** Disable APA (agent page → Disable, type the name, give a reason).
Its next action is denied. The demo prints time-to-disable in milliseconds.

**7 · Audit-ready.** Go to **Audit Log**. Filter to `decision = denied`, search
`payment`, export CSV. "That's the trail an auditor asks for, on demand." Hit
**Verify chain** — intact. To prove the guarantee, edit one entry by hand and re-verify:
it names the exact entry where the chain breaks.

## The three sentences to close on

1. Every agent is registered and every action is logged — the trail is exportable and
   tamper-evident.
2. What is enforced versus only monitored is visible on every screen; we never imply
   we blocked something we merely watched.
3. Any agent can be disabled in under a second, and the disable itself is audited.

## Known limits (say these before you're asked)

- Policy evaluation is a mock — one readable function, not a distributed engine (v2).
- Approving an action records the decision; it does not resume a live agent (v2).
- No auth: the role switcher is a labelled stand-in.
- State is in-memory and reseeds on restart.
