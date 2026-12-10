import React, { useCallback, useEffect, useState } from "react";
import { MapPin, Navigation, Plus, Radio, Truck } from "lucide-react";
import { apiRequest } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { Vehicle } from "../types";
import { StatusBadge } from "../components/StatusBadge";
import { Modal } from "../components/Modal";

export function VehiclesPage() {
  const { hasRole } = useAuth();
  const canManage = hasRole("admin", "commander", "logistics");

  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [registerOpen, setRegisterOpen] = useState(false);
  const [assignVehicle, setAssignVehicle] = useState<Vehicle | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [regForm, setRegForm] = useState({
    vehicle_code: "",
    vehicle_type: "Relief Truck",
    operator_name: "",
    capacity_units: 1000,
    current_location: "Mumbai Central Relief Depot",
    latitude: 19.076,
    longitude: 72.8777,
  });

  const [assignForm, setAssignForm] = useState({
    destination: "Alibaug Coastal Evacuation Center",
    destination_lat: 18.6414,
    destination_lng: 72.8722,
  });

  const load = useCallback(async () => {
    try {
      const data = await apiRequest<Vehicle[]>("/api/vehicles");
      setVehicles(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load vehicles");
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await apiRequest("/api/vehicles", { method: "POST", body: JSON.stringify(regForm) });
      setRegisterOpen(false);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to register vehicle");
    }
  };

  const handleAssign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignVehicle) return;
    setError(null);
    try {
      await apiRequest(`/api/vehicles/${assignVehicle.id}/assign`, {
        method: "POST",
        body: JSON.stringify(assignForm),
      });
      setAssignVehicle(null);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to assign vehicle");
    }
  };

  const handleSimulateStep = async () => {
    setError(null);
    try {
      const updated = await apiRequest<Vehicle[]>("/api/vehicles/simulate-step", { method: "POST" });
      setVehicles(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Simulation step failed");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Vehicle Management</h1>
          <p className="text-sm text-slate-400">
            Relief fleet tracking & dispatch • Demonstration coordinates explicitly labeled SIMULATED GPS
          </p>
        </div>
        {canManage && (
          <div className="flex items-center gap-2.5">
            <button
              onClick={handleSimulateStep}
              className="inline-flex items-center gap-2 rounded-lg border border-blue-500/40 bg-blue-500/15 px-4 py-2 text-sm font-semibold text-blue-300 hover:bg-blue-500/25"
            >
              <Navigation className="h-4 w-4" />
              <span>Simulate Movement Step</span>
            </button>
            <button
              onClick={() => {
                setRegForm({
                  vehicle_code: `VEH-${Math.floor(10 + Math.random() * 89)}`,
                  vehicle_type: "Relief Truck",
                  operator_name: "",
                  capacity_units: 1000,
                  current_location: "Mumbai Central Relief Depot",
                  latitude: 19.076,
                  longitude: 72.8777,
                });
                setRegisterOpen(true);
              }}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-500"
            >
              <Plus className="h-4 w-4" />
              <span>Register Vehicle</span>
            </button>
          </div>
        )}
      </div>

      {error && (
        <div className="rounded-lg border border-red-500/40 bg-red-500/15 px-4 py-2 text-sm text-red-300">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {vehicles.map((v) => (
          <div key={v.id} className="glass-card rounded-xl p-5 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="rounded-lg bg-blue-500/15 p-2 text-blue-400">
                  <Truck className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-mono text-sm font-bold text-white">{v.vehicle_code}</h3>
                  <p className="text-xs text-slate-400">{v.vehicle_type}</p>
                </div>
              </div>
              <div className="flex flex-col items-end gap-1">
                <StatusBadge value={v.availability} />
                <StatusBadge value={v.delivery_status} />
              </div>
            </div>

            <div className="space-y-1 text-xs text-slate-300">
              <p>Operator: <span className="font-medium text-white">{v.operator_name}</span></p>
              <p>Capacity: <span className="font-mono text-white">{v.capacity_units} units</span></p>
              <p className="flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5 text-blue-400 shrink-0" />
                <span>{v.current_location}</span>
              </p>
              <p className="flex items-center gap-1.5 font-mono text-[11px] text-amber-300">
                <Radio className="h-3 w-3" />
                <span>
                  {v.is_simulated_gps ? "SIMULATED GPS:" : "GPS:"} {v.latitude.toFixed(4)}, {v.longitude.toFixed(4)}
                </span>
              </p>
              {v.assigned_destination && (
                <p className="text-blue-300">Destination: {v.assigned_destination}</p>
              )}
              <p className="text-[11px] text-slate-500">
                Updated: {new Date(v.last_updated).toLocaleString()}
              </p>
            </div>

            {canManage && v.availability !== "MAINTENANCE" && (
              <button
                onClick={() => setAssignVehicle(v)}
                className="w-full rounded-lg border border-slate-700 bg-[#080F1E] py-2 text-xs font-semibold text-slate-200 hover:border-blue-500/50 hover:text-white"
              >
                Assign / Redirect Destination
              </button>
            )}
          </div>
        ))}
      </div>

      <Modal open={registerOpen} title="Register Relief Vehicle" onClose={() => setRegisterOpen(false)}>
        <form onSubmit={handleRegister} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-slate-400">Vehicle ID</label>
              <input
                required
                value={regForm.vehicle_code}
                onChange={(e) => setRegForm({ ...regForm, vehicle_code: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-[#080F1E] px-3 py-2 text-sm text-white"
              />
            </div>
            <div>
              <label className="text-xs text-slate-400">Vehicle Type</label>
              <select
                value={regForm.vehicle_type}
                onChange={(e) => setRegForm({ ...regForm, vehicle_type: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-[#080F1E] px-3 py-2 text-sm text-white"
              >
                <option value="Relief Truck">Relief Truck</option>
                <option value="4x4 Rescue SUV">4x4 Rescue SUV</option>
                <option value="Medical Ambulance">Medical Ambulance</option>
                <option value="Refrigerated Van">Refrigerated Van</option>
                <option value="Cargo Helicopter">Cargo Helicopter</option>
                <option value="Rescue Boat">Rescue Boat</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-slate-400">Operator Name</label>
              <input
                required
                value={regForm.operator_name}
                onChange={(e) => setRegForm({ ...regForm, operator_name: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-[#080F1E] px-3 py-2 text-sm text-white"
              />
            </div>
            <div>
              <label className="text-xs text-slate-400">Capacity (units)</label>
              <input
                type="number"
                min={50}
                required
                value={regForm.capacity_units}
                onChange={(e) => setRegForm({ ...regForm, capacity_units: parseInt(e.target.value, 10) || 100 })}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-[#080F1E] px-3 py-2 text-sm text-white"
              />
            </div>
          </div>
          <div>
            <label className="text-xs text-slate-400">Current Staging Location</label>
            <input
              required
              value={regForm.current_location}
              onChange={(e) => setRegForm({ ...regForm, current_location: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-[#080F1E] px-3 py-2 text-sm text-white"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setRegisterOpen(false)} className="rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-300">Cancel</button>
            <button type="submit" className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white">Register Vehicle</button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(assignVehicle)} title={`Assign ${assignVehicle?.vehicle_code}`} onClose={() => setAssignVehicle(null)}>
        <form onSubmit={handleAssign} className="space-y-3">
          <div>
            <label className="text-xs text-slate-400">Destination Name</label>
            <input
              required
              value={assignForm.destination}
              onChange={(e) => setAssignForm({ ...assignForm, destination: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-[#080F1E] px-3 py-2 text-sm text-white"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-slate-400">Destination Latitude</label>
              <input
                type="number"
                step="0.0001"
                required
                value={assignForm.destination_lat}
                onChange={(e) => setAssignForm({ ...assignForm, destination_lat: parseFloat(e.target.value) })}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-[#080F1E] px-3 py-2 text-sm text-white"
              />
            </div>
            <div>
              <label className="text-xs text-slate-400">Destination Longitude</label>
              <input
                type="number"
                step="0.0001"
                required
                value={assignForm.destination_lng}
                onChange={(e) => setAssignForm({ ...assignForm, destination_lng: parseFloat(e.target.value) })}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-[#080F1E] px-3 py-2 text-sm text-white"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setAssignVehicle(null)} className="rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-300">Cancel</button>
            <button type="submit" className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white">Dispatch Vehicle</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
