import { NextResponse } from "next/server";
import { getAuditLog } from "@/lib/store/store";
import { filterAudit } from "@/lib/domain/filterAudit";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const limit = Math.min(Number(url.searchParams.get("limit") ?? 50) || 50, 200);
  const cursor = url.searchParams.get("cursor");

  const filtered = filterAudit(getAuditLog(), {
    agentId: url.searchParams.get("agentId"),
    decision: url.searchParams.get("decision"),
    actionType: url.searchParams.get("actionType"),
    from: url.searchParams.get("from"),
    to: url.searchParams.get("to"),
    q: url.searchParams.get("q"),
  }).reverse(); // newest first

  const start = cursor ? filtered.findIndex((e) => e.seq === Number(cursor)) + 1 : 0;
  const page = filtered.slice(start, start + limit);
  const next = filtered.length > start + limit ? page[page.length - 1]?.seq : null;

  return NextResponse.json({ entries: page, nextCursor: next ?? null, total: filtered.length });
}
