import type { ApprovalRequest, AuditEntry, Decision } from "./types";

export interface Alert {
  id: string;
  severity: "high" | "medium";
  title: string;
  detail: string;
  href: string;
}

export interface MonitorSnapshot {
  window: "24h";
  byDecision: Record<Decision, number>;
  total: number;
  pctAllowed: number;
  perAgent: { agentId: string; agentName: string; count: number }[];
  alerts: Alert[];
  recent: AuditEntry[];
}

const HOUR = 60 * 60 * 1000;

/** Alerts are derived on read, never stored. */
export function buildSnapshot(
  log: readonly AuditEntry[],
  approvals: readonly ApprovalRequest[],
  now: Date = new Date(),
): MonitorSnapshot {
  const cutoff = now.getTime() - 24 * HOUR;
  const window = log.filter((e) => new Date(e.timestamp).getTime() >= cutoff);

  const byDecision: Record<Decision, number> = {
    allowed: 0,
    denied: 0,
    pending_approval: 0,
    blocked_unregistered: 0,
  };
  const perAgentMap = new Map<string, { agentName: string; count: number }>();

  for (const e of window) {
    byDecision[e.decision] += 1;
    const prev = perAgentMap.get(e.agentId);
    perAgentMap.set(e.agentId, {
      agentName: e.agentNameSnapshot,
      count: (prev?.count ?? 0) + 1,
    });
  }

  const alerts: Alert[] = [];

  for (const e of window.filter((x) => x.decision === "blocked_unregistered")) {
    alerts.push({
      id: `alert_unreg_${e.seq}`,
      severity: "high",
      title: "Unregistered agent attempted an action",
      detail: `"${e.agentNameSnapshot}" is not in the registry. Something is calling the tower without registering — or worse, bypassing it entirely.`,
      href: `/audit?decision=blocked_unregistered`,
    });
  }

  const hourAgo = now.getTime() - HOUR;
  const denialsByAgent = new Map<string, { name: string; count: number }>();
  for (const e of window) {
    if (e.decision !== "denied") continue;
    if (new Date(e.timestamp).getTime() < hourAgo) continue;
    const prev = denialsByAgent.get(e.agentId);
    denialsByAgent.set(e.agentId, {
      name: e.agentNameSnapshot,
      count: (prev?.count ?? 0) + 1,
    });
  }
  for (const [agentId, v] of denialsByAgent) {
    if (v.count >= 3) {
      alerts.push({
        id: `alert_denials_${agentId}`,
        severity: "medium",
        title: `${v.name} hit ${v.count} denials in the last hour`,
        detail: "Repeated denials usually mean a misconfigured agent or an attempt to reach beyond its permitted tools.",
        href: `/audit?agentId=${agentId}&decision=denied`,
      });
    }
  }

  for (const a of approvals) {
    if (a.status !== "pending") continue;
    const waitedMin = Math.round((now.getTime() - new Date(a.requestedAt).getTime()) / 60000);
    if (waitedMin > 30) {
      alerts.push({
        id: `alert_pending_${a.id}`,
        severity: "medium",
        title: `Approval waiting ${waitedMin} min`,
        detail: `${a.actionType} on ${a.target} has been pending sign-off. The tower is the bottleneck here.`,
        href: "/approvals",
      });
    }
  }

  const total = window.length;
  return {
    window: "24h",
    byDecision,
    total,
    pctAllowed: total === 0 ? 0 : Math.round((byDecision.allowed / total) * 100),
    perAgent: [...perAgentMap.entries()]
      .map(([agentId, v]) => ({ agentId, agentName: v.agentName, count: v.count }))
      .sort((a, b) => b.count - a.count),
    alerts: alerts.sort((a, b) => (a.severity === b.severity ? 0 : a.severity === "high" ? -1 : 1)),
    recent: [...log].slice(-25).reverse(),
  };
}
