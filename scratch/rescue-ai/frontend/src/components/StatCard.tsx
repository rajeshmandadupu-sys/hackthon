import { LucideIcon } from "lucide-react";

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  accent?: "blue" | "red" | "orange" | "green";
}

const ACCENTS = {
  blue: "text-blue-400 bg-blue-500/15 border-blue-500/30",
  red: "text-red-400 bg-red-500/15 border-red-500/30",
  orange: "text-orange-400 bg-orange-500/15 border-orange-500/30",
  green: "text-emerald-400 bg-emerald-500/15 border-emerald-500/30",
};

export function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  accent = "blue",
}: StatCardProps) {
  return (
    <div className="glass-card rounded-xl p-4 transition-all duration-200 hover:border-blue-500/40">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
            {title}
          </p>
          <p className="mt-2 text-2xl font-bold tracking-tight text-white">
            {value}
          </p>
          {subtitle && (
            <p className="mt-1 text-xs text-slate-400">{subtitle}</p>
          )}
        </div>
        <div className={`rounded-lg border p-2.5 ${ACCENTS[accent]}`}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </div>
  );
}
