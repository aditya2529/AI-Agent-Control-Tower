"use client";

import { useEffect, useState } from "react";

export const ROLE_KEY = "ct.role";
export const ROLES = [
  { id: "role_delivery_lead", name: "Delivery Lead" },
  { id: "role_platform", name: "Platform" },
  { id: "role_security", name: "Security" },
];

export function useRole(): string {
  const [role, setRole] = useState("role_platform");
  useEffect(() => {
    setRole(localStorage.getItem(ROLE_KEY) ?? "role_platform");
    const onChange = () => setRole(localStorage.getItem(ROLE_KEY) ?? "role_platform");
    window.addEventListener("ct-role-change", onChange);
    return () => window.removeEventListener("ct-role-change", onChange);
  }, []);
  return role;
}

export default function RoleSwitcher() {
  const [role, setRole] = useState("role_platform");
  useEffect(() => setRole(localStorage.getItem(ROLE_KEY) ?? "role_platform"), []);

  return (
    <label className="flex items-center gap-2 text-xs text-neutral-300">
      <span className="rounded border border-dashed border-neutral-500 px-1 py-0.5 text-[10px] text-neutral-400">
        mock auth
      </span>
      acting as
      <select
        value={role}
        onChange={(e) => {
          setRole(e.target.value);
          localStorage.setItem(ROLE_KEY, e.target.value);
          window.dispatchEvent(new Event("ct-role-change"));
        }}
        className="rounded border border-neutral-600 bg-neutral-800 px-1.5 py-0.5 text-xs text-white"
      >
        {ROLES.map((r) => (
          <option key={r.id} value={r.id}>
            {r.name}
          </option>
        ))}
      </select>
    </label>
  );
}
