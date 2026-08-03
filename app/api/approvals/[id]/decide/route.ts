import { NextResponse } from "next/server";
import { decideApproval } from "@/lib/store/store";
import { can, currentRole } from "@/lib/mockAuth";

export const dynamic = "force-dynamic";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const role = currentRole(req);
  if (!can(role, "approval:decide")) {
    return NextResponse.json(
      { error: `Role "${role.name}" lacks approval:decide.` },
      { status: 403 },
    );
  }

  const body = (await req.json().catch(() => null)) as
    | { decision?: string; note?: string }
    | null;
  const decision = body?.decision;
  const note = body?.note?.trim() || null;

  if (decision !== "approved" && decision !== "rejected") {
    return NextResponse.json(
      { error: 'decision must be "approved" or "rejected".' },
      { status: 400 },
    );
  }
  if (decision === "rejected" && !note) {
    return NextResponse.json(
      { error: "A note is required when rejecting." },
      { status: 400 },
    );
  }

  const result = decideApproval(id, decision, role.name, note);
  if (!result.ok) {
    return NextResponse.json({ error: result.message }, { status: result.code });
  }
  return NextResponse.json({ approval: result.approval });
}
