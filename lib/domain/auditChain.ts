import { createHash } from "node:crypto";
import type { AuditEntry, AuditEntryContent } from "./types";

export const GENESIS_PREV_HASH = "0".repeat(64);

/**
 * Canonical field order. The whole chain depends on this being stable — changing
 * the order or the set of fields invalidates every previously sealed entry.
 */
const CANONICAL_FIELDS = [
  "seq",
  "id",
  "timestamp",
  "agentId",
  "agentNameSnapshot",
  "actionType",
  "target",
  "decision",
  "reason",
  "policyId",
  "actor",
  "wouldHaveBeen",
] as const;

function canonicalise(entry: Omit<AuditEntry, "prevHash" | "hash">): string {
  const record = entry as unknown as Record<string, unknown>;
  return JSON.stringify(CANONICAL_FIELDS.map((f) => record[f] ?? null));
}

export function hashEntry(
  entry: Omit<AuditEntry, "prevHash" | "hash">,
  prevHash: string,
): string {
  return createHash("sha256")
    .update(canonicalise(entry))
    .update(prevHash)
    .digest("hex");
}

/** Pure: returns a NEW array with the sealed entry appended. Never mutates. */
export function appendEntry(
  log: readonly AuditEntry[],
  content: AuditEntryContent,
): AuditEntry[] {
  const prev = log[log.length - 1];
  const prevHash = prev ? prev.hash : GENESIS_PREV_HASH;
  const seq = prev ? prev.seq + 1 : 1;
  const unsealed = { ...content, seq };
  const entry: AuditEntry = {
    ...unsealed,
    prevHash,
    hash: hashEntry(unsealed, prevHash),
  };
  return [...log, entry];
}

export interface ChainResult {
  ok: boolean;
  brokenAtSeq: number | null;
  entries: number;
}

export function verifyChain(log: readonly AuditEntry[]): ChainResult {
  let prevHash = GENESIS_PREV_HASH;
  let expectedSeq = 1;

  for (const entry of log) {
    if (entry.seq !== expectedSeq || entry.prevHash !== prevHash) {
      return { ok: false, brokenAtSeq: entry.seq, entries: log.length };
    }
    const { prevHash: _p, hash: _h, ...unsealed } = entry;
    if (hashEntry(unsealed, prevHash) !== entry.hash) {
      return { ok: false, brokenAtSeq: entry.seq, entries: log.length };
    }
    prevHash = entry.hash;
    expectedSeq += 1;
  }

  return { ok: true, brokenAtSeq: null, entries: log.length };
}
