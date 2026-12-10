import React, { useCallback, useEffect, useState } from "react";
import { Check, History, Plus, Send, Truck, X } from "lucide-react";
import { apiRequest } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { EmergencyRequest, InventoryItem, Vehicle, Warehouse } from "../types";
import { StatusBadge } from "../components/StatusBadge";
import { Modal } from "../components/Modal";

export function RequestsPage() {
  const { hasRole } = useAuth();
  const canCreate = hasRole("admin", "commander", "logistics");
  const canApprove = hasRole("admin", "commander");

  const [requests, setRequests] = useState<EmergencyRequest[]>([]);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [statusFilter, setStatusFilter] = useState("");
  const [error, setError] = useState<string | null>(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [historyReq, setHistoryReq] = useState<EmergencyRequest | null>(null);
  const [dispatchReq, setDispatchReq] = useState<EmergencyRequest | null>(null);

  const [form, setForm] = useState({
    incident_location: "",
    latitude: 18.6414,
    longitude: 72.8722,
    emergency_type: "flood",
    priority: "HIGH",
    required_supplies: "",
    quantity: 100,
    description: "",
    assigned_warehouse_id: 1,
  });

  const [dispatchForm, setDispatchForm] = useState({
    warehouse_id: 1,
    inventory_item_id: 1,
    vehicle_id: 1,
    note: "",
  });

  const load = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (statusFilter) params.set("status", statusFilter);
      const [reqs, whs, vehs, invs] = await Promise.all([
        apiRequest<EmergencyRequest[]>(`/api/requests?${params.toString()}`),
        apiRequest<Warehouse[]>("/api/inventory/warehouses"),
        apiRequest<Vehicle[]>("/api/vehicles"),
        apiRequest<InventoryItem[]>("/api/inventory"),
      ]);
      setRequests(reqs);
      setWarehouses(whs);
      setVehicles(vehs);
      setInventory(invs);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load requests");
    }
  }, [statusFilter]);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await apiRequest("/api/requests", { method: "POST", body: JSON.stringify(form) });
      setCreateOpen(false);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create request");
    }
  };

  const handleAction = async (id: number, action: "approve" | "reject" | "deliver", note?: string) => {
    setError(null);
    try {
      await apiRequest(`/api/requests/${id}/${action}`, {
        method: "POST",
        body: JSON.stringify({ note }),
      });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : `Failed to ${action} request`);
    }
  };

  const openDispatch = (req: EmergencyRequest) => {
    setDispatchReq(req);
    const availVeh = vehicles.find((v) => v.availability === "AVAILABLE");
    const matchingInv = inventory.find((i) => i.id === req.inventory_item_id) || inventory[0];
    setDispatchForm({
      warehouse_id: req.assigned_warehouse_id || warehouses[0]?.id || 1,
      inventory_item_id: matchingInv?.id || 1,
      vehicle_id: availVeh?.id || vehicles[0]?.id || 1,
      note: `Dispatched for ${req.request_code}`,
    });
  };

  const handleDispatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dispatchReq) return;
    setError(null);
    try {
      await apiRequest(`/api/requests/${dispatchReq.id}/dispatch`, {
        method: "POST",
        body: JSON.stringify(dispatchForm),
      });
      setDispatchReq(null);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Dispatch failed");
    }
  };

  const whMap = Object.fromEntries(warehouses.map((w) => [w.id, w.name]));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Emergency Requests</h1>
          <p className="text-sm text-slate-400">
            End-to-end relief request workflow: Pending → Under Review → Approved → Dispatched → Delivered
          </p>
        </div>
        {canCreate && (
          <button
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-500"
          >
            <Plus className="h-4 w-4" />
            <span>New Emergency Request</span>
          </button>
        )}
      </div>

      {error && (
        <div className="rounded-lg border border-red-500/40 bg-red-500/15 px-4 py-2 text-sm text-red-300">
          {error}
        </div>
      )}

      <div className="glass-card flex flex-wrap items-center gap-3 rounded-xl p-4">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
          Status Filter:
        </span>
        {["", "Pending", "Under Review", "Approved", "Dispatched", "Delivered", "Rejected"].map((st) => (
          <button
            key={st || "ALL"}
            onClick={() => setStatusFilter(st)}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
              statusFilter === st
                ? "bg-blue-600 text-white"
                : "bg-[#080F1E] text-slate-300 hover:bg-slate-800"
            }`}
          >
            {st || "All"}
          </button>
        ))}
      </div>

      <div className="space-y-4">
        {requests.map((req) => (
          <div key={req.id} className="glass-card rounded-xl p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="font-mono text-sm font-bold text-blue-400">
                  {req.request_code}
                </span>
                <StatusBadge value={req.priority} />
                <StatusBadge value={req.status} />
                <span className="text-xs uppercase text-slate-400">
                  • {req.emergency_type.replace("_", " ")}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => setHistoryReq(req)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-700 px-2.5 py-1.5 text-xs text-slate-300 hover:border-blue-500/40"
                >
                  <History className="h-3.5 w-3.5" />
                  <span>History</span>
                </button>

                {canApprove && (req.status === "Pending" || req.status === "Under Review") && (
                  <>
                    <button
                      onClick={() => handleAction(req.id, "approve", "Approved by Command")}
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500"
                    >
                      <Check className="h-3.5 w-3.5" />
                      <span>Approve</span>
                    </button>
                    <button
                      onClick={() => handleAction(req.id, "reject", "Rejected by Command")}
                      className="inline-flex items-center gap-1 rounded-lg border border-red-500/40 bg-red-500/15 px-3 py-1.5 text-xs font-semibold text-red-300 hover:bg-red-500/25"
                    >
                      <X className="h-3.5 w-3.5" />
                      <span>Reject</span>
                    </button>
                  </>
                )}

                {canCreate && req.status === "Approved" && (
                  <button
                    onClick={() => openDispatch(req)}
                    className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-500"
                  >
                    <Send className="h-3.5 w-3.5" />
                    <span>Assign & Dispatch</span>
                  </button>
                )}

                {canCreate && req.status === "Dispatched" && (
                  <button
                    onClick={() => handleAction(req.id, "deliver", "Confirmed delivery at site")}
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500"
                  >
                    <Truck className="h-3.5 w-3.5" />
                    <span>Mark Delivered</span>
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2 md:grid-cols-3 text-sm">
              <div>
                <span className="text-xs text-slate-400">Location:</span>
                <p className="font-medium text-white">{req.incident_location}</p>
              </div>
              <div>
                <span className="text-xs text-slate-400">Required Supplies:</span>
                <p className="font-medium text-white">
                  {req.quantity} × {req.required_supplies}
                </p>
              </div>
              <div>
                <span className="text-xs text-slate-400">Assigned Warehouse:</span>
                <p className="font-medium text-slate-200">
                  {req.assigned_warehouse_id ? whMap[req.assigned_warehouse_id] || "Assigned" : "Unassigned"}
                </p>
              </div>
            </div>
            <p className="text-xs text-slate-300">{req.description}</p>
          </div>
        ))}
      </div>

      {/* Create Request Modal */}
      <Modal open={createOpen} title="Create Emergency Supply Request" onClose={() => setCreateOpen(false)}>
        <form onSubmit={handleCreate} className="space-y-3">
          <div>
            <label className="text-xs text-slate-400">Incident Location</label>
            <input
              required
              value={form.incident_location}
              onChange={(e) => setForm({ ...form, incident_location: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-[#080F1E] px-3 py-2 text-sm text-white"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-slate-400">Emergency Type</label>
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
              <label className="text-xs text-slate-400">Priority</label>
              <select
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-[#080F1E] px-3 py-2 text-sm text-white"
              >
                <option value="CRITICAL">CRITICAL</option>
                <option value="HIGH">HIGH</option>
                <option value="MEDIUM">MEDIUM</option>
                <option value="LOW">LOW</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-slate-400">Required Supplies</label>
              <input
                required
                value={form.required_supplies}
                onChange={(e) => setForm({ ...form, required_supplies: e.target.value })}
                placeholder="e.g. Potable Water Jerrycans"
                className="mt-1 w-full rounded-lg border border-slate-700 bg-[#080F1E] px-3 py-2 text-sm text-white"
              />
            </div>
            <div>
              <label className="text-xs text-slate-400">Quantity</label>
              <input
                type="number"
                min={1}
                required
                value={form.quantity}
                onChange={(e) => setForm({ ...form, quantity: parseInt(e.target.value, 10) || 1 })}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-[#080F1E] px-3 py-2 text-sm text-white"
              />
            </div>
          </div>
          <div>
            <label className="text-xs text-slate-400">Preferred Warehouse</label>
            <select
              value={form.assigned_warehouse_id}
              onChange={(e) => setForm({ ...form, assigned_warehouse_id: parseInt(e.target.value, 10) })}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-[#080F1E] px-3 py-2 text-sm text-white"
            >
              {warehouses.map((w) => (
                <option key={w.id} value={w.id}>{w.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs text-slate-400">Description</label>
            <textarea
              required
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-[#080F1E] px-3 py-2 text-sm text-white"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setCreateOpen(false)} className="rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-300">Cancel</button>
            <button type="submit" className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white">Submit Request</button>
          </div>
        </form>
      </Modal>

      {/* Dispatch Modal */}
      <Modal open={Boolean(dispatchReq)} title={`Assign & Dispatch ${dispatchReq?.request_code}`} onClose={() => setDispatchReq(null)}>
        <form onSubmit={handleDispatch} className="space-y-3">
          <div>
            <label className="text-xs text-slate-400">Inventory SKU to Deduct ({dispatchReq?.quantity} units)</label>
            <select
              value={dispatchForm.inventory_item_id}
              onChange={(e) => setDispatchForm({ ...dispatchForm, inventory_item_id: parseInt(e.target.value, 10) })}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-[#080F1E] px-3 py-2 text-sm text-white"
            >
              {inventory.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.product_id}: {i.product_name} ({i.available_quantity} avail)
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs text-slate-400">Assign Vehicle</label>
            <select
              value={dispatchForm.vehicle_id}
              onChange={(e) => setDispatchForm({ ...dispatchForm, vehicle_id: parseInt(e.target.value, 10) })}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-[#080F1E] px-3 py-2 text-sm text-white"
            >
              {vehicles.filter((v) => v.availability !== "MAINTENANCE").map((v) => (
                <option key={v.id} value={v.id}>
                  {v.vehicle_code} — {v.vehicle_type} ({v.availability})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs text-slate-400">Dispatch Note</label>
            <input
              value={dispatchForm.note}
              onChange={(e) => setDispatchForm({ ...dispatchForm, note: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-[#080F1E] px-3 py-2 text-sm text-white"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setDispatchReq(null)} className="rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-300">Cancel</button>
            <button type="submit" className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white">Confirm Dispatch</button>
          </div>
        </form>
      </Modal>

      {/* History Modal */}
      <Modal open={Boolean(historyReq)} title={`Request Audit History: ${historyReq?.request_code}`} onClose={() => setHistoryReq(null)}>
        <div className="space-y-2">
          {(historyReq?.history || []).map((h, i) => (
            <div key={i} className="rounded-lg border border-slate-700/60 bg-[#080F1E] p-3 text-xs">
              <div className="flex justify-between font-semibold text-blue-400">
                <span>{h.action}</span>
                <span className="font-mono text-slate-400">{new Date(h.timestamp).toLocaleString()}</span>
              </div>
              <p className="mt-1 text-slate-300">Actor: {h.actor}</p>
              {h.note && <p className="mt-0.5 text-slate-400">{h.note}</p>}
            </div>
          ))}
        </div>
      </Modal>
    </div>
  );
}
