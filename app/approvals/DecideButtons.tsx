"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ROLE_KEY, ROLES, useRole } from "@/components/RoleSwitcher";

const CAN_DECIDE = new Set(["role_platform", "role_security"]);

export default function DecideButtons({ id }: { id: string }) {
  const router = useRouter();
  const role = useRole();
  const [rejecting, setRejecting] = useState(false);
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (!CAN_DECIDE.has(role)) {
    const roleName = ROLES.find((r) => r.id === role)?.name ?? role;
    return (
      <span className="text-[11px] text-neutral-500">
        read-only for “{roleName}”
      </span>
    );
  }

  async function decide(decision: "approved" | "rejected") {
    if (decision === "rejected" && note.trim() === "") {
      setError("A note is required when rejecting.");
      return;
    }
    setBusy(true);
    setError(null);
    const res = await fetch(`/api/approvals/${id}/decide`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-ct-role": localStorage.getItem(ROLE_KEY) ?? "role_platform",
      },
      body: JSON.stringify({ decision, note: note.trim() || null }),
    });
    setBusy(false);
    if (!res.ok) {
      const j = await res.json().catch(() => ({}));
      setError(j.error ?? `Failed (${res.status}).`);
      return;
    }
    router.refresh();
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex gap-1">
        <button
          disabled={busy}
          onClick={() => decide("approved")}
          className="rounded bg-emerald-700 px-2 py-1 text-[11px] font-medium text-white disabled:opacity-50"
        >
          Approve
        </button>
        <button
          disabled={busy}
          onClick={() => (rejecting ? decide("rejected") : setRejecting(true))}
          className="rounded bg-rose-700 px-2 py-1 text-[11px] font-medium text-white disabled:opacity-50"
        >
          Reject
        </button>
      </div>
      {rejecting ? (
        <input
          autoFocus
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Reason (required)"
          className="w-52 rounded border border-neutral-300 px-2 py-1 text-[11px]"
        />
      ) : null}
      {error ? <span className="text-[11px] text-rose-700">{error}</span> : null}
    </div>
  );
}
