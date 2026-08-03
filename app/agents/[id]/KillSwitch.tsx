"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ROLE_KEY, ROLES, useRole } from "@/components/RoleSwitcher";

const CAN_DISABLE = new Set(["role_platform", "role_security"]);

export default function KillSwitch({
  agentId,
  agentName,
  status,
}: {
  agentId: string;
  agentName: string;
  status: "active" | "disabled";
}) {
  const router = useRouter();
  const role = useRole();
  const [open, setOpen] = useState(false);
  const [confirmName, setConfirmName] = useState("");
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const disabling = status === "active";
  const roleName = ROLES.find((r) => r.id === role)?.name ?? role;

  if (!CAN_DISABLE.has(role)) {
    return (
      <p className="max-w-48 text-right text-[11px] text-neutral-500">
        Role “{roleName}” lacks <code>agent:disable</code>, so the kill-switch is hidden.
      </p>
    );
  }

  async function act() {
    setBusy(true);
    setError(null);
    const res = await fetch(`/api/agents/${agentId}/status`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-ct-role": localStorage.getItem(ROLE_KEY) ?? "role_platform",
      },
      body: JSON.stringify({ status: disabling ? "disabled" : "active", reason }),
    });
    setBusy(false);
    if (!res.ok) {
      const j = await res.json().catch(() => ({}));
      setError(j.error ?? `Request failed (${res.status}).`);
      return;
    }
    setOpen(false);
    setConfirmName("");
    setReason("");
    router.refresh();
  }

  if (!open)
    return (
      <button
        onClick={() => setOpen(true)}
        className={`shrink-0 rounded px-2.5 py-1.5 text-xs font-medium text-white ${
          disabling ? "bg-rose-700" : "bg-emerald-700"
        }`}
      >
        {disabling ? "Disable agent" : "Re-enable agent"}
      </button>
    );

  return (
    <div className="w-72 shrink-0 space-y-2 rounded border border-neutral-300 bg-neutral-50 p-2 text-xs">
      <p className="font-medium">
        {disabling ? "Disable" : "Re-enable"} {agentName}?
      </p>
      <p className="text-[11px] text-neutral-600">
        {disabling
          ? "Every further action it attempts will be denied. Type the agent name to confirm."
          : "It will be able to act again, subject to policy. Type the agent name to confirm."}
      </p>
      <input
        value={confirmName}
        onChange={(e) => setConfirmName(e.target.value)}
        placeholder={agentName}
        className="w-full rounded border border-neutral-300 px-2 py-1"
      />
      <input
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        placeholder="Reason (recorded in the audit log)"
        className="w-full rounded border border-neutral-300 px-2 py-1"
      />
      {error ? <p className="text-rose-700">{error}</p> : null}
      <div className="flex justify-end gap-2">
        <button
          onClick={() => setOpen(false)}
          className="rounded border border-neutral-300 bg-white px-2 py-1"
        >
          Cancel
        </button>
        <button
          disabled={busy || confirmName !== agentName || reason.trim() === ""}
          onClick={act}
          className={`rounded px-2 py-1 font-medium text-white disabled:opacity-40 ${
            disabling ? "bg-rose-700" : "bg-emerald-700"
          }`}
        >
          {busy ? "Working…" : disabling ? "Disable now" : "Re-enable"}
        </button>
      </div>
    </div>
  );
}
