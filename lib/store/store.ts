import seed from "@/data/seed.json";
import { appendEntry, verifyChain, type ChainResult } from "@/lib/domain/auditChain";
import type {
  Agent,
  AgentStatus,
  ApprovalRequest,
  AuditEntry,
  AuditEntryContent,
  Decision,
  Policy,
  Role,
} from "@/lib/domain/types";

interface StoreState {
  agents: Agent[];
  auditLog: AuditEntry[];
  policies: Policy[];
  approvals: ApprovalRequest[];
  roles: Role[];
  counter: number;
}

interface SeedAudit {
  minutesAgo: number;
  agentId: string;
  actionType: string;
  target: string;
  decision: string;
  policyId: string | null;
  wouldHaveBeen?: string;
}

function buildState(): StoreState {
  const agents = structuredClone(seed.agents) as Agent[];
  const policies = structuredClone(seed.policies) as Policy[];
  const roles = structuredClone(seed.roles) as Role[];
  const approvals: ApprovalRequest[] = [];
  let auditLog: AuditEntry[] = [];
  let counter = 0;

  const now = Date.now();
  for (const raw of seed.auditSeed as SeedAudit[]) {
    const agent = agents.find((a) => a.id === raw.agentId);
    if (!agent) continue;
    const timestamp = new Date(now - raw.minutesAgo * 60_000).toISOString();
    agent.lastSeenAt =
      !agent.lastSeenAt || agent.lastSeenAt < timestamp ? timestamp : agent.lastSeenAt;

    counter += 1;
    const content: AuditEntryContent = {
      id: `evt_${counter}`,
      timestamp,
      agentId: agent.id,
      agentNameSnapshot: agent.name,
      actionType: raw.actionType,
      target: raw.target,
      decision: raw.decision as Decision,
      reason: reasonFor(raw.decision as Decision, agent.name, raw.actionType, raw.policyId),
      policyId: raw.policyId ?? null,
      actor: agent.id,
      wouldHaveBeen: (raw.wouldHaveBeen as Decision | undefined) ?? null,
    };
    auditLog = appendEntry(auditLog, content);

    if (raw.decision === "pending_approval") {
      approvals.push({
        id: `apr_${counter}`,
        auditSeq: auditLog[auditLog.length - 1].seq,
        agentId: agent.id,
        actionType: raw.actionType,
        target: raw.target,
        requestedAt: timestamp,
        status: "pending",
        decidedBy: null,
        decidedAt: null,
        note: null,
        policyId: raw.policyId ?? null,
      });
    }
  }

  return { agents, auditLog, policies, approvals, roles, counter };
}

function reasonFor(
  decision: Decision,
  agentName: string,
  actionType: string,
  policyId: string | null,
): string {
  switch (decision) {
    case "denied":
      return `Policy ${policyId} denies "${actionType}".`;
    case "pending_approval":
      return `Policy ${policyId} requires human sign-off for "${actionType}".`;
    case "blocked_unregistered":
      return `Agent "${agentName}" is not in the registry, so the action was blocked and alerted.`;
    default:
      return policyId
        ? `Policy ${policyId} allows "${actionType}".`
        : `No policy matched "${actionType}"; default allow.`;
  }
}

// Survive hot reload within a dev session — a log that resets on every save is
// useless for demoing.
const globalRef = globalThis as unknown as { __controlTower?: StoreState };
function state(): StoreState {
  if (!globalRef.__controlTower) globalRef.__controlTower = buildState();
  return globalRef.__controlTower;
}

export function resetStore(): void {
  globalRef.__controlTower = buildState();
}

// ---- reads (return copies, never internal references) ----

export const getAgents = (): Agent[] => structuredClone(state().agents);
export const getAgent = (id: string): Agent | null => {
  const a = state().agents.find((x) => x.id === id);
  return a ? structuredClone(a) : null;
};
export const getAuditLog = (): AuditEntry[] => structuredClone(state().auditLog);
export const getPolicies = (): Policy[] => structuredClone(state().policies);
export const getApprovals = (): ApprovalRequest[] => structuredClone(state().approvals);
export const getRoles = (): Role[] => structuredClone(state().roles);
export const checkChain = (): ChainResult => verifyChain(state().auditLog);

