"use client";

import { useCallback, useEffect, useState } from "react";

interface Result {
  ok: boolean;
  brokenAtSeq: number | null;
  entries: number;
  verifiedAt: string;
}

export default function ChainPanel() {
  const [result, setResult] = useState<Result | null>(null);
  const [busy, setBusy] = useState(false);

  const verify = useCallback(async () => {
    setBusy(true);
    const res = await fetch("/api/audit/verify", { cache: "no-store" });
    setResult(await res.json());
    setBusy(false);
  }, []);

  useEffect(() => {
    void verify();
  }, [verify]);

  return (
    <section
      className={`rounded border p-3 ${
        result && !result.ok
          ? "border-rose-300 bg-rose-50"
          : "border-emerald-300 bg-emerald-50"
      }`}
    >
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold">
            {result === null
              ? "Checking chain…"
              : result.ok
                ? `Chain intact — ${result.entries} entries sealed`
                : `Chain BROKEN at entry #${result.brokenAtSeq}`}
          </h2>
          <p className="mt-0.5 max-w-3xl text-[11px] text-neutral-700">
            Each entry is sealed with a SHA-256 hash of the entry before it, so editing or
            deleting any entry breaks the chain and is detectable. This makes tampering{" "}
            <strong>evident</strong> — it does not make it impossible.
            {result ? (
              <span className="text-neutral-500">
                {" "}
                Last verified {new Date(result.verifiedAt).toLocaleTimeString()}.
              </span>
            ) : null}
          </p>
        </div>
        <button
          onClick={verify}
          disabled={busy}
          className="shrink-0 rounded border border-neutral-400 bg-white px-2.5 py-1.5 text-xs font-medium disabled:opacity-50"
        >
          {busy ? "Verifying…" : "Verify chain"}
        </button>
      </div>
    </section>
  );
}
