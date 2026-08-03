import Link from "next/link";
import { notFound } from "next/navigation";
import { getAgent, getAuditLog } from "@/lib/store/store";
import { Badge, DecisionBadge, Panel, RiskBadge, relative } from "@/components/ui";
import KillSwitch from "./KillSwitch";

export const dynamic = "force-dynamic";

export default async function AgentDetail({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const agent = getAgent(id);
  if (!agent) notFound();

  const log = getAuditLog().filter((e) => e.agentId === id);
  const cutoff = Date.now() - 24 * 60 * 60 * 1000;
  const actions24h = log.filter((e) => new Date(e.timestamp).getTime() >= cutoff).length;
  const recent = log.slice(-20).reverse();

  return (
    <div className="space-y-4">
      <Link href="/agents" className="text-xs text-neutral-500 underline">
        ← Registry
      </Link>

      <div className="flex items-start justify-between gap-4 rounded border border-neutral-200 bg-white p-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-lg font-semibold">{agent.name}</h1>
            <RiskBadge risk={agent.riskLevel} />
            <Badge
              className={
                agent.status === "active"
                  ? "bg-emerald-50 text-emerald-800 ring-emerald-300"
                  : "bg-neutral-900 text-white ring-neutral-900"
              }
            >
              {agent.status}
            </Badge>
          </div>
          <p className="mt-1 max-w-2xl text-sm text-neutral-700">{agent.purpose}</p>
          <p className="mt-1 text-[12px] text-neutral-500">
            Owner {agent.owner.name} · {agent.owner.team} · registered{" "}
            {new Date(agent.registeredAt).toLocaleDateString()} · last seen{" "}
            {relative(agent.lastSeenAt)} · {actions24h} action(s) in 24h
          </p>
        </div>
        <KillSwitch agentId={agent.id} agentName={agent.name} status={agent.status} />
      </div>

      {agent.status === "disabled" ? (
        <p className="rounded border border-neutral-900 bg-neutral-900 px-3 py-2 text-[12px] text-white">
          This agent is disabled by the kill-switch. Every further action it attempts is
          denied at step 2 of evaluation.
        </p>
      ) : null}

      <Panel title="Permitted tools">
        <div className="flex flex-wrap gap-1 px-3 py-2">
          {agent.tools.map((t) => (
            <span key={t} className="rounded bg-neutral-100 px-1.5 py-0.5 font-mono text-[11px]">
              {t}
            </span>
          ))}
        </div>
        <p className="border-t border-neutral-100 px-3 py-1.5 text-[11px] text-neutral-500">
          A declaration of what this agent MAY use — not a description of what it does.
          Anything outside this list is denied by RBAC.
        </p>
      </Panel>

      <Panel title="Recent activity">
        {recent.length === 0 ? (
          <p className="px-3 py-3 text-sm text-neutral-500">No activity recorded yet.</p>
        ) : (
          <table className="w-full text-[12px]">
            <thead className="bg-neutral-50 text-left text-neutral-500">
              <tr>
                <th className="px-3 py-1.5 font-medium">#</th>
                <th className="px-3 py-1.5 font-medium">When</th>
                <th className="px-3 py-1.5 font-medium">Action</th>
                <th className="px-3 py-1.5 font-medium">Target</th>
                <th className="px-3 py-1.5 font-medium">Decision</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {recent.map((e) => (
                <tr key={e.seq}>
                  <td className="tabular px-3 py-1.5 text-neutral-400">{e.seq}</td>
                  <td className="px-3 py-1.5 whitespace-nowrap text-neutral-500">
                    {relative(e.timestamp)}
                  </td>
                  <td className="px-3 py-1.5 font-mono text-[11px]">{e.actionType}</td>
                  <td className="px-3 py-1.5">{e.target}</td>
                  <td className="px-3 py-1.5">
                    <DecisionBadge decision={e.decision} wouldHaveBeen={e.wouldHaveBeen} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Panel>
    </div>
  );
}
