import { NextResponse } from "next/server";
import { getAgent, setAgentStatus } from "@/lib/store/store";
import { can, currentRole } from "@/lib/mockAuth";

export const dynamic = "force-dynamic";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const role = currentRole(req);
  if (!can(role, "agent:disable")) {
    return NextResponse.json(
      { error: `Role "${role.name}" lacks agent:disable.` },
      { status: 403 },
    );
  }

  const body = (await req.json().catch(() => null)) as
    | { status?: string; reason?: string }
    | null;
  const status = body?.status;
  const reason = body?.reason?.trim();

  if (status !== "active" && status !== "disabled") {
    return NextResponse.json(
      { error: 'status must be "active" or "disabled".' },
      { status: 400 },
    );
  }
  if (!reason) {
    return NextResponse.json({ error: "A reason is required." }, { status: 400 });
  }
  if (!getAgent(id)) {
    return NextResponse.json({ error: "Agent not found." }, { status: 404 });
  }

  const verb = status === "disabled" ? "disabled" : "re-enabled";
  const agent = setAgentStatus(
    id,
    status,
    role.name,
    `${role.name} ${verb} this agent. Reason: ${reason}`,
  );

  return NextResponse.json({ agent });
}
