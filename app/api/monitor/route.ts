import { NextResponse } from "next/server";
import { buildSnapshot } from "@/lib/domain/monitor";
import { checkChain, getAgents, getApprovals, getAuditLog } from "@/lib/store/store";

export const dynamic = "force-dynamic";

export async function GET() {
  const agents = getAgents();
  const snapshot = buildSnapshot(getAuditLog(), getApprovals());
  return NextResponse.json({
    ...snapshot,
    agentsGoverned: agents.length,
    agentsDisabled: agents.filter((a) => a.status === "disabled").length,
    pendingApprovals: getApprovals().filter((a) => a.status === "pending").length,
    chain: checkChain(),
    updatedAt: new Date().toISOString(),
  });
}
