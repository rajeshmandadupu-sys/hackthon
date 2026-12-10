import React, { useCallback, useEffect, useState } from "react";
import { CloudRain, Plus, ShieldAlert } from "lucide-react";
import { apiRequest } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { EmergencyIncident, WeatherAlert } from "../types";
import { StatusBadge } from "../components/StatusBadge";
import { Modal } from "../components/Modal";

export function EmergenciesPage() {
  const { hasRole } = useAuth();
  const canEdit = hasRole("admin", "commander", "logistics");
  const canResolve = hasRole("admin", "commander");

  const [incidents, setIncidents] = useState<EmergencyIncident[]>([]);
  const [weather, setWeather] = useState<WeatherAlert[]>([]);
  const [severityFilter, setSeverityFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [form, setForm] = useState({
    title: "",
    emergency_type: "flood",
    severity: "HIGH",
    location_name: "",
    latitude: 19.076,
    longitude: 72.8777,
    affected_population: 5000,
    description: "",
  });

  const load = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (severityFilter) params.set("severity", severityFilter);
      if (statusFilter) params.set("status", statusFilter);
      const [incData, wxData] = await Promise.all([
        apiRequest<EmergencyIncident[]>(`/api/emergencies?${params.toString()}`),
        apiRequest<WeatherAlert[]>("/api/emergencies/weather"),
      ]);
      setIncidents(incData);
      setWeather(wxData);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load emergencies");
    }
  }, [severityFilter, statusFilter]);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await apiRequest<EmergencyIncident>("/api/emergencies", {
        method: "POST",
        body: JSON.stringify({ ...form, is_simulated: true }),
      });
      setModalOpen(false);
      setForm({
        title: "",
        emergency_type: "flood",
        severity: "HIGH",
        location_name: "",
        latitude: 19.076,
        longitude: 72.8777,
        affected_population: 5000,
        description: "",
      });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to report incident");
    }
  };

  const handleStatusChange = async (id: number, status: string) => {
    try {
      await apiRequest(`/api/emergencies/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update status");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Emergency Monitoring</h1>
          <p className="text-sm text-slate-400">
            Active incident classification, severity assessment, and meteorological risk intelligence
          </p>
        </div>
        {canEdit && (
          <button
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-500 transition-colors"
          >
            <Plus className="h-4 w-4" />
            <span>Report Emergency Incident</span>
          </button>
        )}
      </div>

      {error && (
        <div className="rounded-lg border border-red-500/40 bg-red-500/15 px-4 py-2 text-sm text-red-300">
          {error}
        </div>
      )}

      {/* Filters */}
      <div className="glass-card flex flex-wrap items-center gap-3 rounded-xl p-4">
        <select
          value={severityFilter}
          onChange={(e) => setSeverityFilter(e.target.value)}
          className="rounded-lg border border-slate-700 bg-[#080F1E] px-3 py-2 text-sm text-white"
        >
          <option value="">All Severities</option>
          <option value="CRITICAL">CRITICAL</option>
          <option value="HIGH">HIGH</option>
          <option value="MEDIUM">MEDIUM</option>
          <option value="LOW">LOW</option>
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-slate-700 bg-[#080F1E] px-3 py-2 text-sm text-white"
        >
          <option value="">All Statuses</option>
          <option value="ACTIVE">ACTIVE</option>
          <option value="CONTAINED">CONTAINED</option>
          <option value="RESOLVED">RESOLVED</option>
        </select>
      </div>

      {/* Incidents Grid */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {incidents.map((inc) => (
          <div key={inc.id} className="glass-card rounded-xl p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-bold text-blue-400">
                  {inc.code}
                </span>
                <span className="rounded bg-slate-800 px-2 py-0.5 text-xs uppercase text-slate-300">
                  {inc.emergency_type.replace("_", " ")}
                </span>
                {inc.is_simulated && (
                  <span className="rounded bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
                    SIMULATED DEMO
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge value={inc.severity} pulse={inc.severity === "CRITICAL" && inc.status === "ACTIVE"} />
                <StatusBadge value={inc.status} />
              </div>
            </div>

            <h3 className="text-lg font-semibold text-white">{inc.title}</h3>
            <p className="text-xs text-slate-400">
              Location: <span className="text-slate-200">{inc.location_name}</span> ({inc.latitude.toFixed(3)}, {inc.longitude.toFixed(3)}) • Affected: <span className="text-slate-200">{inc.affected_population.toLocaleString()}</span>
            </p>
            <p className="text-sm text-slate-300">{inc.description}</p>

            {inc.ai_summary && (
              <div className="rounded-lg border border-blue-500/30 bg-blue-500/10 p-3 text-xs text-blue-200">
                <span className="font-semibold text-blue-400">AI Assessment ({inc.recommended_priority || "Triaged"}): </span>
                {inc.ai_summary}
              </div>
            )}

            {canResolve && (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {inc.status !== "CONTAINED" && (
                  <button
                    onClick={() => handleStatusChange(inc.id, "CONTAINED")}
                    className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-1.5 text-xs font-medium text-amber-300 hover:bg-amber-500/20"
                  >
                    Mark Contained
                  </button>
                )}
                {inc.status !== "RESOLVED" && (
                  <button
                    onClick={() => handleStatusChange(inc.id, "RESOLVED")}
                    className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-1.5 text-xs font-medium text-emerald-300 hover:bg-emerald-500/20"
                  >
                    Mark Resolved
                  </button>
                )}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Weather Intelligence Alerts */}
      <div className="glass-card rounded-xl p-5">
        <div className="mb-4 flex items-center gap-2">
          <CloudRain className="h-5 w-5 text-blue-400" />
          <h2 className="text-lg font-semibold text-white">
            Weather Intelligence Advisories
          </h2>
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {weather.map((wx) => (
            <div
              key={wx.id}
              className="rounded-xl border border-slate-700/70 bg-[#080F1E]/70 p-4 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs text-slate-400">
                  {wx.alert_code} • {wx.region}
                </span>
                <div className="flex items-center gap-2">
                  <span className="rounded border border-slate-600 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
                    {wx.is_live ? "LIVE API" : wx.data_source}
                  </span>
                  <StatusBadge value={wx.severity} />
                </div>
              </div>
              <h3 className="text-sm font-semibold text-white">{wx.alert_type}</h3>
              <p className="text-xs text-slate-300">{wx.description}</p>
              <div className="flex gap-4 text-xs font-mono text-slate-400">
                <span>Wind: {wx.wind_speed_kmh} km/h</span>
                <span>Rain: {wx.precipitation_mm} mm</span>
                <span>Temp: {wx.temperature_c}°C</span>
              </div>
              {wx.precautions.length > 0 && (
                <ul className="space-y-1 pt-1 text-xs text-orange-300">
                  {wx.precautions.map((p, idx) => (
                    <li key={idx} className="flex items-start gap-1.5">
                      <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      <span>{p}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Create Modal */}
      <Modal open={modalOpen} title="Report New Emergency Incident" onClose={() => setModalOpen(false)}>
        <form onSubmit={handleCreate} className="space-y-3">
          <div>
            <label className="text-xs text-slate-400">Incident Title</label>
            <input
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g. Flash Flood in Coastal Sector"
              className="mt-1 w-full rounded-lg border border-slate-700 bg-[#080F1E] px-3 py-2 text-sm text-white"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-slate-400">Type</label>
              <select
                value={form.emergency_type}
                onChange={(e) => setForm({ ...form, emergency_type: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-[#080F1E] px-3 py-2 text-sm text-white"
              >
                <option value="flood">Flood</option>
                <option value="earthquake">Earthquake</option>
                <option value="cyclone">Cyclone</option>
                <option value="fire">Fire</option>
                <option value="supply_disruption">Supply Disruption</option>
              </select>
            </div>
            <div>
              <label className="text-xs text-slate-400">Severity</label>
              <select
                value={form.severity}
                onChange={(e) => setForm({ ...form, severity: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-[#080F1E] px-3 py-2 text-sm text-white"
              >
                <option value="CRITICAL">CRITICAL</option>
                <option value="HIGH">HIGH</option>
                <option value="MEDIUM">MEDIUM</option>
                <option value="LOW">LOW</option>
              </select>
            </div>
          </div>
          <div>
            <label className="text-xs text-slate-400">Location Name</label>
            <input
              required
              value={form.location_name}
              onChange={(e) => setForm({ ...form, location_name: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-[#080F1E] px-3 py-2 text-sm text-white"
            />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="text-xs text-slate-400">Latitude</label>
              <input
                type="number"
                step="0.0001"
                required
                value={form.latitude}
                onChange={(e) => setForm({ ...form, latitude: parseFloat(e.target.value) })}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-[#080F1E] px-3 py-2 text-sm text-white"
              />
            </div>
            <div>
              <label className="text-xs text-slate-400">Longitude</label>
              <input
                type="number"
                step="0.0001"
                required
                value={form.longitude}
                onChange={(e) => setForm({ ...form, longitude: parseFloat(e.target.value) })}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-[#080F1E] px-3 py-2 text-sm text-white"
              />
            </div>
            <div>
              <label className="text-xs text-slate-400">Affected Pop.</label>
              <input
                type="number"
                min={0}
                required
                value={form.affected_population}
                onChange={(e) => setForm({ ...form, affected_population: parseInt(e.target.value, 10) || 0 })}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-[#080F1E] px-3 py-2 text-sm text-white"
              />
            </div>
          </div>
          <div>
            <label className="text-xs text-slate-400">Operational Description</label>
            <textarea
              required
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-[#080F1E] px-3 py-2 text-sm text-white"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-300"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-500"
            >
              Submit Incident
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