// ---- writes (named functions only) ----

function nextId(prefix: string): string {
  const s = state();
  s.counter += 1;
  return `${prefix}_${s.counter}`;
}

export function recordAudit(
  content: Omit<AuditEntryContent, "id" | "timestamp"> & { timestamp?: string },
): AuditEntry {
  const s = state();
  const full: AuditEntryContent = {
    ...content,
    id: nextId("evt"),
    timestamp: content.timestamp ?? new Date().toISOString(),
  };
  s.auditLog = appendEntry(s.auditLog, full);
  return structuredClone(s.auditLog[s.auditLog.length - 1]);
}

export function registerAgent(
  input: Omit<Agent, "id" | "status" | "registeredAt" | "lastSeenAt">,
): Agent {
  const s = state();
  const agent: Agent = {
    ...input,
    id: nextId("agt"),
    status: "active",
    registeredAt: new Date().toISOString(),
    lastSeenAt: null,
  };
  s.agents.push(agent);
  return structuredClone(agent);
}

export function setAgentStatus(
  id: string,
  status: AgentStatus,
  actor: string,
  reason: string,
): Agent | null {
  const s = state();
  const agent = s.agents.find((a) => a.id === id);
  if (!agent) return null;
  agent.status = status;
  recordAudit({
    agentId: agent.id,
    agentNameSnapshot: agent.name,
    actionType: status === "disabled" ? "agent.disable" : "agent.enable",
    target: agent.name,
    decision: "allowed",
    reason,
    policyId: null,
    actor,
    wouldHaveBeen: null,
  });
  return structuredClone(agent);
}

export function touchAgent(id: string): void {
  const agent = state().agents.find((a) => a.id === id);
  if (agent) agent.lastSeenAt = new Date().toISOString();
}

export function createApproval(
  input: Omit<ApprovalRequest, "id" | "status" | "decidedBy" | "decidedAt" | "note">,
): ApprovalRequest {
  const s = state();
  const approval: ApprovalRequest = {
    ...input,
    id: nextId("apr"),
    status: "pending",
    decidedBy: null,
    decidedAt: null,
    note: null,
  };
  s.approvals.push(approval);
  return structuredClone(approval);
}

export type DecideResult =
  | { ok: true; approval: ApprovalRequest }
  | { ok: false; code: 404 | 409; message: string };

export function decideApproval(
  id: string,
  decision: "approved" | "rejected",
  decidedBy: string,
  note: string | null,
): DecideResult {
  const s = state();
  const approval = s.approvals.find((a) => a.id === id);
  if (!approval) return { ok: false, code: 404, message: "Approval request not found." };
  if (approval.status !== "pending") {
    return {
      ok: false,
      code: 409,
      message: `Already ${approval.status} by ${approval.decidedBy ?? "unknown"}.`,
    };
  }

  approval.status = decision;
  approval.decidedBy = decidedBy;
  approval.decidedAt = new Date().toISOString();
  approval.note = note;

  const agent = s.agents.find((a) => a.id === approval.agentId);
  // Appends a NEW entry referencing the original seq. Never amends the original.
  recordAudit({
    agentId: approval.agentId,
    agentNameSnapshot: agent ? agent.name : approval.agentId,
    actionType: "approval.decide",
    target: `seq #${approval.auditSeq} — ${approval.actionType} on ${approval.target}`,
    decision: decision === "approved" ? "allowed" : "denied",
    reason: `${decidedBy} ${decision} the gated action.${note ? ` Note: ${note}` : ""}`,
    policyId: approval.policyId,
    actor: decidedBy,
    wouldHaveBeen: null,
  });

  return { ok: true, approval: structuredClone(approval) };
}
