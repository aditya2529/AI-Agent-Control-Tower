import type { ReactNode } from "react";
import type { Decision, RiskLevel } from "@/lib/domain/types";

/** Single source of truth for risk + decision styling. Do not inline these anywhere. */
export const RISK_CLASS: Record<RiskLevel, string> = {
  low: "bg-neutral-100 text-neutral-700 ring-neutral-300",
  medium: "bg-amber-50 text-amber-800 ring-amber-300",
  high: "bg-rose-50 text-rose-800 ring-rose-300",
};

export const DECISION_CLASS: Record<Decision, string> = {
  allowed: "bg-emerald-50 text-emerald-800 ring-emerald-300",
  denied: "bg-rose-50 text-rose-800 ring-rose-300",
  pending_approval: "bg-sky-50 text-sky-800 ring-sky-300",
  blocked_unregistered: "bg-neutral-900 text-white ring-neutral-900",
};

export const DECISION_LABEL: Record<Decision, string> = {
  allowed: "Allowed",
  denied: "Denied",
  pending_approval: "Pending approval",
  blocked_unregistered: "Blocked — unregistered",
};

export function Badge({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center rounded px-1.5 py-0.5 text-[11px] font-medium ring-1 ring-inset whitespace-nowrap ${className}`}
    >
      {children}
    </span>
  );
}

export function RiskBadge({ risk }: { risk: RiskLevel }) {
  return <Badge className={RISK_CLASS[risk]}>{risk} risk</Badge>;
}

export function DecisionBadge({
  decision,
  wouldHaveBeen,
}: {
  decision: Decision;
  wouldHaveBeen?: Decision | null;
}) {
  return (
    <span className="inline-flex items-center gap-1">
      <Badge className={DECISION_CLASS[decision]}>{DECISION_LABEL[decision]}</Badge>
      {wouldHaveBeen ? (
        <Badge className="border border-dashed border-neutral-400 bg-white text-neutral-600 ring-transparent">
          observed only — would have been {DECISION_LABEL[wouldHaveBeen].toLowerCase()}
        </Badge>
      ) : null}
    </span>
  );
}

export function Tile({
  label,
  value,
  hint,
  tone = "neutral",
}: {
  label: string;
  value: string | number;
  hint?: string;
  tone?: "neutral" | "good" | "bad";
}) {
  const toneClass =
    tone === "good" ? "text-emerald-700" : tone === "bad" ? "text-rose-700" : "text-neutral-900";
  return (
    <div className="rounded border border-neutral-200 bg-white p-3">
      <div className="text-[11px] font-medium tracking-wide text-neutral-500 uppercase">
        {label}
      </div>
      <div className={`tabular mt-1 text-2xl font-semibold ${toneClass}`}>{value}</div>
      {hint ? <div className="mt-0.5 text-[11px] text-neutral-500">{hint}</div> : null}
    </div>
  );
}

export function Panel({
  title,
  children,
  right,
}: {
  title: string;
  children: ReactNode;
  right?: ReactNode;
}) {
  return (
    <section className="rounded border border-neutral-200 bg-white">
      <header className="flex items-center justify-between border-b border-neutral-200 px-3 py-2">
        <h2 className="text-sm font-semibold text-neutral-800">{title}</h2>
        {right}
      </header>
      {children}
    </section>
  );
}

export function MockNote({ children }: { children: ReactNode }) {
  return (
    <p className="rounded border border-dashed border-neutral-400 bg-neutral-50 px-2 py-1.5 text-[11px] text-neutral-600">
      <span className="font-semibold">Mock — </span>
      {children}
    </p>
  );
}

export function relative(iso: string | null): string {
  if (!iso) return "never";
  const diff = Date.now() - new Date(iso).getTime();
  const min = Math.round(diff / 60000);
  if (min < 1) return "just now";
  if (min < 60) return `${min}m ago`;
  const hr = Math.round(min / 60);
  if (hr < 24) return `${hr}h ago`;
  return `${Math.round(hr / 24)}d ago`;
}
