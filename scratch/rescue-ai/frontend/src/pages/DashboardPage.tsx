import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  ClipboardList,
  CloudLightning,
  Flame,
  Package,
  RefreshCw,
  ShieldAlert,
  Truck,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { apiRequest } from "../lib/api";
import { StatCard } from "../components/StatCard";
import { StatusBadge } from "../components/StatusBadge";

interface DashboardSummary {
  kpis: {
    active_emergencies: number;
    available_vehicles: number;
    total_vehicles: number;
    total_inventory: number;
    pending_requests: number;
    completed_deliveries: number;
    active_weather_alerts: number;
    critical_incidents: number;
    pending_approvals: number;
  };
  charts: {
    emergency_activity: Array<{ name: string; active: number; contained: number; resolved: number }>;
    supply_distribution: Array<{ category: string; available: number; required: number }>;
    vehicle_utilization: Array<{ status: string; count: number }>;
    delivery_completion: Array<{ stage: string; count: number }>;
  };
  recent_emergencies: Array<{
    id: number;
    code: string;
    title: string;
    emergency_type: string;
    severity: string;
    status: string;
    location_name: string;
    affected_population: number;
    is_simulated: boolean;
    reported_at: string;
  }>;
  priority_alerts: Array<{
    id: string;
    level: string;
    category: string;
    message: string;
    timestamp: string;
  }>;
  recent_agent_activity: Array<{
    id: number;
    run_code: string;
    sender_agent: string;
    recipient_agent: string;
    message_type: string;
    content: string;
    timestamp: string;
  }>;
}

const PIE_COLORS = ["#22C55E", "#3B82F6", "#F97316", "#EF4444", "#94A3B8"];

