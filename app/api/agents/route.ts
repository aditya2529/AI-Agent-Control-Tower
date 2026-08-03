import { NextResponse } from "next/server";
import { getAgents, getAuditLog, recordAudit, registerAgent } from "@/lib/store/store";
import { can, currentRole } from "@/lib/mockAuth";
import type { RiskLevel } from "@/lib/domain/types";

export const dynamic = "force-dynamic";

export async function GET() {
  const log = getAuditLog();
  const cutoff = Date.now() - 24 * 60 * 60 * 1000;
  const agents = getAgents().map((a) => ({
    ...a,
    actions24h: log.filter(
      (e) => e.agentId === a.id && new Date(e.timestamp).getTime() >= cutoff,
    ).length,
  }));
  return NextResponse.json({ agents });
}

const RISKS: RiskLevel[] = ["low", "medium", "high"];

export async function POST(req: Request) {
  const role = currentRole(req);
  if (!can(role, "agent:register")) {
    return NextResponse.json(
      { error: `Role "${role.name}" lacks agent:register.` },
      { status: 403 },
    );
  }

  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });

  const errors: Record<string, string> = {};
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const purpose = typeof body.purpose === "string" ? body.purpose.trim() : "";
  const owner = (body.owner ?? {}) as { name?: string; team?: string };
  const tools = Array.isArray(body.tools)
    ? body.tools.filter((t): t is string => typeof t === "string" && t.trim() !== "")
    : [];
  const riskLevel = body.riskLevel as RiskLevel;

  if (!name) errors.name = "Name is required.";
  else if (getAgents().some((a) => a.name.toLowerCase() === name.toLowerCase()))
    errors.name = "An agent with that name is already registered.";
  if (!purpose) errors.purpose = "Purpose is required.";
  if (!owner.name?.trim()) errors["owner.name"] = "Owner name is required.";
  if (!owner.team?.trim()) errors["owner.team"] = "Owner team is required.";
  if (tools.length === 0) errors.tools = "Declare at least one permitted tool.";
  if (!RISKS.includes(riskLevel)) errors.riskLevel = "Risk level must be low, medium or high.";

  if (Object.keys(errors).length > 0) {
    return NextResponse.json({ errors }, { status: 400 });
  }

  const agent = registerAgent({
    name,
    purpose,
    owner: { name: owner.name!.trim(), team: owner.team!.trim() },
    tools,
    riskLevel,
  });

  // Registration is itself a governed event.
  recordAudit({
    agentId: agent.id,
    agentNameSnapshot: agent.name,
    actionType: "agent.register",
    target: agent.name,
    decision: "allowed",
    reason: `${role.name} registered ${agent.name} (${agent.riskLevel} risk) with ${agent.tools.length} permitted tool(s).`,
    policyId: null,
    actor: role.name,
    wouldHaveBeen: null,
  });

  return NextResponse.json({ agent }, { status: 201 });
}
