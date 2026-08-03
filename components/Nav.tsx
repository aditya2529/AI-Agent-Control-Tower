"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/", label: "Dashboard" },
  { href: "/agents", label: "Agents" },
  { href: "/audit", label: "Audit Log" },
  { href: "/approvals", label: "Approvals" },
  { href: "/policies", label: "Policies" },
];

export default function Nav() {
  const pathname = usePathname();
  return (
    <nav className="w-44 shrink-0 border-r border-neutral-200 bg-white p-2">
      <ul className="space-y-0.5">
        {LINKS.map((l) => {
          const active = l.href === "/" ? pathname === "/" : pathname.startsWith(l.href);
          return (
            <li key={l.href}>
              <Link
                href={l.href}
                className={`block rounded px-2 py-1.5 text-sm ${
                  active
                    ? "bg-neutral-900 font-medium text-white"
                    : "text-neutral-700 hover:bg-neutral-100"
                }`}
              >
                {l.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