export function DashboardPage() {
  const [data, setData] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest<DashboardSummary>("/api/dashboard/summary");
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load dashboard");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading && !data) {
    return <div className="p-8 text-center text-slate-400">Loading command telemetry...</div>;
  }

  if (error || !data) {
    return (
      <div className="glass-card rounded-xl p-6 text-red-300">
        {error || "Unable to load dashboard"}
      </div>
    );
  }

  const { kpis, charts } = data;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Operations Overview</h1>
          <p className="text-sm text-slate-400">
            Real-time backend metrics across active disasters, fleet, inventory, and AI swarm approvals
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link
            to="/ai-command"
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-500 transition-colors"
          >
            <Bot className="h-4 w-4" />
            <span>Open AI Command Center</span>
          </Link>
          <button
            onClick={load}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-[#172338] px-3 py-2 text-sm text-slate-200 hover:border-blue-500/50"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* 7 Required KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Active Emergencies"
          value={kpis.active_emergencies}
          subtitle={`${kpis.critical_incidents} CRITICAL incidents`}
          icon={AlertTriangle}
          accent="red"
        />
        <StatCard
          title="Critical Incidents"
          value={kpis.critical_incidents}
          subtitle={`${kpis.pending_approvals} pending human approvals`}
          icon={Flame}
          accent="red"
        />
        <StatCard
          title="Available Relief Vehicles"
          value={`${kpis.available_vehicles} / ${kpis.total_vehicles}`}
          subtitle="Simulated GPS telemetry active"
          icon={Truck}
          accent="blue"
        />
        <StatCard
          title="Total Inventory Units"
          value={kpis.total_inventory.toLocaleString()}
          subtitle="Across 4 regional depots"
          icon={Package}
          accent="blue"
        />
        <StatCard
          title="Pending Requests"
          value={kpis.pending_requests}
          subtitle="Awaiting review or dispatch"
          icon={ClipboardList}
          accent="orange"
        />
        <StatCard
          title="Completed Deliveries"
          value={kpis.completed_deliveries}
          subtitle="Verified shelter drop-offs"
          icon={CheckCircle2}
          accent="green"
        />
        <StatCard
          title="Active Weather Alerts"
          value={kpis.active_weather_alerts}
          subtitle="Simulated & optional live feed"
          icon={CloudLightning}
          accent="orange"
        />
        <StatCard
          title="Human Approval Queue"
          value={kpis.pending_approvals}
          subtitle="Mandatory command sign-off"
          icon={ShieldAlert}
          accent={kpis.pending_approvals > 0 ? "orange" : "green"}
        />
      </div>

      {/* 4 Required Charts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="glass-card rounded-xl p-5">
          <h2 className="mb-4 text-sm font-semibold uppercase tracking-wider text-slate-300">
            Emergency Activity by Type
          </h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.emergency_activity}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E2E4A" />
                <XAxis dataKey="name" stroke="#94A3B8" fontSize={12} />
                <YAxis stroke="#94A3B8" fontSize={12} allowDecimals={false} />
                <Tooltip contentStyle={{ backgroundColor: "#111827", borderColor: "#3B82F6" }} />
                <Legend />
                <Bar dataKey="active" name="Active" fill="#EF4444" radius={[4, 4, 0, 0]} />
                <Bar dataKey="contained" name="Contained" fill="#F97316" radius={[4, 4, 0, 0]} />
                <Bar dataKey="resolved" name="Resolved" fill="#22C55E" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass-card rounded-xl p-5">
          <h2 className="mb-4 text-sm font-semibold uppercase tracking-wider text-slate-300">
            Supply Distribution (Available vs Required)
          </h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.supply_distribution}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E2E4A" />
                <XAxis dataKey="category" stroke="#94A3B8" fontSize={11} />
                <YAxis stroke="#94A3B8" fontSize={12} />
                <Tooltip contentStyle={{ backgroundColor: "#111827", borderColor: "#3B82F6" }} />
                <Legend />
                <Bar dataKey="available" name="Available" fill="#3B82F6" radius={[4, 4, 0, 0]} />
                <Bar dataKey="required" name="Required" fill="#F97316" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass-card rounded-xl p-5">
          <h2 className="mb-4 text-sm font-semibold uppercase tracking-wider text-slate-300">
            Vehicle Utilization
          </h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={charts.vehicle_utilization}
                  dataKey="count"
                  nameKey="status"
                  cx="50%"
                  cy="50%"
                  innerRadius={52}
                  outerRadius={88}
                  paddingAngle={4}
                  label
                >
                  {charts.vehicle_utilization.map((_, idx) => (
                    <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ backgroundColor: "#111827", borderColor: "#3B82F6" }} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass-card rounded-xl p-5">
          <h2 className="mb-4 text-sm font-semibold uppercase tracking-wider text-slate-300">
            Delivery Completion Pipeline
          </h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.delivery_completion}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E2E4A" />
                <XAxis dataKey="stage" stroke="#94A3B8" fontSize={12} />
                <YAxis stroke="#94A3B8" fontSize={12} allowDecimals={false} />
                <Tooltip contentStyle={{ backgroundColor: "#111827", borderColor: "#3B82F6" }} />
                <Bar dataKey="count" name="Requests" fill="#38BDF8" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Bottom 3 Operational Panels */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        {/* Recent Emergency Reports */}
        <div className="glass-card rounded-xl p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-300">
              Recent Emergency Reports
            </h2>
            <Link to="/emergencies" className="text-xs text-blue-400 hover:underline">
              View all
            </Link>
          </div>
          <div className="space-y-3">
            {data.recent_emergencies.map((inc) => (
              <div
                key={inc.id}
                className="rounded-lg border border-slate-700/60 bg-[#080F1E]/60 p-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-semibold text-blue-400">
                    {inc.code}
                  </span>
                  <StatusBadge value={inc.severity} pulse={inc.severity === "CRITICAL"} />
                </div>
                <p className="mt-1 text-sm font-medium text-white">{inc.title}</p>
                <p className="mt-0.5 text-xs text-slate-400">
                  {inc.location_name} • ~{inc.affected_population.toLocaleString()} affected
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Priority Alerts */}
        <div className="glass-card rounded-xl p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-300">
              Priority Alerts
            </h2>
            <Link to="/ai-command" className="text-xs text-blue-400 hover:underline">
              Review queue
            </Link>
          </div>
          <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
            {data.priority_alerts.map((al) => (
              <div
                key={al.id}
                className="rounded-lg border border-slate-700/60 bg-[#080F1E]/60 p-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    {al.category}
                  </span>
                  <StatusBadge value={al.level} />
                </div>
                <p className="mt-1 text-xs text-slate-200">{al.message}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Agent Activity */}
        <div className="glass-card rounded-xl p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-300">
              Recent Agent Activity
            </h2>
            <Link to="/ai-command" className="text-xs text-blue-400 hover:underline">
              Swarm log
            </Link>
          </div>
          <div className="space-y-2.5">
            {data.recent_agent_activity.map((act) => (
              <div
                key={act.id}
                className="rounded-lg border border-slate-700/60 bg-[#080F1E]/60 p-3"
              >
                <div className="flex items-center justify-between text-[11px] text-blue-400 font-medium">
                  <span>
                    {act.sender_agent} → {act.recipient_agent}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-200">{act.content}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
