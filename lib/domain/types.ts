export type RiskLevel = "low" | "medium" | "high";
export type AgentStatus = "active" | "disabled";

export type Decision =
  | "allowed"
  | "denied"
  | "pending_approval"
  | "blocked_unregistered";

export interface Agent {
  id: string;
  name: string;
  purpose: string;
  owner: { name: string; team: string };
  /** Tools this agent MAY use. This is the RBAC surface evaluateAction checks. */
  tools: string[];
  riskLevel: RiskLevel;
  status: AgentStatus;
  registeredAt: string;
  lastSeenAt: string | null;
}

export interface ActionRequest {
  agentId: string;
  actionType: string;
  target: string;
  params: Record<string, unknown>;
  requestedAt: string;
}

export interface AuditEntry {
  seq: number;
  id: string;
  timestamp: string;
  agentId: string;
  /** Denormalised so the log stays readable if an agent is later renamed. */
  agentNameSnapshot: string;
  actionType: string;
  target: string;
  decision: Decision;
  reason: string;
  policyId: string | null;
  actor: string;
  /** Set when a monitor_only policy matched: what an enforcing engine would have done. */
  wouldHaveBeen: Decision | null;
  prevHash: string;
  hash: string;
}

export type AuditEntryContent = Omit<AuditEntry, "prevHash" | "hash" | "seq">;

export type PolicyEffect = "allow" | "deny" | "require_approval";
export type PolicyEnforcement = "enforced" | "monitor_only";

export interface Policy {
  id: string;
  description: string;
  /** Both absent = applies to every agent. */
  appliesTo: { agentId?: string; riskLevel?: RiskLevel };
  /** Exact action type, or "*" for any. */
  actionType: string;
  effect: PolicyEffect;
  enforcement: PolicyEnforcement;
  limits?: { maxPerHour?: number };
}

export type ApprovalStatus = "pending" | "approved" | "rejected";

export interface ApprovalRequest {
  id: string;
  auditSeq: number;
  agentId: string;
  actionType: string;
  target: string;
  requestedAt: string;
  status: ApprovalStatus;
  decidedBy: string | null;
  decidedAt: string | null;
  note: string | null;
  policyId: string | null;
}

export type Permission =
  | "agent:register"
  | "agent:disable"
  | "approval:decide"
  | "audit:read"
  | "policy:read";

export interface Role {
  id: string;
  name: string;
  permissions: Permission[];
}

export interface Evaluation {
  decision: Decision;
  reason: string;
  policyId: string | null;
  wouldHaveBeen: Decision | null;
}
