import type { AuditEntry } from "./types";

export interface AuditFilters {
  agentId?: string | null;
  decision?: string | null;
  actionType?: string | null;
  from?: string | null;
  to?: string | null;
  q?: string | null;
}

export function filterAudit(
  log: readonly AuditEntry[],
  f: AuditFilters,
): AuditEntry[] {
  const q = f.q?.trim().toLowerCase();
  const fromMs = f.from ? new Date(f.from).getTime() : null;
  const toMs = f.to ? new Date(f.to).getTime() : null;

  return log.filter((e) => {
    if (f.agentId && e.agentId !== f.agentId) return false;
    if (f.decision && e.decision !== f.decision) return false;
    if (f.actionType && e.actionType !== f.actionType) return false;
    const t = new Date(e.timestamp).getTime();
    if (fromMs !== null && t < fromMs) return false;
    if (toMs !== null && t > toMs) return false;
    if (q) {
      const hay = `${e.agentNameSnapshot} ${e.actionType} ${e.target} ${e.reason}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}
