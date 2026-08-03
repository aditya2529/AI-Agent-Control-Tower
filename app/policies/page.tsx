import { getPolicies } from "@/lib/store/store";
import { Badge, MockNote, Panel } from "@/components/ui";

export const dynamic = "force-dynamic";

const STEPS = [
  "Agent is not in the registry → blocked, logged and alerted.",
  "Agent is disabled by the kill-switch → denied.",
  "Action type is not in the agent's permitted tools → denied by RBAC.",
  "A matching policy says deny → denied.",
  "A matching policy requires approval → held for human sign-off.",
  "A matching policy's hourly rate limit is exceeded → denied.",
  "Otherwise → allowed.",
];

export default async function PoliciesPage() {
  const policies = getPolicies();

  return (
    <div className="space-y-4">
      <h1 className="text-lg font-semibold">Policies</h1>

      <MockNote>
        Evaluation is a single deliberately simple function, not a policy engine. A real
        enforcement layer is v2. Read-only in v1.
      </MockNote>

      <Panel title={`${policies.length} policies`}>
        <table className="w-full text-[12px]">
          <thead className="bg-neutral-50 text-left text-neutral-500">
            <tr>
              <th className="px-3 py-1.5 font-medium">Policy</th>
              <th className="px-3 py-1.5 font-medium">Applies to</th>
              <th className="px-3 py-1.5 font-medium">Action</th>
              <th className="px-3 py-1.5 font-medium">Effect</th>
              <th className="px-3 py-1.5 font-medium">Enforcement</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100">
            {policies.map((p) => (
              <tr key={p.id} className="align-top">
                <td className="px-3 py-2">
                  <span className="font-mono text-[11px]">{p.id}</span>
                  <p className="max-w-md text-neutral-600">{p.description}</p>
                </td>
                <td className="px-3 py-2 whitespace-nowrap">
                  {p.appliesTo.agentId
                    ? `agent ${p.appliesTo.agentId}`
                    : p.appliesTo.riskLevel
                      ? `${p.appliesTo.riskLevel} risk agents`
                      : "all agents"}
                </td>
                <td className="px-3 py-2 font-mono text-[11px]">{p.actionType}</td>
                <td className="px-3 py-2">
                  {p.effect}
                  {p.limits?.maxPerHour ? (
                    <span className="block text-neutral-500">
                      max {p.limits.maxPerHour}/hour
                    </span>
                  ) : null}
                </td>
                <td className="px-3 py-2">
                  {p.enforcement === "enforced" ? (
                    <Badge className="bg-neutral-900 text-white ring-neutral-900">
                      enforced
                    </Badge>
                  ) : (
                    <span>
                      <Badge className="border border-dashed border-neutral-400 bg-white text-neutral-600 ring-transparent">
                        monitor only
                      </Badge>
                      <span className="mt-0.5 block text-[11px] text-neutral-500">
                        Observed and logged. Nothing is blocked.
                      </span>
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>

      <Panel title="How a decision is made">
        <ol className="list-inside list-decimal space-y-1 px-3 py-2 text-[12px] text-neutral-700">
          {STEPS.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ol>
        <p className="border-t border-neutral-100 px-3 py-1.5 text-[11px] text-neutral-500">
          Precedence when several policies match: a policy naming a specific agent beats one
          naming a risk level, which beats a catch-all; an exact action type beats “*”.
        </p>
      </Panel>
    </div>
  );
}
