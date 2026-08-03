import { strict as assert } from "node:assert";
import { test } from "node:test";
import { appendEntry, verifyChain } from "../lib/domain/auditChain.ts";
import type { AuditEntry, AuditEntryContent } from "../lib/domain/types.ts";

function content(n: number): AuditEntryContent {
  return {
    id: `evt_${n}`,
    timestamp: new Date(1_700_000_000_000 + n * 1000).toISOString(),
    agentId: "agt_a",
    agentNameSnapshot: "Agent A",
    actionType: "jira.read",
    target: `PROJ-${n}`,
    decision: "allowed",
    reason: "test",
    policyId: null,
    actor: "agt_a",
    wouldHaveBeen: null,
  };
}

function chainOf(n: number): AuditEntry[] {
  let log: AuditEntry[] = [];
  for (let i = 1; i <= n; i++) log = appendEntry(log, content(i));
  return log;
}

test("append then verify passes", () => {
  const log = chainOf(5);
  assert.equal(log.length, 5);
  assert.deepEqual(log.map((e) => e.seq), [1, 2, 3, 4, 5]);
  assert.deepEqual(verifyChain(log), { ok: true, brokenAtSeq: null, entries: 5 });
});

test("appendEntry does not mutate the input log", () => {
  const log = chainOf(3);
  const next = appendEntry(log, content(4));
  assert.equal(log.length, 3);
  assert.equal(next.length, 4);
});

test("tampering with a middle entry is detected at that seq", () => {
  const log = chainOf(5);
  log[2] = { ...log[2], reason: "quietly edited" };
  assert.deepEqual(verifyChain(log), { ok: false, brokenAtSeq: 3, entries: 5 });
});

test("deleting a middle entry is detected", () => {
  const log = chainOf(5);
  log.splice(2, 1);
  const result = verifyChain(log);
  assert.equal(result.ok, false);
  assert.equal(result.brokenAtSeq, 4);
});

test("an empty log verifies", () => {
  assert.deepEqual(verifyChain([]), { ok: true, brokenAtSeq: null, entries: 0 });
});
