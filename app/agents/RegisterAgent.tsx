"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ROLE_KEY } from "@/components/RoleSwitcher";

export default function RegisterAgent() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [tools, setTools] = useState<string[]>([]);
  const [toolDraft, setToolDraft] = useState("");

  const addTool = () => {
    const t = toolDraft.trim();
    if (t && !tools.includes(t)) setTools([...tools, t]);
    setToolDraft("");
  };

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    const fd = new FormData(e.currentTarget);
    const res = await fetch("/api/agents", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-ct-role": localStorage.getItem(ROLE_KEY) ?? "role_platform",
      },
      body: JSON.stringify({
        name: fd.get("name"),
        purpose: fd.get("purpose"),
        owner: { name: fd.get("ownerName"), team: fd.get("ownerTeam") },
        riskLevel: fd.get("riskLevel"),
        tools,
      }),
    });
    const json = await res.json();
    setBusy(false);

    if (!res.ok) {
      setErrors(json.errors ?? { _: json.error ?? "Registration failed." });
      return;
    }
    setOpen(false);
    setTools([]);
    router.push(`/agents/${json.agent.id}`);
    router.refresh();
  }

  if (!open)
    return (
      <button
        onClick={() => setOpen(true)}
        className="rounded bg-neutral-900 px-2.5 py-1.5 text-xs font-medium text-white"
      >
        Register agent
      </button>
    );

  return (
    <div className="fixed inset-0 z-10 flex items-start justify-center bg-neutral-900/40 p-8">
      <form
        onSubmit={submit}
        className="w-full max-w-lg space-y-3 rounded border border-neutral-300 bg-white p-4"
      >
        <h2 className="text-sm font-semibold">Register an agent</h2>
        {errors._ ? <p className="text-xs text-rose-700">{errors._}</p> : null}

        <Field label="Name" name="name" error={errors.name} />
        <Field label="Purpose" name="purpose" error={errors.purpose} textarea />
        <div className="grid grid-cols-2 gap-3">
          <Field label="Owner" name="ownerName" error={errors["owner.name"]} />
          <Field label="Team" name="ownerTeam" error={errors["owner.team"]} />
        </div>

        <label className="block text-xs">
          <span className="font-medium text-neutral-700">Risk level</span>
          <select
            name="riskLevel"
            defaultValue="medium"
            className="mt-0.5 w-full rounded border border-neutral-300 px-2 py-1 text-sm"
          >
            <option value="low">low</option>
            <option value="medium">medium</option>
            <option value="high">high</option>
          </select>
          {errors.riskLevel ? (
            <span className="text-rose-700">{errors.riskLevel}</span>
          ) : null}
        </label>

        <div className="text-xs">
          <span className="font-medium text-neutral-700">
            Permitted tools — what this agent MAY use
          </span>
          <p className="text-[11px] text-neutral-500">
            This is the RBAC surface. Any action type not listed here is denied.
          </p>
          <div className="mt-1 flex gap-1">
            <input
              value={toolDraft}
              onChange={(e) => setToolDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addTool();
                }
              }}
              placeholder="e.g. jira.write"
              className="flex-1 rounded border border-neutral-300 px-2 py-1 font-mono text-[12px]"
            />
            <button
              type="button"
              onClick={addTool}
              className="rounded border border-neutral-300 px-2 text-xs"
            >
              add
            </button>
          </div>
          <div className="mt-1 flex flex-wrap gap-1">
            {tools.map((t) => (
              <span
                key={t}
                className="inline-flex items-center gap-1 rounded bg-neutral-100 px-1.5 py-0.5 font-mono text-[11px]"
              >
                {t}
                <button
                  type="button"
                  onClick={() => setTools(tools.filter((x) => x !== t))}
                  className="text-neutral-500"
                >
                  ×
                </button>
              </span>
            ))}
          </div>
          {errors.tools ? <p className="text-rose-700">{errors.tools}</p> : null}
        </div>

        <div className="flex justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="rounded border border-neutral-300 px-2.5 py-1.5 text-xs"
          >
            Cancel
          </button>
          <button
            disabled={busy}
            className="rounded bg-neutral-900 px-2.5 py-1.5 text-xs font-medium text-white disabled:opacity-50"
          >
            {busy ? "Registering…" : "Register"}
          </button>
        </div>
      </form>
    </div>
  );
}

function Field({
  label,
  name,
  error,
  textarea,
}: {
  label: string;
  name: string;
  error?: string;
  textarea?: boolean;
}) {
  return (
    <label className="block text-xs">
      <span className="font-medium text-neutral-700">{label}</span>
      {textarea ? (
        <textarea
          name={name}
          rows={2}
          className="mt-0.5 w-full rounded border border-neutral-300 px-2 py-1 text-sm"
        />
      ) : (
        <input
          name={name}
          className="mt-0.5 w-full rounded border border-neutral-300 px-2 py-1 text-sm"
        />
      )}
      {error ? <span className="text-rose-700">{error}</span> : null}
    </label>
  );
}
