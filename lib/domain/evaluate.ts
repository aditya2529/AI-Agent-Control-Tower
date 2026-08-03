import type {
  ActionRequest,
  Agent,
  AuditEntry,
  Decision,
  Evaluation,
  Policy,
} from "./types";

export interface EvalContext {
  agents: readonly Agent[];
  policies: readonly Policy[];
  recent: readonly AuditEntry[];
  now: Date;
}

/**
 * Policy precedence, most specific first:
 *   agentId > riskLevel > catch-all, and exact actionType > "*".
 */
function specificity(p: Policy, agent: Agent): number | null {
  if (p.appliesTo.agentId && p.appliesTo.agentId !== agent.id) return null;
  if (p.appliesTo.riskLevel && p.appliesTo.riskLevel !== agent.riskLevel) return null;
  let score = 0;
  if (p.appliesTo.agentId) score += 4;
  else if (p.appliesTo.riskLevel) score += 2;
  return score;
}

function matchPolicy(
  policies: readonly Policy[],
  agent: Agent,
  actionType: string,
): Policy | null {
  let best: { policy: Policy; score: number } | null = null;
  for (const p of policies) {
    if (p.actionType !== "*" && p.actionType !== actionType) continue;
    const base = specificity(p, agent);
    if (base === null) continue;
    const score = base + (p.actionType === "*" ? 0 : 1);
    if (!best || score > best.score) best = { policy: p, score };
  }
  return best ? best.policy : null;
}

function countLastHour(
  recent: readonly AuditEntry[],
  agentId: string,
  actionType: string,
  now: Date,
): number {
  const cutoff = now.getTime() - 60 * 60 * 1000;
  return recent.filter(
    (e) =>
      e.agentId === agentId &&
      e.actionType === actionType &&
      e.decision === "allowed" &&
      new Date(e.timestamp).getTime() >= cutoff,
  ).length;
}

/**
 * The whole governance decision, as one readable function. This is a MOCK —
 * a real distributed enforcement engine is v2.
 */
export function evaluateAction(
  request: ActionRequest,
  ctx: EvalContext,
): Evaluation {
  const agent = ctx.agents.find((a) => a.id === request.agentId);

  // 1. Not registered — something is bypassing the tower.
  if (!agent) {
    return {
      decision: "blocked_unregistered",
      reason: `Agent "${request.agentId}" is not in the registry, so the action was blocked and alerted.`,
      policyId: null,
      wouldHaveBeen: null,
    };
  }

  // 2. Kill-switch.
  if (agent.status === "disabled") {
    return {
      decision: "denied",
      reason: `${agent.name} is disabled by the kill-switch, so all its actions are denied.`,
      policyId: null,
      wouldHaveBeen: null,
    };
  }

  // 3. RBAC — the agent never declared this tool.
  if (!agent.tools.includes(request.actionType)) {
    return {
      decision: "denied",
      reason: `RBAC: "${request.actionType}" is not in ${agent.name}'s permitted tools.`,
      policyId: null,
      wouldHaveBeen: null,
    };
  }

  const policy = matchPolicy(ctx.policies, agent, request.actionType);
  const soften = (decision: Decision, reason: string): Evaluation => {
    if (policy && policy.enforcement === "monitor_only") {
      return {
        decision: "allowed",
        reason: `Observed only — ${reason} This policy is monitor-only, so nothing was blocked.`,
        policyId: policy.id,
        wouldHaveBeen: decision,
      };
    }
    return { decision, reason, policyId: policy ? policy.id : null, wouldHaveBeen: null };
  };

  if (policy) {
    // 4. Explicit deny.
    if (policy.effect === "deny") {
      return soften("denied", `Policy ${policy.id} denies "${request.actionType}".`);
    }
    // 5. Gate.
    if (policy.effect === "require_approval") {
      return soften(
        "pending_approval",
        `Policy ${policy.id} requires human sign-off for "${request.actionType}".`,
      );
    }
    // 6. Rate limit.
    const max = policy.limits?.maxPerHour;
    if (typeof max === "number") {
      const used = countLastHour(ctx.recent, agent.id, request.actionType, ctx.now);
      if (used >= max) {
        return soften(
          "denied",
          `Rate limit from policy ${policy.id} exceeded: ${used}/${max} "${request.actionType}" calls in the last hour.`,
        );
      }
    }
  }

  // 7. Allowed.
  return {
    decision: "allowed",
    reason: policy
      ? `Policy ${policy.id} allows "${request.actionType}".`
      : `No policy matched "${request.actionType}"; default allow.`,
    policyId: policy ? policy.id : null,
    wouldHaveBeen: null,
  };
}
