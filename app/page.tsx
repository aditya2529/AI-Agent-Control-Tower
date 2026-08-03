"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { DecisionBadge, Panel, Tile, relative } from "@/components/ui";
import SimulateButton from "@/components/SimulateButton";
import type { Alert, MonitorSnapshot } from "@/lib/domain/monitor";
import type { AuditEntry } from "@/lib/domain/types";

interface Snapshot extends MonitorSnapshot {
  agentsGoverned: number;
  agentsDisabled: number;
  pendingApprovals: number;
  chain: { ok: boolean; brokenAtSeq: number | null; entries: number };
  updatedAt: string;
}

export default function Dashboard() {
  const [data, setData] = useState<Snapshot | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    const load = async () => {
      try {
        const res = await fetch("/api/monitor", { cache: "no-store" });
        if (!res.ok) throw new Error(`monitor returned ${res.status}`);
        const json = (await res.json()) as Snapshot;
        if (alive) {
          setData(json);
          setError(null);
        }
      } catch (e) {
        if (alive) setError(e instanceof Error ? e.message : "Failed to load");
      }
    };
    load();
    const t = setInterval(load, 5000);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, []);

  if (error && !data)
    return <p className="text-sm text-rose-700">Could not load monitor: {error}</p>;
  if (!data) return <p className="text-sm text-neutral-500">Loading monitor…</p>;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <h1 className="text-lg font-semibold">Dashboard</h1>
          <SimulateButton />
        </div>
        <p className="text-[11px] text-neutral-500">
          polling every 5s · last updated {new Date(data.updatedAt).toLocaleTimeString()}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        <Tile
          label="Agents governed"
          value={data.agentsGoverned}
          hint={data.agentsDisabled > 0 ? `${data.agentsDisabled} disabled` : "all active"}
        />
        <Tile label="Actions (24h)" value={data.total} hint="100% logged" />
        <Tile label="Allowed" value={`${data.pctAllowed}%`} hint="of actions in window" />
        <Tile
          label="Pending approvals"
          value={data.pendingApprovals}
          tone={data.pendingApprovals > 0 ? "bad" : "neutral"}
        />
        <Tile
          label="Audit chain"
          value={data.chain.ok ? "Intact" : `Broken #${data.chain.brokenAtSeq}`}
          tone={data.chain.ok ? "good" : "bad"}
          hint={`${data.chain.entries} entries`}
        />
      </div>

      <Panel title={`Alerts (${data.alerts.length})`}>
        {data.alerts.length === 0 ? (
          <p className="px-3 py-3 text-sm text-neutral-500">No active alerts.</p>
        ) : (
          <ul className="divide-y divide-neutral-100">
            {data.alerts.map((a: Alert) => (
              <li key={a.id} className="flex items-start gap-3 px-3 py-2">
                <span
                  className={`mt-0.5 rounded px-1.5 py-0.5 text-[10px] font-semibold ring-1 ring-inset ${
                    a.severity === "high"
                      ? "bg-rose-50 text-rose-800 ring-rose-300"
                      : "bg-amber-50 text-amber-800 ring-amber-300"
                  }`}
                >
                  {a.severity}
                </span>
                <div className="min-w-0">
                  <Link href={a.href} className="text-sm font-medium underline">
                    {a.title}
                  </Link>
                  <p className="text-[12px] text-neutral-600">{a.detail}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <Panel
        title="Live activity"
        right={
          <Link href="/audit" className="text-xs text-neutral-600 underline">
            full audit log
          </Link>
        }
      >
        <table className="w-full text-[12px]">
          <thead className="bg-neutral-50 text-left text-neutral-500">
            <tr>
              <th className="px-3 py-1.5 font-medium">#</th>
              <th className="px-3 py-1.5 font-medium">When</th>
              <th className="px-3 py-1.5 font-medium">Agent</th>
              <th className="px-3 py-1.5 font-medium">Action</th>
              <th className="px-3 py-1.5 font-medium">Decision</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100">
            {data.recent.map((e: AuditEntry) => (
              <tr key={e.seq}>
                <td className="tabular px-3 py-1.5 text-neutral-400">{e.seq}</td>
                <td className="px-3 py-1.5 whitespace-nowrap text-neutral-500">
                  {relative(e.timestamp)}
                </td>
                <td className="px-3 py-1.5">
                  <Link href={`/agents/${e.agentId}`} className="underline">
                    {e.agentNameSnapshot}
                  </Link>
                </td>
                <td className="px-3 py-1.5 font-mono text-[11px]">{e.actionType}</td>
                <td className="px-3 py-1.5">
                  <DecisionBadge decision={e.decision} wouldHaveBeen={e.wouldHaveBeen} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>
    </div>
  );
}
