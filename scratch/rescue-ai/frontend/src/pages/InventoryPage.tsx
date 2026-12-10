import React, { useCallback, useEffect, useState } from "react";
import { AlertTriangle, Edit2, PackageCheck, Plus, Search, Trash2 } from "lucide-react";
import { apiRequest } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { EmergencyRequest, InventoryItem, Warehouse } from "../types";
import { StatusBadge } from "../components/StatusBadge";
import { Modal } from "../components/Modal";

const CATEGORIES = [
  "Food",
  "Drinking water",
  "Medical supplies",
  "Emergency kits",
  "Clothing",
  "Rescue equipment",
] as const;

export function InventoryPage() {
  const { hasRole } = useAuth();
  const canEdit = hasRole("admin", "commander", "logistics");
  const canDelete = hasRole("admin", "commander");

  const [items, setItems] = useState<InventoryItem[]>([]);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [approvedRequests, setApprovedRequests] = useState<EmergencyRequest[]>([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [warehouseId, setWarehouseId] = useState("");
  const [lowStockOnly, setLowStockOnly] = useState(false);

  const [modalMode, setModalMode] = useState<"create" | "edit" | "allocate" | null>(null);
  const [selectedItem, setSelectedItem] = useState<InventoryItem | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [form, setForm] = useState({
    product_id: "",
    product_name: "",
    category: "Food" as InventoryItem["category"],
    available_quantity: 100,
    required_quantity: 100,
    unit: "units",
    warehouse_id: 1,
    expiry_date: "2028-01-01",
  });

  const [allocForm, setAllocForm] = useState({
    request_id: 0,
    quantity: 50,
  });

  const load = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (search) params.set("search", search);
      if (category) params.set("category", category);
      if (warehouseId) params.set("warehouse_id", warehouseId);
      if (lowStockOnly) params.set("low_stock_only", "true");

      const [invData, whData, reqData] = await Promise.all([
        apiRequest<InventoryItem[]>(`/api/inventory?${params.toString()}`),
        apiRequest<Warehouse[]>("/api/inventory/warehouses"),
        apiRequest<EmergencyRequest[]>("/api/requests?status=Approved"),
      ]);
      setItems(invData);
      setWarehouses(whData);
      setApprovedRequests(reqData);
      if (whData.length > 0 && form.warehouse_id === 1) {
        setForm((f) => ({ ...f, warehouse_id: whData[0].id }));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load inventory");
    }
  }, [search, category, warehouseId, lowStockOnly]);

  useEffect(() => {
    load();
  }, [load]);

  const openCreate = () => {
    setSelectedItem(null);
    setForm({
      product_id: `SUP-${Math.floor(200 + Math.random() * 799)}`,
      product_name: "",
      category: "Food",
      available_quantity: 200,
      required_quantity: 150,
      unit: "units",
      warehouse_id: warehouses[0]?.id || 1,
      expiry_date: "2028-06-30",
    });
    setModalMode("create");
  };

  const openEdit = (item: InventoryItem) => {
    setSelectedItem(item);
    setForm({
      product_id: item.product_id,
      product_name: item.product_name,
      category: item.category,
      available_quantity: item.available_quantity,
      required_quantity: item.required_quantity,
      unit: item.unit,
      warehouse_id: item.warehouse_id,
      expiry_date: item.expiry_date || "",
    });
    setModalMode("edit");
  };

  const openAllocate = (item: InventoryItem) => {
    setSelectedItem(item);
    setAllocForm({
      request_id: approvedRequests[0]?.id || 0,
      quantity: Math.min(50, item.available_quantity),
    });
    setModalMode("allocate");
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      if (modalMode === "create") {
        await apiRequest("/api/inventory", { method: "POST", body: JSON.stringify(form) });
      } else if (modalMode === "edit" && selectedItem) {
        await apiRequest(`/api/inventory/${selectedItem.id}`, {
          method: "PATCH",
          body: JSON.stringify({
            product_name: form.product_name,
            category: form.category,
            available_quantity: form.available_quantity,
            required_quantity: form.required_quantity,
            unit: form.unit,
            warehouse_id: form.warehouse_id,
            expiry_date: form.expiry_date,
          }),
        });
      }
      setModalMode(null);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed");
    }
  };

  const handleAllocate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedItem || !allocForm.request_id) return;
    setError(null);
    try {
      await apiRequest(`/api/inventory/${selectedItem.id}/allocate`, {
        method: "POST",
        body: JSON.stringify(allocForm),
      });
      setModalMode(null);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Allocation failed");
    }
  };

  const handleDelete = async (item: InventoryItem) => {
    if (!window.confirm(`Delete SKU ${item.product_id} (${item.product_name})?`)) return;
    setError(null);
    try {
      await apiRequest(`/api/inventory/${item.id}`, { method: "DELETE" });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Delete failed");
    }
  };

  const lowStockCount = items.filter((i) => i.stock_status !== "OPTIMAL").length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Supply Inventory</h1>
          <p className="text-sm text-slate-400">
            Multi-warehouse relief stock tracking with non-negative quantity enforcement
          </p>
        </div>
        {canEdit && (
          <button
            onClick={openCreate}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-500"
          >
            <Plus className="h-4 w-4" />
            <span>Add Supply SKU</span>
          </button>
        )}
      </div>

      {lowStockCount > 0 && (
        <div className="flex items-center gap-3 rounded-xl border border-orange-500/40 bg-orange-500/10 px-4 py-3 text-sm text-orange-200">
          <AlertTriangle className="h-5 w-5 text-orange-400 shrink-0" />
          <span>
            Low-stock detector flagged <b>{lowStockCount}</b> item(s) below required reserve thresholds.
          </span>
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-red-500/40 bg-red-500/15 px-4 py-2 text-sm text-red-300">
          {error}
        </div>
      )}

      {/* Search & Filters */}
      <div className="glass-card flex flex-wrap items-center gap-3 rounded-xl p-4">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by Product ID or name..."
            className="w-full rounded-lg border border-slate-700 bg-[#080F1E] py-2 pl-9 pr-3 text-sm text-white"
          />
        </div>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="rounded-lg border border-slate-700 bg-[#080F1E] px-3 py-2 text-sm text-white"
        >
          <option value="">All Categories</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        <select
          value={warehouseId}
          onChange={(e) => setWarehouseId(e.target.value)}
          className="rounded-lg border border-slate-700 bg-[#080F1E] px-3 py-2 text-sm text-white"
        >
          <option value="">All Warehouses</option>
          {warehouses.map((w) => (
            <option key={w.id} value={w.id}>{w.name}</option>
          ))}
        </select>
        <label className="inline-flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
          <input
            type="checkbox"
            checked={lowStockOnly}
            onChange={(e) => setLowStockOnly(e.target.checked)}
            className="rounded border-slate-600 bg-slate-900 text-blue-500"
          />
          <span>Low Stock Only</span>
        </label>
      </div>

      {/* Table */}
      <div className="glass-card overflow-x-auto rounded-xl">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-700/70 bg-[#111827]/70 text-xs uppercase tracking-wider text-slate-400">
            <tr>
              <th className="px-4 py-3">Product ID</th>
              <th className="px-4 py-3">Product Name</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Available</th>
              <th className="px-4 py-3">Required</th>
              <th className="px-4 py-3">Warehouse</th>
              <th className="px-4 py-3">Expiry</th>
              <th className="px-4 py-3">Status</th>
              {canEdit && <th className="px-4 py-3 text-right">Actions</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/70">
            {items.map((item) => (
              <tr key={item.id} className="hover:bg-slate-800/30">
                <td className="px-4 py-3 font-mono text-xs font-semibold text-blue-400">
                  {item.product_id}
                </td>
                <td className="px-4 py-3 font-medium text-white">{item.product_name}</td>
                <td className="px-4 py-3 text-slate-300">{item.category}</td>
                <td className="px-4 py-3 font-mono font-semibold text-white">
                  {item.available_quantity.toLocaleString()} {item.unit}
                </td>
                <td className="px-4 py-3 font-mono text-slate-400">
                  {item.required_quantity.toLocaleString()}
                </td>
                <td className="px-4 py-3 text-xs text-slate-300">{item.warehouse_name}</td>
                <td className="px-4 py-3 font-mono text-xs text-slate-400">
                  {item.expiry_date || "N/A"}
                </td>
                <td className="px-4 py-3">
                  <StatusBadge value={item.stock_status} />
                </td>
                {canEdit && (
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        onClick={() => openAllocate(item)}
                        disabled={item.available_quantity <= 0 || approvedRequests.length === 0}
                        title="Allocate to Approved Request"
                        className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-1.5 text-emerald-300 hover:bg-emerald-500/20 disabled:opacity-30"
                      >
                        <PackageCheck className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={() => openEdit(item)}
                        title="Edit SKU"
                        className="rounded-lg border border-slate-700 p-1.5 text-slate-300 hover:border-blue-500/50 hover:text-white"
                      >
                        <Edit2 className="h-3.5 w-3.5" />
                      </button>
                      {canDelete && (
                        <button
                          onClick={() => handleDelete(item)}
                          title="Delete SKU"
                          className="rounded-lg border border-red-500/30 p-1.5 text-red-400 hover:bg-red-500/15"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Create/Edit Modal */}
      <Modal
        open={modalMode === "create" || modalMode === "edit"}
        title={modalMode === "create" ? "Add Inventory SKU" : `Edit ${selectedItem?.product_id}`}
        onClose={() => setModalMode(null)}
      >
        <form onSubmit={handleSave} className="space-y-3">
          {modalMode === "create" && (
            <div>
              <label className="text-xs text-slate-400">Product ID</label>
              <input
                required
                value={form.product_id}
                onChange={(e) => setForm({ ...form, product_id: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-[#080F1E] px-3 py-2 text-sm text-white"
              />
            </div>
          )}
          <div>
            <label className="text-xs text-slate-400">Product Name</label>
            <input
              required
              value={form.product_name}
              onChange={(e) => setForm({ ...form, product_name: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-[#080F1E] px-3 py-2 text-sm text-white"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-slate-400">Category</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value as InventoryItem["category"] })}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-[#080F1E] px-3 py-2 text-sm text-white"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs text-slate-400">Warehouse</label>
              <select
                value={form.warehouse_id}
                onChange={(e) => setForm({ ...form, warehouse_id: parseInt(e.target.value, 10) })}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-[#080F1E] px-3 py-2 text-sm text-white"
              >
                {warehouses.map((w) => (
                  <option key={w.id} value={w.id}>{w.name}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="text-xs text-slate-400">Available Qty (≥ 0)</label>
              <input
                type="number"
                min={0}
                required
                value={form.available_quantity}
                onChange={(e) => setForm({ ...form, available_quantity: Math.max(0, parseInt(e.target.value, 10) || 0) })}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-[#080F1E] px-3 py-2 text-sm text-white"
              />
            </div>
            <div>
              <label className="text-xs text-slate-400">Required Qty</label>
              <input
                type="number"
                min={0}
                required
                value={form.required_quantity}
                onChange={(e) => setForm({ ...form, required_quantity: Math.max(0, parseInt(e.target.value, 10) || 0) })}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-[#080F1E] px-3 py-2 text-sm text-white"
              />
            </div>
            <div>
              <label className="text-xs text-slate-400">Unit</label>
              <input
                required
                value={form.unit}
                onChange={(e) => setForm({ ...form, unit: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-[#080F1E] px-3 py-2 text-sm text-white"
              />
            </div>
          </div>
          <div>
            <label className="text-xs text-slate-400">Expiry Date</label>
            <input
              type="date"
              value={form.expiry_date}
              onChange={(e) => setForm({ ...form, expiry_date: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-[#080F1E] px-3 py-2 text-sm text-white"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalMode(null)} className="rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-300">Cancel</button>
            <button type="submit" className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-500">Save Inventory</button>
          </div>
        </form>
      </Modal>

      {/* Allocate Modal */}
      <Modal
        open={modalMode === "allocate"}
        title={`Allocate ${selectedItem?.product_name}`}
        onClose={() => setModalMode(null)}
      >
        <form onSubmit={handleAllocate} className="space-y-3">
          <p className="text-xs text-slate-300">
            Available Stock: <b>{selectedItem?.available_quantity} {selectedItem?.unit}</b> (Negative quantities strictly blocked)
          </p>
          <div>
            <label className="text-xs text-slate-400">Approved Request</label>
            <select
              value={allocForm.request_id}
              onChange={(e) => setAllocForm({ ...allocForm, request_id: parseInt(e.target.value, 10) })}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-[#080F1E] px-3 py-2 text-sm text-white"
            >
              {approvedRequests.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.request_code} — {r.incident_location} ({r.quantity} req)
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs text-slate-400">Quantity to Allocate</label>
            <input
              type="number"
              min={1}
              max={selectedItem?.available_quantity || 1}
              required
              value={allocForm.quantity}
              onChange={(e) => setAllocForm({ ...allocForm, quantity: parseInt(e.target.value, 10) || 1 })}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-[#080F1E] px-3 py-2 text-sm text-white"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalMode(null)} className="rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-300">Cancel</button>
            <button type="submit" className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-500">Confirm Allocation</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
