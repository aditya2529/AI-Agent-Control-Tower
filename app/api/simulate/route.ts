import { NextResponse } from "next/server";
import { agentThink } from "@/lib/groqAgent";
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
export const maxDuration = 30;

export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as {
    agentId?: string;
    rounds?: number;
  } | null;

  const agents = getAgents().filter(
    (a) => a.status === "active" && (!body?.agentId || a.id === body.agentId),
  );
  const rounds = Math.min(body?.rounds ?? 1, 5);

  if (agents.length === 0) {
    return NextResponse.json({ error: "No active agents to simulate." }, { status: 400 });
  }

  if (!process.env.GROQ_API_KEY) {
    return NextResponse.json(
      { error: "GROQ_API_KEY not set in .env.local." },
      { status: 500 },
    );
  }

  const results: Array<{
    agent: string;
    reasoning: string;
    actionType: string;
    target: string;
    decision: string;
    reason: string;
    wouldHaveBeen: string | null;
  }> = [];

  for (let r = 0; r < rounds; r++) {
    for (const agent of agents) {
      try {
        const thought = await agentThink(
          agent.name,
          agent.purpose,
          agent.tools,
          agent.riskLevel,
        );

        const request: ActionRequest = {
          agentId: agent.id,
          actionType: thought.actionType,
          target: thought.target,
          params: {},
          requestedAt: new Date().toISOString(),
        };

        const evaluation = evaluateAction(request, {
          agents: getAgents(),
          policies: getPolicies(),
          recent: getAuditLog(),
          now: new Date(),
        });

        const entry = recordAudit({
          agentId: agent.id,
          agentNameSnapshot: agent.name,
          actionType: thought.actionType,
          target: thought.target,
          decision: evaluation.decision,
          reason: evaluation.reason,
          policyId: evaluation.policyId,
          actor: agent.id,
          wouldHaveBeen: evaluation.wouldHaveBeen,
        });

        if (evaluation.decision === "pending_approval") {
          createApproval({
            auditSeq: entry.seq,
            agentId: agent.id,
            actionType: thought.actionType,
            target: thought.target,
            requestedAt: request.requestedAt,
            policyId: evaluation.policyId,
          });
        }

        touchAgent(agent.id);

        results.push({
          agent: agent.name,
          reasoning: thought.reasoning,
          actionType: thought.actionType,
          target: thought.target,
          decision: evaluation.decision,
          reason: evaluation.reason,
          wouldHaveBeen: evaluation.wouldHaveBeen,
        });
      } catch (e) {
        results.push({
          agent: agent.name,
          reasoning: "Error calling Groq",
          actionType: "—",
          target: "—",
          decision: "error",
          reason: e instanceof Error ? e.message : "Unknown error",
          wouldHaveBeen: null,
        });
      }
    }
  }

  return NextResponse.json({ results });
}
