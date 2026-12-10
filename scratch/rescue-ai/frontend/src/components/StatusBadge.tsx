interface StatusBadgeProps {
  value: string;
  pulse?: boolean;
}

const STYLE_MAP: Record<string, string> = {
  CRITICAL: "bg-red-500/15 text-red-400 border-red-500/40",
  CRITICAL_SHORTAGE: "bg-red-500/15 text-red-400 border-red-500/40",
  OUT_OF_STOCK: "bg-red-600/20 text-red-300 border-red-500/50",
  SEVERE: "bg-red-500/15 text-red-400 border-red-500/40",
  CLOSED: "bg-red-500/15 text-red-400 border-red-500/40",
  REJECTED: "bg-red-500/15 text-red-400 border-red-500/40",
  Rejected: "bg-red-500/15 text-red-400 border-red-500/40",
  ACTIVE: "bg-red-500/15 text-red-400 border-red-500/40",
  DELAYED: "bg-orange-500/15 text-orange-300 border-orange-500/40",

  HIGH: "bg-orange-500/15 text-orange-400 border-orange-500/40",
  LOW_STOCK: "bg-orange-500/15 text-orange-400 border-orange-500/40",
  MODERATE: "bg-orange-500/15 text-orange-400 border-orange-500/40",
  RESTRICTED: "bg-orange-500/15 text-orange-400 border-orange-500/40",
  CONGESTED: "bg-amber-500/15 text-amber-300 border-amber-500/40",
  UNVERIFIED: "bg-amber-500/20 text-amber-300 border-amber-500/50",
  PENDING_APPROVAL: "bg-amber-500/15 text-amber-300 border-amber-500/40",
  Pending: "bg-amber-500/15 text-amber-300 border-amber-500/40",
  "Under Review": "bg-sky-500/15 text-sky-300 border-sky-500/40",
  WARNING: "bg-orange-500/15 text-orange-400 border-orange-500/40",
  CONTAINED: "bg-amber-500/15 text-amber-300 border-amber-500/40",

  MEDIUM: "bg-blue-500/15 text-blue-300 border-blue-500/40",
  ADVISORY: "bg-blue-500/15 text-blue-300 border-blue-500/40",
  IN_TRANSIT: "bg-blue-500/15 text-blue-300 border-blue-500/40",
  EN_ROUTE: "bg-blue-500/15 text-blue-300 border-blue-500/40",
  Dispatched: "bg-blue-500/15 text-blue-300 border-blue-500/40",
  Approved: "bg-emerald-500/15 text-emerald-300 border-emerald-500/40",
  APPROVED: "bg-emerald-500/15 text-emerald-300 border-emerald-500/40",

  LOW: "bg-slate-500/20 text-slate-300 border-slate-500/40",
  IDLE: "bg-slate-500/20 text-slate-300 border-slate-500/40",
  MAINTENANCE: "bg-slate-500/20 text-slate-400 border-slate-600/40",

  OPTIMAL: "bg-emerald-500/15 text-emerald-400 border-emerald-500/40",
  AVAILABLE: "bg-emerald-500/15 text-emerald-400 border-emerald-500/40",
  OPEN: "bg-emerald-500/15 text-emerald-400 border-emerald-500/40",
  RESOLVED: "bg-emerald-500/15 text-emerald-400 border-emerald-500/40",
  Delivered: "bg-emerald-500/15 text-emerald-400 border-emerald-500/40",
  DELIVERED: "bg-emerald-500/15 text-emerald-400 border-emerald-500/40",
  COMPLETED: "bg-emerald-500/15 text-emerald-400 border-emerald-500/40",
  ONLINE: "bg-emerald-500/15 text-emerald-400 border-emerald-500/40",
};

export function StatusBadge({ value, pulse = false }: StatusBadgeProps) {
  const cls =
    STYLE_MAP[value] || "bg-slate-700/40 text-slate-300 border-slate-600/50";
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-wide uppercase ${cls}`}
    >
      {pulse && (
        <span className="h-1.5 w-1.5 rounded-full bg-current animate-pulse" />
      )}
      {value.replace(/_/g, " ")}
    </span>
  );
}
