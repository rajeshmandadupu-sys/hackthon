import { useCallback, useEffect, useState } from "react";
import { Download, RefreshCw } from "lucide-react";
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

interface AnalyticsReport {
  incident_severity: Array<{ severity: string; count: number }>;
  affected_population_by_type: Array<{ type: string; population: number }>;
  warehouse_performance: Array<{
    warehouse: string;
    code: string;
    city: string;
    capacity: number;
    available_units: number;
    required_units: number;
    shortages: number;
    utilization_pct: number;
  }>;
  request_fulfillment_by_priority: Array<{
    priority: string;
    total: number;
    delivered: number;
    dispatched: number;
    pending: number;
  }>;
  fleet_by_type: Array<{
    type: string;
    available: number;
    in_transit: number;
    maintenance: number;
  }>;
  road_network_health: Array<{ status: string; count: number }>;
  human_approvals: Array<{ status: string; count: number }>;
  audit_trail: Array<{
    id: number;
    actor_email: string;
    actor_role: string;
    action: string;
    target: string;
    details?: string;
    timestamp: string;
  }>;
}

const COLORS = ["#EF4444", "#F97316", "#3B82F6", "#22C55E", "#A855F7"];

export function AnalyticsPage() {
  const [data, setData] = useState<AnalyticsReport | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await apiRequest<AnalyticsReport>("/api/analytics/reports");
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load analytics");
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleExportJson = () => {
    if (!data) return;
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `rescueai-analytics-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (error) {
    return <div className="glass-card rounded-xl p-6 text-red-300">{error}</div>;
  }
  if (!data) {
    return <div className="p-8 text-center text-slate-400">Compiling analytics reports...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Reports & Analytics</h1>
          <p className="text-sm text-slate-400">
            Operational readiness, warehouse stock fill rates, fleet deployment, and human governance audit
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            onClick={handleExportJson}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-500"
          >
            <Download className="h-4 w-4" />
            <span>Export JSON Report</span>
          </button>
          <button
            onClick={load}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-[#172338] px-3 py-2 text-sm text-slate-200"
          >
            <RefreshCw className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="glass-card rounded-xl p-5">
          <h2 className="mb-4 text-sm font-semibold uppercase tracking-wider text-slate-300">
            Affected Population by Emergency Type
          </h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.affected_population_by_type}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E2E4A" />
                <XAxis dataKey="type" stroke="#94A3B8" fontSize={12} />
                <YAxis stroke="#94A3B8" fontSize={12} />
                <Tooltip contentStyle={{ backgroundColor: "#111827", borderColor: "#3B82F6" }} />
                <Bar dataKey="population" name="Affected Citizens" fill="#EF4444" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass-card rounded-xl p-5">
          <h2 className="mb-4 text-sm font-semibold uppercase tracking-wider text-slate-300">
            Warehouse Stock vs Required Demand
          </h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.warehouse_performance}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E2E4A" />
                <XAxis dataKey="city" stroke="#94A3B8" fontSize={12} />
                <YAxis stroke="#94A3B8" fontSize={12} />
                <Tooltip contentStyle={{ backgroundColor: "#111827", borderColor: "#3B82F6" }} />
                <Legend />
                <Bar dataKey="available_units" name="Available" fill="#3B82F6" radius={[4, 4, 0, 0]} />
                <Bar dataKey="required_units" name="Required" fill="#F97316" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass-card rounded-xl p-5">
          <h2 className="mb-4 text-sm font-semibold uppercase tracking-wider text-slate-300">
            Request Fulfillment by Priority
          </h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.request_fulfillment_by_priority}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E2E4A" />
                <XAxis dataKey="priority" stroke="#94A3B8" fontSize={12} />
                <YAxis stroke="#94A3B8" fontSize={12} allowDecimals={false} />
                <Tooltip contentStyle={{ backgroundColor: "#111827", borderColor: "#3B82F6" }} />
                <Legend />
                <Bar dataKey="pending" name="Pending/Approved" fill="#F97316" />
                <Bar dataKey="dispatched" name="Dispatched" fill="#3B82F6" />
                <Bar dataKey="delivered" name="Delivered" fill="#22C55E" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass-card rounded-xl p-5">
          <h2 className="mb-4 text-sm font-semibold uppercase tracking-wider text-slate-300">
            Road Network Health & Human Approvals
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={data.road_network_health} dataKey="count" nameKey="status" cx="50%" cy="50%" outerRadius={68} label>
                  {data.road_network_health.map((_, idx) => (
                    <Cell key={idx} fill={COLORS[idx % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ backgroundColor: "#111827", borderColor: "#3B82F6" }} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={data.human_approvals} dataKey="count" nameKey="status" cx="50%" cy="50%" outerRadius={68} label>
                  {data.human_approvals.map((_, idx) => (
                    <Cell key={idx} fill={COLORS[(idx + 2) % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ backgroundColor: "#111827", borderColor: "#3B82F6" }} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Audit Trail */}
      <div className="glass-card rounded-xl p-5">
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-slate-300">
          System Governance & Audit Trail
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-700/70 text-slate-400 uppercase">
              <tr>
                <th className="py-2 px-3">Timestamp</th>
                <th className="py-2 px-3">Actor</th>
                <th className="py-2 px-3">Role</th>
                <th className="py-2 px-3">Action</th>
                <th className="py-2 px-3">Target</th>
                <th className="py-2 px-3">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {data.audit_trail.map((log) => (
                <tr key={log.id}>
                  <td className="py-2 px-3 font-mono text-slate-400">{new Date(log.timestamp).toLocaleString()}</td>
                  <td className="py-2 px-3 text-slate-200">{log.actor_email}</td>
                  <td className="py-2 px-3 uppercase text-blue-400">{log.actor_role}</td>
                  <td className="py-2 px-3 font-mono font-semibold text-white">{log.action}</td>
                  <td className="py-2 px-3 text-slate-300">{log.target}</td>
                  <td className="py-2 px-3 text-slate-400">{log.details}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
