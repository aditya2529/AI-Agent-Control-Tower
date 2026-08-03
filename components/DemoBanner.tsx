"use client";

import { useState } from "react";

export default function DemoBanner() {
  const [open, setOpen] = useState(true);
  if (!open) return null;
  return (
    <div className="flex items-start justify-between gap-3 border-b border-amber-300 bg-amber-50 px-4 py-1.5 text-[12px] text-amber-900">
      <p>
        <span className="font-semibold">Demo build — </span>
        mock data and mock policy evaluation. Nothing here enforces anything in a real
        system. Policies marked <em>monitor-only</em> are observed, not blocked.
      </p>
      <button
        onClick={() => setOpen(false)}
        className="shrink-0 text-amber-700 underline hover:text-amber-900"
      >
        dismiss
      </button>
    </div>
  );
}
