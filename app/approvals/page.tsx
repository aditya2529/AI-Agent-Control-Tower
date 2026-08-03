import { getAgents, getApprovals, getAuditLog } from "@/lib/store/store";
import { MockNote, Panel, relative } from "@/components/ui";
import DecideButtons from "./DecideButtons";

export const dynamic = "force-dynamic";

export default async function ApprovalsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const { tab } = await searchParams;
  const showDecided = tab === "decided";
  const agents = getAgents();
  const log = getAuditLog();

  const all = getApprovals()
    .map((a) => ({
      ...a,
      agentName: agents.find((x) => x.id === a.agentId)?.name ?? a.agentId,
      source: log.find((e) => e.seq === a.auditSeq) ?? null,
    }))
    .sort((a, b) => a.requestedAt.localeCompare(b.requestedAt));

  const rows = all.filter((a) => (showDecided ? a.status !== "pending" : a.status === "pending"));
  const pendingCount = all.filter((a) => a.status === "pending").length;

  return (
    <div className="space-y-4">
      <h1 className="text-lg font-semibold">Approval Queue</h1>

      <MockNote>
        v1 records the decision and writes it to the audit log. It does{" "}
        <strong>not</strong> hand control back to a running agent — that callback is v2.
      </MockNote>

      <div className="flex gap-2 text-xs">
        <a
          href="/approvals"
          className={`rounded px-2 py-1 ${!showDecided ? "bg-neutral-900 text-white" : "bg-white ring-1 ring-neutral-300"}`}
        >
          Pending ({pendingCount})
        </a>
        <a
          href="/approvals?tab=decided"
          className={`rounded px-2 py-1 ${showDecided ? "bg-neutral-900 text-white" : "bg-white ring-1 ring-neutral-300"}`}
        >
          Decided ({all.length - pendingCount})
        </a>
      </div>

      <Panel title={showDecided ? "Decided" : "Waiting on sign-off"}>
        {rows.length === 0 ? (
          <p className="px-3 py-4 text-sm text-neutral-500">
            {showDecided ? "Nothing decided yet." : "No actions are waiting for approval."}
          </p>
        ) : (
          <table className="w-full text-[12px]">
            <thead className="bg-neutral-50 text-left text-neutral-500">
              <tr>
                <th className="px-3 py-1.5 font-medium">Agent</th>
                <th className="px-3 py-1.5 font-medium">Action</th>
                <th className="px-3 py-1.5 font-medium">Target</th>
                <th className="px-3 py-1.5 font-medium">Gate</th>
                <th className="px-3 py-1.5 font-medium">{showDecided ? "Decision" : "Waiting"}</th>
                <th className="px-3 py-1.5 font-medium"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {rows.map((a) => {
                const waitedMin = Math.round(
                  (Date.now() - new Date(a.requestedAt).getTime()) / 60000,
                );
                return (
                  <tr key={a.id} className="align-middle">
                    <td className="px-3 py-2 font-medium">{a.agentName}</td>
                    <td className="px-3 py-2 font-mono text-[11px]">{a.actionType}</td>
                    <td className="px-3 py-2">{a.target}</td>
                    <td className="px-3 py-2 font-mono text-[11px] text-neutral-500">
                      {a.policyId ?? "—"}
                      <span className="block font-sans text-neutral-400">
                        from entry #{a.auditSeq}
                      </span>
                    </td>
                    <td className="px-3 py-2">
                      {showDecided ? (
                        <span>
                          <span
                            className={
                              a.status === "approved" ? "text-emerald-700" : "text-rose-700"
                            }
                          >
                            {a.status}
                          </span>
                          <span className="block text-neutral-500">
                            by {a.decidedBy} · {relative(a.decidedAt)}
                          </span>
                          {a.note ? (
                            <span className="block text-neutral-500">“{a.note}”</span>
                          ) : null}
                        </span>
                      ) : (
                        <span className={waitedMin > 30 ? "font-medium text-rose-700" : ""}>
                          {waitedMin} min
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-2 text-right">
                      {showDecided ? null : <DecideButtons id={a.id} />}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </Panel>
    </div>
  );
}
