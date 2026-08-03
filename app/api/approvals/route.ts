import { NextResponse } from "next/server";
import { getAgents, getApprovals, getAuditLog } from "@/lib/store/store";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const status = new URL(req.url).searchParams.get("status");
  const agents = getAgents();
  const log = getAuditLog();

  const approvals = getApprovals()
    .filter((a) => !status || a.status === status)
    .sort((a, b) => a.requestedAt.localeCompare(b.requestedAt))
    .map((a) => ({
      ...a,
      agentName: agents.find((x) => x.id === a.agentId)?.name ?? a.agentId,
      sourceEntry: log.find((e) => e.seq === a.auditSeq) ?? null,
    }));

  return NextResponse.json({ approvals });
}
