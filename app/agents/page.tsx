import Link from "next/link";
import { getAgents, getAuditLog } from "@/lib/store/store";
import { Badge, Panel, RiskBadge, relative } from "@/components/ui";
import RegisterAgent from "./RegisterAgent";

export const dynamic = "force-dynamic";

const RISK_ORDER = { high: 0, medium: 1, low: 2 } as const;

export default async function AgentsPage({
  searchParams,
}: {
  searchParams: Promise<{ risk?: string; status?: string }>;
}) {
  const sp = await searchParams;
  const log = getAuditLog();
  const cutoff = Date.now() - 24 * 60 * 60 * 1000;

  const agents = getAgents()
    .filter((a) => (sp.risk ? a.riskLevel === sp.risk : true))
    .filter((a) => (sp.status ? a.status === sp.status : true))
    .map((a) => ({
      ...a,
      actions24h: log.filter(
        (e) => e.agentId === a.id && new Date(e.timestamp).getTime() >= cutoff,
      ).length,
    }))
    .sort((a, b) => RISK_ORDER[a.riskLevel] - RISK_ORDER[b.riskLevel]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold">Agent Registry</h1>
        <RegisterAgent />
      </div>

      <div className="flex gap-2 text-xs">
        <Filter param="risk" value={sp.risk} options={["low", "medium", "high"]} sp={sp} />
        <Filter param="status" value={sp.status} options={["active", "disabled"]} sp={sp} />
      </div>

      <Panel title={`${agents.length} agent(s)`}>
        {agents.length === 0 ? (
          <p className="px-3 py-4 text-sm text-neutral-500">
            No agents match these filters.
          </p>
        ) : (
          <table className="w-full text-[12px]">
            <thead className="bg-neutral-50 text-left text-neutral-500">
              <tr>
                <th className="px-3 py-1.5 font-medium">Agent</th>
                <th className="px-3 py-1.5 font-medium">Owner</th>
                <th className="px-3 py-1.5 font-medium">Risk</th>
                <th className="px-3 py-1.5 font-medium">Tools</th>
                <th className="px-3 py-1.5 font-medium">Status</th>
                <th className="px-3 py-1.5 font-medium">Last seen</th>
                <th className="px-3 py-1.5 text-right font-medium">24h</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {agents.map((a) => (
                <tr key={a.id} className="hover:bg-neutral-50">
                  <td className="px-3 py-2">
                    <Link href={`/agents/${a.id}`} className="font-medium underline">
                      {a.name}
                    </Link>
                    <p className="max-w-md truncate text-neutral-500">{a.purpose}</p>
                  </td>
                  <td className="px-3 py-2 whitespace-nowrap">
                    {a.owner.name}
                    <span className="text-neutral-500"> · {a.owner.team}</span>
                  </td>
                  <td className="px-3 py-2">
                    <RiskBadge risk={a.riskLevel} />
                  </td>
                  <td className="tabular px-3 py-2">{a.tools.length}</td>
                  <td className="px-3 py-2">
                    <Badge
                      className={
                        a.status === "active"
                          ? "bg-emerald-50 text-emerald-800 ring-emerald-300"
                          : "bg-neutral-900 text-white ring-neutral-900"
                      }
                    >
                      {a.status}
                    </Badge>
                  </td>
                  <td className="px-3 py-2 whitespace-nowrap text-neutral-500">
                    {relative(a.lastSeenAt)}
                  </td>
                  <td className="tabular px-3 py-2 text-right">{a.actions24h}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Panel>
    </div>
  );
}

function Filter({
  param,
  value,
  options,
  sp,
}: {
  param: string;
  value?: string;
  options: string[];
  sp: Record<string, string | undefined>;
}) {
  const build = (v?: string) => {
    const next = new URLSearchParams();
    for (const [k, val] of Object.entries(sp)) if (val && k !== param) next.set(k, val);
    if (v) next.set(param, v);
    const qs = next.toString();
    return qs ? `/agents?${qs}` : "/agents";
  };
  return (
    <div className="flex items-center gap-1">
      <span className="text-neutral-500">{param}:</span>
      <Link
        href={build()}
        className={`rounded px-1.5 py-0.5 ${!value ? "bg-neutral-900 text-white" : "bg-white ring-1 ring-neutral-300"}`}
      >
        any
      </Link>
      {options.map((o) => (
        <Link
          key={o}
          href={build(o)}
          className={`rounded px-1.5 py-0.5 ${value === o ? "bg-neutral-900 text-white" : "bg-white ring-1 ring-neutral-300"}`}
        >
          {o}
        </Link>
      ))}
    </div>
  );
}
