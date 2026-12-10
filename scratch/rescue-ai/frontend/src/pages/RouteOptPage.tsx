import React, { useCallback, useEffect, useState } from "react";
import { AlertOctagon, CheckCircle2, Compass, ShieldAlert } from "lucide-react";
import { apiRequest } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { EmergencyIncident, RoadSegment, Warehouse } from "../types";
import { StatusBadge } from "../components/StatusBadge";

interface RouteCandidate {
  route_id: string;
  segment_code?: string;
  name: string;
  distance_km: number;
  estimated_duration_min: number;
  status: string;
  safety_verified: boolean;
  data_freshness: string;
  known_restrictions: string[];
  weather_advisory: string;
  recommended: boolean;
  explanation: string;
}

interface RouteOptimizeResult {
  warehouse: { id: number; name: string; city: string };
  destination: { name: string; lat: number; lng: number };
  vehicle_type: string;
  routes: RouteCandidate[];
  recommended_route_id: string | null;
  safety_verified: boolean;
  missing_or_stale_warnings: string[];
  weather_alerts_considered: number;
}

export function RouteOptPage() {
  const { hasRole } = useAuth();
  const canEditRoads = hasRole("admin", "commander", "logistics");

  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [incidents, setIncidents] = useState<EmergencyIncident[]>([]);
  const [segments, setSegments] = useState<RoadSegment[]>([]);
  const [result, setResult] = useState<RouteOptimizeResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [form, setForm] = useState({
    warehouse_id: 1,
    destination_name: "Alibaug & Raigad Coastal Belt",
    destination_lat: 18.6414,
    destination_lng: 72.8722,
    vehicle_type: "Relief Truck",
    avoid_unverified: true,
    include_weather_checks: true,
  });

  const load = useCallback(async () => {
    try {
      const [whs, incs, segs] = await Promise.all([
        apiRequest<Warehouse[]>("/api/inventory/warehouses"),
        apiRequest<EmergencyIncident[]>("/api/emergencies"),
        apiRequest<RoadSegment[]>("/api/routes/segments"),
      ]);
      setWarehouses(whs);
      setIncidents(incs);
      setSegments(segs);
      if (whs.length > 0) {
        setForm((prev) => ({ ...prev, warehouse_id: whs[0].id }));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load routing data");
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleOptimize = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest<RouteOptimizeResult>("/api/routes/optimize", {
        method: "POST",
        body: JSON.stringify(form),
      });
      setResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Route optimization failed");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyRoad = async (segId: number, status: RoadSegment["status"]) => {
    try {
      await apiRequest(`/api/routes/segments/${segId}`, {
        method: "PATCH",
        body: JSON.stringify({ status, mark_verified_now: status !== "UNVERIFIED" }),
      });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update road status");
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Route Optimization</h1>
        <p className="text-sm text-slate-400">
          Hazard-aware corridor evaluation • Unverified or stale roads are NEVER labeled safe
        </p>
      </div>

      {error && (
        <div className="rounded-lg border border-red-500/40 bg-red-500/15 px-4 py-2 text-sm text-red-300">
          {error}
        </div>
      )}

      {/* Inputs Form */}
      <form onSubmit={handleOptimize} className="glass-card rounded-xl p-5 space-y-4">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div>
            <label className="text-xs uppercase tracking-wider text-slate-400">Starting Warehouse</label>
            <select
              value={form.warehouse_id}
              onChange={(e) => setForm({ ...form, warehouse_id: parseInt(e.target.value, 10) })}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-[#080F1E] px-3 py-2 text-sm text-white"
            >
              {warehouses.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.code} — {w.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-xs uppercase tracking-wider text-slate-400">Destination Preset (Incident)</label>
            <select
              onChange={(e) => {
                const inc = incidents.find((i) => i.id === parseInt(e.target.value, 10));
                if (inc) {
                  setForm({
                    ...form,
                    destination_name: inc.location_name,
                    destination_lat: inc.latitude,
                    destination_lng: inc.longitude,
                  });
                }
              }}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-[#080F1E] px-3 py-2 text-sm text-white"
            >
              <option value="">Select incident or enter custom below</option>
              {incidents.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.code} — {i.location_name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-xs uppercase tracking-wider text-slate-400">Vehicle Type</label>
            <select
              value={form.vehicle_type}
              onChange={(e) => setForm({ ...form, vehicle_type: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-[#080F1E] px-3 py-2 text-sm text-white"
            >
              <option value="Relief Truck">Relief Truck</option>
              <option value="4x4 Rescue SUV">4x4 Rescue SUV</option>
              <option value="Medical Ambulance">Medical Ambulance</option>
              <option value="Cargo Helicopter">Cargo Helicopter</option>
              <option value="Rescue Boat">Rescue Boat</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div>
            <label className="text-xs text-slate-400">Destination Name</label>
            <input
              required
              value={form.destination_name}
              onChange={(e) => setForm({ ...form, destination_name: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-[#080F1E] px-3 py-2 text-sm text-white"
            />
          </div>
          <div>
            <label className="text-xs text-slate-400">Destination Latitude</label>
            <input
              type="number"
              step="0.0001"
              required
              value={form.destination_lat}
              onChange={(e) => setForm({ ...form, destination_lat: parseFloat(e.target.value) })}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-[#080F1E] px-3 py-2 text-sm text-white"
            />
          </div>
          <div>
            <label className="text-xs text-slate-400">Destination Longitude</label>
            <input
              type="number"
              step="0.0001"
              required
              value={form.destination_lng}
              onChange={(e) => setForm({ ...form, destination_lng: parseFloat(e.target.value) })}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-[#080F1E] px-3 py-2 text-sm text-white"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
          <div className="flex flex-wrap items-center gap-5 text-xs text-slate-200">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.avoid_unverified}
                onChange={(e) => setForm({ ...form, avoid_unverified: e.target.checked })}
                className="rounded border-slate-600 bg-slate-900 text-blue-500"
              />
              <span>Exclude Unverified/Stale Roads from Recommendation</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.include_weather_checks}
                onChange={(e) => setForm({ ...form, include_weather_checks: e.target.checked })}
                className="rounded border-slate-600 bg-slate-900 text-blue-500"
              />
              <span>Factor Active Weather Restrictions</span>
            </label>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-50"
          >
            <Compass className="h-4 w-4" />
            <span>{loading ? "Evaluating Corridors..." : "Evaluate & Optimize Routes"}</span>
          </button>
        </div>
      </form>

      {/* Evaluation Output */}
      {result && (
        <div className="space-y-4">
          {!result.safety_verified && (
            <div className="flex items-start gap-3 rounded-xl border border-red-500/40 bg-red-500/15 p-4 text-sm text-red-200">
              <AlertOctagon className="mt-0.5 h-5 w-5 text-red-400 shrink-0" />
              <div>
                <p className="font-bold">ROUTE SAFETY CANNOT BE VERIFIED</p>
                <p className="text-xs text-red-200/90 mt-0.5">
                  Missing, stale, or unverified road telemetry detected. RescueAI will not label unverified corridors as safe.
                </p>
              </div>
            </div>
          )}

          {result.missing_or_stale_warnings.length > 0 && (
            <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 space-y-1">
              <p className="text-xs font-bold uppercase tracking-wider text-amber-300">
                Data Freshness & Safety Warnings
              </p>
              {result.missing_or_stale_warnings.map((w, idx) => (
                <p key={idx} className="text-xs text-amber-200">• {w}</p>
              ))}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {result.routes.map((rt) => (
              <div
                key={rt.route_id}
                className={`glass-card rounded-xl p-5 space-y-3 border ${
                  rt.recommended
                    ? "border-emerald-500/60 ring-1 ring-emerald-500/30"
                    : "border-slate-700/60"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-mono text-xs text-blue-400">{rt.route_id}</span>
                    <h3 className="text-base font-bold text-white">{rt.name}</h3>
                  </div>
                  <div className="flex items-center gap-2">
                    {rt.recommended && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300">
                        <CheckCircle2 className="h-3 w-3" /> RECOMMENDED
                      </span>
                    )}
                    <StatusBadge value={rt.status} />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 rounded-lg bg-[#080F1E]/75 p-3 text-xs">
                  <div>
                    <span className="text-slate-400">Distance</span>
                    <p className="font-mono font-bold text-white">{rt.distance_km} km</p>
                  </div>
                  <div>
                    <span className="text-slate-400">Est. Duration</span>
                    <p className="font-mono font-bold text-white">
                      {rt.estimated_duration_min >= 999 ? "IMPASSABLE" : `${rt.estimated_duration_min} min`}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-400">Data Freshness</span>
                    <p className={`font-mono font-semibold ${rt.safety_verified ? "text-emerald-400" : "text-amber-300"}`}>
                      {rt.data_freshness}
                    </p>
                  </div>
                </div>

                <div className="space-y-1 text-xs">
                  <p className="text-slate-300"><b className="text-slate-400">Weather:</b> {rt.weather_advisory}</p>
                  <p className="text-slate-300"><b className="text-slate-400">Explanation:</b> {rt.explanation}</p>
                  <div className="pt-1">
                    <span className="text-slate-400 font-semibold">Known Restrictions:</span>
                    <ul className="mt-1 space-y-0.5 text-slate-300">
                      {rt.known_restrictions.map((r, i) => (
                        <li key={i}>• {r}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Road Network Telemetry Table */}
      <div className="glass-card rounded-xl p-5 space-y-3">
        <div className="flex items-center gap-2">
          <ShieldAlert className="h-4 w-4 text-blue-400" />
          <h2 className="text-base font-bold text-white">Monitored Road Network Segments</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-700/70 text-slate-400 uppercase">
              <tr>
                <th className="py-2.5 px-3">Code</th>
                <th className="py-2.5 px-3">Corridor</th>
                <th className="py-2.5 px-3">Dist / Base ETA</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3">Last Verified</th>
                <th className="py-2.5 px-3">Restriction Note</th>
                {canEditRoads && <th className="py-2.5 px-3 text-right">Update</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {segments.map((seg) => (
                <tr key={seg.id}>
                  <td className="py-2.5 px-3 font-mono font-semibold text-blue-400">{seg.segment_code}</td>
                  <td className="py-2.5 px-3 text-white font-medium">{seg.name}</td>
                  <td className="py-2.5 px-3 font-mono text-slate-300">{seg.distance_km} km • {seg.base_duration_min}m</td>
                  <td className="py-2.5 px-3"><StatusBadge value={seg.status} /></td>
                  <td className="py-2.5 px-3 font-mono text-slate-400">
                    {seg.last_verified_at ? new Date(seg.last_verified_at).toLocaleString() : "MISSING"}
                  </td>
                  <td className="py-2.5 px-3 text-slate-300 max-w-xs">{seg.restriction_note || "None"}</td>
                  {canEditRoads && (
                    <td className="py-2.5 px-3 text-right">
                      <select
                        value={seg.status}
                        onChange={(e) => handleVerifyRoad(seg.id, e.target.value as RoadSegment["status"])}
                        className="rounded border border-slate-700 bg-[#080F1E] px-2 py-1 text-xs text-white"
                      >
                        <option value="OPEN">OPEN</option>
                        <option value="CONGESTED">CONGESTED</option>
                        <option value="RESTRICTED">RESTRICTED</option>
                        <option value="CLOSED">CLOSED</option>
                        <option value="UNVERIFIED">UNVERIFIED</option>
                      </select>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
