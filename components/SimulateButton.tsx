"use client";

import { useState } from "react";

interface SimResult {
  agent: string;
  reasoning: string;
  actionType: string;
  target: string;
  decision: string;
  reason: string;
  wouldHaveBeen: string | null;
}

const DECISION_ICON: Record<string, string> = {
  allowed: "✓",
  denied: "✗",
  pending_approval: "⏳",
  blocked_unregistered: "⛔",
  error: "!!",
};

const DECISION_COLOR: Record<string, string> = {
  allowed: "text-emerald-700",
  denied: "text-rose-700",
  pending_approval: "text-sky-700",
  blocked_unregistered: "text-neutral-900",
  error: "text-rose-700",
};

export default function SimulateButton() {
  const [busy, setBusy] = useState(false);
  const [results, setResults] = useState<SimResult[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function run() {
    setBusy(true);
    setError(null);
    setResults(null);
    try {
      const res = await fetch("/api/simulate", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ rounds: 1 }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? `Failed (${res.status})`);
      } else {
        setResults(json.results);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Network error");
    }
    setBusy(false);
  }

  return (
    <div className="space-y-2">
      <button
        onClick={run}
        disabled={busy}
        className="rounded bg-indigo-700 px-3 py-1.5 text-xs font-medium text-white disabled:opacity-50"
      >
        {busy ? "Agents are thinking…" : "⚡ Simulate (Groq AI)"}
      </button>

      {error ? <p className="text-xs text-rose-700">{error}</p> : null}

      {results ? (
        <div className="rounded border border-neutral-200 bg-white">
          <div className="border-b border-neutral-200 px-3 py-1.5 text-[11px] font-semibold text-neutral-600">
            Groq simulation — {results.length} action(s)
          </div>
          <ul className="divide-y divide-neutral-100 text-[12px]">
            {results.map((r, i) => (
              <li key={i} className="px-3 py-2">
                <div className="flex items-center gap-2">
                  <span className={`font-semibold ${DECISION_COLOR[r.decision] ?? ""}`}>
                    {DECISION_ICON[r.decision] ?? "?"} {r.decision}
                  </span>
                  <span className="font-medium">{r.agent}</span>
                  <span className="font-mono text-neutral-500">
                    {r.actionType} → {r.target}
                  </span>
                </div>
                <p className="mt-0.5 text-neutral-600 italic">"{r.reasoning}"</p>
                <p className="text-neutral-500">{r.reason}</p>
                {r.wouldHaveBeen ? (
                  <p className="text-amber-700">
                    observed only — would have been {r.wouldHaveBeen}
                  </p>
                ) : null}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
