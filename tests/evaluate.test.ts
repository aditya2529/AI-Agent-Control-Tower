import { strict as assert } from "node:assert";
import { test } from "node:test";
import { evaluateAction } from "../lib/domain/evaluate.ts";
import type { ActionRequest, Agent, AuditEntry, Policy } from "../lib/domain/types.ts";

const NOW = new Date("2026-08-03T12:00:00.000Z");

const agent = (over: Partial<Agent> = {}): Agent => ({
  id: "agt_a",
  name: "Agent A",
  purpose: "test",
  owner: { name: "o", team: "t" },
  tools: ["jira.read", "repo.write", "email.send"],
  riskLevel: "medium",
  status: "active",
  registeredAt: NOW.toISOString(),
  lastSeenAt: null,
  ...over,
});

const req = (over: Partial<ActionRequest> = {}): ActionRequest => ({
  agentId: "agt_a",
  actionType: "jira.read",
  target: "PROJ-1",
  params: {},
  requestedAt: NOW.toISOString(),
  ...over,
});

const ctx = (agents: Agent[], policies: Policy[], recent: AuditEntry[] = []) => ({
  agents,
  policies,
  recent,
  now: NOW,
});

test("1 · unregistered agent is blocked", () => {
  const r = evaluateAction(req({ agentId: "ghost" }), ctx([agent()], []));
  assert.equal(r.decision, "blocked_unregistered");
});

test("2 · disabled agent is denied by the kill-switch", () => {
  const r = evaluateAction(req(), ctx([agent({ status: "disabled" })], []));
  assert.equal(r.decision, "denied");
  assert.match(r.reason, /kill-switch/);
});

test("3 · undeclared tool is denied by RBAC", () => {
  const r = evaluateAction(req({ actionType: "payment.initiate" }), ctx([agent()], []));
  assert.equal(r.decision, "denied");
  assert.match(r.reason, /RBAC/);
});

test("4 · matching deny policy denies", () => {
  const p: Policy = {
    id: "pol_deny",
    description: "",
    appliesTo: {},
    actionType: "jira.read",
    effect: "deny",
    enforcement: "enforced",
  };
  const r = evaluateAction(req(), ctx([agent()], [p]));
  assert.equal(r.decision, "denied");
  assert.equal(r.policyId, "pol_deny");
});

test("5 · require_approval policy gates the action", () => {
  const p: Policy = {
    id: "pol_gate",
    description: "",
    appliesTo: { riskLevel: "medium" },
    actionType: "repo.write",
    effect: "require_approval",
    enforcement: "enforced",
  };
  const r = evaluateAction(req({ actionType: "repo.write" }), ctx([agent()], [p]));
  assert.equal(r.decision, "pending_approval");
});

test("6 · hourly rate limit denies once exceeded", () => {
  const p: Policy = {
    id: "pol_rate",
    description: "",
    appliesTo: {},
    actionType: "jira.read",
    effect: "allow",
    enforcement: "enforced",
    limits: { maxPerHour: 2 },
  };
  const recent = [1, 2].map(
    (n) =>
      ({
        seq: n,
        id: `e${n}`,
        timestamp: new Date(NOW.getTime() - n * 60_000).toISOString(),
        agentId: "agt_a",
        agentNameSnapshot: "Agent A",
        actionType: "jira.read",
        target: "x",
        decision: "allowed",
        reason: "",
        policyId: "pol_rate",
        actor: "agt_a",
        wouldHaveBeen: null,
        prevHash: "",
        hash: "",
      }) as AuditEntry,
  );
  assert.equal(evaluateAction(req(), ctx([agent()], [p], recent)).decision, "denied");
  assert.equal(evaluateAction(req(), ctx([agent()], [p], [])).decision, "allowed");
});

test("7 · otherwise allowed", () => {
  assert.equal(evaluateAction(req(), ctx([agent()], [])).decision, "allowed");
});

test("precedence · agentId beats riskLevel", () => {
  const byRisk: Policy = {
    id: "pol_risk",
    description: "",
    appliesTo: { riskLevel: "medium" },
    actionType: "jira.read",
    effect: "deny",
    enforcement: "enforced",
  };
  const byAgent: Policy = {
    id: "pol_agent",
    description: "",
    appliesTo: { agentId: "agt_a" },
    actionType: "jira.read",
    effect: "allow",
    enforcement: "enforced",
  };
  const r = evaluateAction(req(), ctx([agent()], [byRisk, byAgent]));
  assert.equal(r.decision, "allowed");
  assert.equal(r.policyId, "pol_agent");
});

test("precedence · exact action type beats wildcard", () => {
  const wild: Policy = {
    id: "pol_wild",
    description: "",
    appliesTo: {},
    actionType: "*",
    effect: "allow",
    enforcement: "enforced",
  };
  const exact: Policy = {
    id: "pol_exact",
    description: "",
    appliesTo: {},
    actionType: "jira.read",
    effect: "deny",
    enforcement: "enforced",
  };
  const r = evaluateAction(req(), ctx([agent()], [wild, exact]));
  assert.equal(r.decision, "denied");
  assert.equal(r.policyId, "pol_exact");
});

test("monitor_only · allows but records what would have happened", () => {
  const p: Policy = {
    id: "pol_watch",
    description: "",
    appliesTo: {},
    actionType: "email.send",
    effect: "deny",
    enforcement: "monitor_only",
  };
  const r = evaluateAction(req({ actionType: "email.send" }), ctx([agent()], [p]));
  assert.equal(r.decision, "allowed");
  assert.equal(r.wouldHaveBeen, "denied");
  assert.match(r.reason, /monitor-only/);
});
