import { NextResponse } from "next/server";
import { getAgent, getAuditLog } from "@/lib/store/store";

export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const agent = getAgent(id);
  if (!agent) return NextResponse.json({ error: "Agent not found." }, { status: 404 });

  const log = getAuditLog().filter((e) => e.agentId === id);
  const cutoff = Date.now() - 24 * 60 * 60 * 1000;
  return NextResponse.json({
    agent,
    recent: log.slice(-20).reverse(),
    actions24h: log.filter((e) => new Date(e.timestamp).getTime() >= cutoff).length,
  });
}
