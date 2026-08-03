import { NextResponse } from "next/server";
import { evaluateAction } from "@/lib/domain/evaluate";
import {
  createApproval,
  getAgent,
  getAgents,
  getAuditLog,
  getPolicies,
  recordAudit,
  touchAgent,
} from "@/lib/store/store";
import type { ActionRequest } from "@/lib/domain/types";

export const dynamic = "force-dynamic";

const STATUS: Record<string, number> = {
  allowed: 200,
  pending_approval: 202,
  denied: 403,
  blocked_unregistered: 403,
};

/** The endpoint an agent calls before it acts. Keep it thin — this is a hot path. */
export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as Partial<ActionRequest> | null;
  if (!body?.agentId || !body.actionType) {
    return NextResponse.json(
      { error: "agentId and actionType are required." },
      { status: 400 },
    );
  }

  const request: ActionRequest = {
    agentId: body.agentId,
    actionType: body.actionType,
    target: body.target ?? "—",
    params: body.params ?? {},
    requestedAt: new Date().toISOString(),
  };

  const evaluation = evaluateAction(request, {
    agents: getAgents(),
    policies: getPolicies(),
    recent: getAuditLog(),
    now: new Date(),
  });

  const agent = getAgent(request.agentId);
  const entry = recordAudit({
    agentId: request.agentId,
    agentNameSnapshot: agent ? agent.name : `unregistered:${request.agentId}`,
    actionType: request.actionType,
    target: request.target,
    decision: evaluation.decision,
    reason: evaluation.reason,
    policyId: evaluation.policyId,
    actor: request.agentId,
    wouldHaveBeen: evaluation.wouldHaveBeen,
  });

  let approvalId: string | undefined;
  if (evaluation.decision === "pending_approval") {
    approvalId = createApproval({
      auditSeq: entry.seq,
      agentId: request.agentId,
      actionType: request.actionType,
      target: request.target,
      requestedAt: request.requestedAt,
      policyId: evaluation.policyId,
    }).id;
  }

  if (agent) touchAgent(agent.id);

  return NextResponse.json(
    {
      decision: evaluation.decision,
      reason: evaluation.reason,
      policyId: evaluation.policyId,
      wouldHaveBeen: evaluation.wouldHaveBeen,
      auditSeq: entry.seq,
      approvalId,
    },
    { status: STATUS[evaluation.decision] ?? 200 },
  );
}
