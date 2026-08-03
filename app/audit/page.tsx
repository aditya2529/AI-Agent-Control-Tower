import Link from "next/link";
import { getAgents, getAuditLog } from "@/lib/store/store";
import { filterAudit } from "@/lib/domain/filterAudit";
import { DecisionBadge, Panel } from "@/components/ui";
import ChainPanel from "./ChainPanel";
import ExportCsv from "./ExportCsv";

export const dynamic = "force-dynamic";

const PAGE = 50;

export default async function AuditPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const sp = await searchParams;
  const agents = getAgents();
  const all = getAuditLog();

  const filtered = filterAudit(all, {
    agentId: sp.agentId,
    decision: sp.decision,
    actionType: sp.actionType,
    from: sp.from,
    to: sp.to,
    q: sp.q,
  }).reverse();

  const page = Math.max(1, Number(sp.page ?? 1) || 1);
  const rows = filtered.slice((page - 1) * PAGE, page * PAGE);
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE));
  const actionTypes = [...new Set(all.map((e) => e.actionType))].sort();

  const link = (patch: Record<string, string | undefined>) => {
    const next = new URLSearchParams();
    for (const [k, v] of Object.entries({ ...sp, ...patch })) if (v) next.set(k, v);
    const qs = next.toString();
    return qs ? `/audit?${qs}` : "/audit";
  };

  return (
    <div className="space-y-4">
      <h1 className="text-lg font-semibold">Audit Log</h1>

      <ChainPanel />

      <form method="get" className="flex flex-wrap items-end gap-2 rounded border border-neutral-200 bg-white p-2 text-xs">
        <label className="block">
          <span className="text-neutral-500">Agent</span>
          <select name="agentId" defaultValue={sp.agentId ?? ""} className="mt-0.5 block rounded border border-neutral-300 px-2 py-1">
            <option value="">any</option>
            {agents.map((a) => (
              <option key={a.id} value={a.id}>{a.name}</option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="text-neutral-500">Decision</span>
          <select name="decision" defaultValue={sp.decision ?? ""} className="mt-0.5 block rounded border border-neutral-300 px-2 py-1">
            <option value="">any</option>
            <option value="allowed">allowed</option>
            <option value="denied">denied</option>
            <option value="pending_approval">pending_approval</option>
            <option value="blocked_unregistered">blocked_unregistered</option>
          </select>
        </label>
        <label className="block">
          <span className="text-neutral-500">Action type</span>
          <select name="actionType" defaultValue={sp.actionType ?? ""} className="mt-0.5 block rounded border border-neutral-300 px-2 py-1">
            <option value="">any</option>
            {actionTypes.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="text-neutral-500">From</span>
          <input type="date" name="from" defaultValue={sp.from ?? ""} className="mt-0.5 block rounded border border-neutral-300 px-2 py-1" />
        </label>
        <label className="block">
          <span className="text-neutral-500">To</span>
          <input type="date" name="to" defaultValue={sp.to ?? ""} className="mt-0.5 block rounded border border-neutral-300 px-2 py-1" />
        </label>
        <label className="block flex-1">
          <span className="text-neutral-500">Search</span>
          <input name="q" defaultValue={sp.q ?? ""} placeholder="agent, action, target or reason" className="mt-0.5 block w-full rounded border border-neutral-300 px-2 py-1" />
        </label>
        <button className="rounded bg-neutral-900 px-2.5 py-1.5 font-medium text-white">Apply</button>
        <Link href="/audit" className="rounded border border-neutral-300 px-2.5 py-1.5">Clear</Link>
        <ExportCsv rows={rows} />
      </form>

      <Panel title={`${filtered.length} entr${filtered.length === 1 ? "y" : "ies"}`}>
        {rows.length === 0 ? (
          <p className="px-3 py-4 text-sm text-neutral-500">No entries match these filters.</p>
        ) : (
          <table className="w-full text-[12px]">
            <thead className="bg-neutral-50 text-left text-neutral-500">
              <tr>
                <th className="px-3 py-1.5 font-medium">#</th>
                <th className="px-3 py-1.5 font-medium">Timestamp</th>
                <th className="px-3 py-1.5 font-medium">Agent</th>
                <th className="px-3 py-1.5 font-medium">Action</th>
                <th className="px-3 py-1.5 font-medium">Target</th>
                <th className="px-3 py-1.5 font-medium">Decision</th>
                <th className="px-3 py-1.5 font-medium">Reason</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {rows.map((e) => (
                <tr key={e.seq} className="align-top">
                  <td className="tabular px-3 py-1.5 text-neutral-400">{e.seq}</td>
                  <td className="px-3 py-1.5 whitespace-nowrap" title={e.timestamp}>
                    {new Date(e.timestamp).toLocaleString()}
                  </td>
                  <td className="px-3 py-1.5 whitespace-nowrap">{e.agentNameSnapshot}</td>
                  <td className="px-3 py-1.5 font-mono text-[11px]">{e.actionType}</td>
                  <td className="px-3 py-1.5">{e.target}</td>
                  <td className="px-3 py-1.5">
                    <DecisionBadge decision={e.decision} wouldHaveBeen={e.wouldHaveBeen} />
                  </td>
                  <td className="px-3 py-1.5 text-neutral-600">
                    {e.reason}
                    <details className="mt-0.5">
                      <summary className="cursor-pointer text-[11px] text-neutral-400">
                        seal
                      </summary>
                      <dl className="mt-0.5 font-mono text-[10px] break-all text-neutral-500">
                        <div>policy: {e.policyId ?? "—"}</div>
                        <div>hash: {e.hash}</div>
                        <div>prev: {e.prevHash}</div>
                      </dl>
                    </details>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Panel>

      {pages > 1 ? (
        <div className="flex items-center gap-2 text-xs">
          {page > 1 ? (
            <Link href={link({ page: String(page - 1) })} className="rounded border border-neutral-300 bg-white px-2 py-1">
              ← Newer
            </Link>
          ) : null}
          <span className="text-neutral-500">
            Page {page} of {pages}
          </span>
          {page < pages ? (
            <Link href={link({ page: String(page + 1) })} className="rounded border border-neutral-300 bg-white px-2 py-1">
              Older →
            </Link>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
