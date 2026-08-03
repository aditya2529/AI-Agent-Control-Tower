"use client";

import type { AuditEntry } from "@/lib/domain/types";

const COLS = [
  "seq",
  "timestamp",
  "agentNameSnapshot",
  "actionType",
  "target",
  "decision",
  "wouldHaveBeen",
  "reason",
  "policyId",
  "actor",
  "hash",
  "prevHash",
] as const;

function cell(v: unknown): string {
  const s = v === null || v === undefined ? "" : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export default function ExportCsv({ rows }: { rows: AuditEntry[] }) {
  function download() {
    const body = rows.map((r) =>
      COLS.map((c) => cell((r as unknown as Record<string, unknown>)[c])).join(","),
    );
    const csv = [COLS.join(","), ...body].join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `audit-export-${rows.length}-entries.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <button
      type="button"
      onClick={download}
      disabled={rows.length === 0}
      className="rounded border border-neutral-300 px-2.5 py-1.5 disabled:opacity-40"
    >
      Export filtered view (CSV)
    </button>
  );
}
