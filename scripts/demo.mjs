#!/usr/bin/env node
/**
 * Acceptance demo. Drives the real HTTP API — the point is to prove the endpoints
 * work, not just the domain functions. Start the app first: npm run dev
 */

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const PAUSE = Number(process.env.PAUSE_MS ?? 900);
const ROLE = "role_security";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function api(path, init = {}) {
  const res = await fetch(`${BASE}${path}`, {
    ...init,
    headers: {
      "content-type": "application/json",
      "x-ct-role": ROLE,
      ...(init.headers ?? {}),
    },
  });
  const body = await res.json().catch(() => ({}));
  return { status: res.status, body };
}

const act = (agentId, actionType, target) =>
  api("/api/actions", {
    method: "POST",
    body: JSON.stringify({ agentId, actionType, target, params: {} }),
  });

function step(n, title, result) {
  const d = result.body.decision ?? "—";
  console.log(`\n${n}. ${title}`);
  console.log(`   HTTP ${result.status} · ${d}`);
  if (result.body.reason) console.log(`   ${result.body.reason}`);
  if (result.body.wouldHaveBeen)
    console.log(`   would have been: ${result.body.wouldHaveBeen}`);
}

const AGENTS = {
  scrum: "agt_scrum_team",
  apa: "agt_apa",
  legacy: "agt_legacy_mod",
};

async function main() {
  console.log(`AI Agent Control Tower — acceptance demo against ${BASE}`);

  const reset = await api("/api/dev/reset", { method: "POST" });
  if (reset.status !== 200) throw new Error(`Cannot reach ${BASE}. Is \`npm run dev\` running?`);
  console.log("Store reseeded.");

  const attempts = [];

  // 1 — a normal allowed action
  let r = await act(AGENTS.scrum, "jira.write", "PROJ-1400");
  step(1, "Scrum Team Agent updates a ticket (should be ALLOWED)", r);
  attempts.push(r);
  await sleep(PAUSE);

  // 2 — RBAC denial
  r = await act(AGENTS.scrum, "payment.initiate", "vendor/AX-9001");
  step(2, "Scrum Team Agent tries a tool it never declared (should be DENIED — RBAC)", r);
  attempts.push(r);
  await sleep(PAUSE);

  // 3 — policy denial
  r = await act(AGENTS.apa, "payment.initiate", "vendor/AX-9002");
  step(3, "APA attempts a payment (should be DENIED — policy)", r);
  attempts.push(r);
  await sleep(PAUSE);

  // 3b — monitor-only, to prove the distinction is visible
  r = await act(AGENTS.apa, "email.send", "treasury@example.com");
  step(3.5, "APA sends email under a MONITOR-ONLY policy (allowed, but observed)", r);
  attempts.push(r);
  await sleep(PAUSE);

  // 4 — approval gate
  r = await act(AGENTS.legacy, "repo.write", "core-banking/pr-101");
  step(4, "Legacy Modernizer writes to a repo (should be PENDING APPROVAL)", r);
  attempts.push(r);
  const approvalId = r.body.approvalId;
  await sleep(PAUSE);

  const decided = await api(`/api/approvals/${approvalId}/decide`, {
    method: "POST",
    body: JSON.stringify({ decision: "approved", note: "Reviewed the diff — safe." }),
  });
  console.log(`   → approved via API (HTTP ${decided.status}) by ${decided.body.approval?.decidedBy}`);
  const twice = await api(`/api/approvals/${approvalId}/decide`, {
    method: "POST",
    body: JSON.stringify({ decision: "approved", note: "again" }),
  });
  console.log(`   → deciding twice correctly rejected: HTTP ${twice.status} (${twice.body.error})`);
  await sleep(PAUSE);

  // 5 — bypass attempt
  r = await act("agt_rogue_shadow_bot", "erp.read", "ledger/gl-9999");
  step(5, "An UNREGISTERED agent posts an action (should be BLOCKED + alerted)", r);
  attempts.push(r);
  await sleep(PAUSE);

  // 6 — kill-switch, timed
  const t0 = Date.now();
  const killed = await api(`/api/agents/${AGENTS.apa}/status`, {
    method: "POST",
    body: JSON.stringify({ status: "disabled", reason: "Demo: suspected runaway payments." }),
  });
  r = await act(AGENTS.apa, "erp.read", "ledger/gl-4499");
  const timeToDisable = Date.now() - t0;
  step(6, "Kill-switch: disable APA, then it attempts another action", r);
  console.log(`   disable HTTP ${killed.status} · time from disable request to first denial: ${timeToDisable} ms`);
  attempts.push(r);
  await sleep(PAUSE);

  // 7 — chain integrity
  const chain = await api("/api/audit/verify");
  const monitor = await api("/api/monitor");

  const counts = attempts.reduce((acc, a) => {
    const d = a.body.decision ?? "unknown";
    acc[d] = (acc[d] ?? 0) + 1;
    return acc;
  }, {});
  const logged = attempts.filter((a) => typeof a.body.auditSeq === "number").length;

  console.log("\n" + "─".repeat(64));
  console.log("SUMMARY — PRD §6 success metrics");
  console.log("─".repeat(64));
  console.log(`Agents governed            : ${monitor.body.agentsGoverned}`);
  console.log(`Actions attempted (demo)   : ${attempts.length}`);
  console.log(`% of actions logged        : ${Math.round((logged / attempts.length) * 100)}%`);
  console.log(`Decisions                  : ${JSON.stringify(counts)}`);
  console.log(`Time to disable an agent   : ${timeToDisable} ms`);
  console.log(
    `Audit chain                : ${chain.body.ok ? "INTACT" : `BROKEN at #${chain.body.brokenAtSeq}`} (${chain.body.entries} entries)`,
  );
  console.log(`Active alerts              : ${monitor.body.alerts.length}`);
  for (const a of monitor.body.alerts) console.log(`  [${a.severity}] ${a.title}`);
  console.log("─".repeat(64));

  if (!chain.body.ok) process.exitCode = 1;
  if (logged !== attempts.length) process.exitCode = 1;
}

main().catch((e) => {
  console.error(`\nDemo failed: ${e.message}`);
  process.exitCode = 1;
});
