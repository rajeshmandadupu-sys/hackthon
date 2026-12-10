import React, { useCallback, useEffect, useState } from "react";
import { Plus, Shield, Trash2, UserCheck } from "lucide-react";
import { apiRequest } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { User, UserRole } from "../types";
import { Modal } from "../components/Modal";

export function UsersPage() {
  const { user: currentUser, hasRole } = useAuth();
  const isAdmin = hasRole("admin");
  const canView = hasRole("admin", "commander");

  const [users, setUsers] = useState<User[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [form, setForm] = useState({
    full_name: "",
    email: "",
    password: "",
    role: "logistics" as UserRole,
    department: "Supply Chain",
  });

  const load = useCallback(async () => {
    if (!canView) return;
    try {
      const list = await apiRequest<User[]>("/api/users");
      setUsers(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load users");
    }
  }, [canView]);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await apiRequest("/api/users", { method: "POST", body: JSON.stringify(form) });
      setModalOpen(false);
      setForm({ full_name: "", email: "", password: "", role: "logistics", department: "Supply Chain" });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create user");
    }
  };

  const handleRoleChange = async (userId: number, role: UserRole) => {
    try {
      await apiRequest(`/api/users/${userId}`, {
        method: "PATCH",
        body: JSON.stringify({ role }),
      });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update role");
    }
  };

  const handleToggleActive = async (u: User) => {
    try {
      await apiRequest(`/api/users/${u.id}`, {
        method: "PATCH",
        body: JSON.stringify({ is_active: !u.is_active }),
      });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update status");
    }
  };

  const handleDelete = async (u: User) => {
    if (!window.confirm(`Delete user ${u.email}?`)) return;
    try {
      await apiRequest(`/api/users/${u.id}`, { method: "DELETE" });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete user");
    }
  };

  if (!canView) {
    return (
      <div className="glass-card rounded-xl p-6 text-amber-300">
        Role-Based Access Control: User Management requires Commander or Admin privileges.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">User Management</h1>
          <p className="text-sm text-slate-400">
            Role-based access control (Admin, Commander, Logistics, Viewer)
          </p>
        </div>
        {isAdmin && (
          <button
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-500"
          >
            <Plus className="h-4 w-4" />
            <span>Add Operator</span>
          </button>
        )}
      </div>

      {error && (
        <div className="rounded-lg border border-red-500/40 bg-red-500/15 px-4 py-2 text-sm text-red-300">
          {error}
        </div>
      )}

      <div className="glass-card overflow-x-auto rounded-xl">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-700/70 bg-[#111827]/70 text-xs uppercase tracking-wider text-slate-400">
            <tr>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Email</th>
              <th className="px-4 py-3">Department</th>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3">Status</th>
              {isAdmin && <th className="px-4 py-3 text-right">Actions</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/70">
            {users.map((u) => (
              <tr key={u.id}>
                <td className="px-4 py-3 font-medium text-white flex items-center gap-2">
                  <Shield className="h-4 w-4 text-blue-400" />
                  <span>{u.full_name}</span>
                </td>
                <td className="px-4 py-3 font-mono text-xs text-slate-300">{u.email}</td>
                <td className="px-4 py-3 text-slate-300">{u.department}</td>
                <td className="px-4 py-3">
                  {isAdmin && u.id !== currentUser?.id ? (
                    <select
                      value={u.role}
                      onChange={(e) => handleRoleChange(u.id, e.target.value as UserRole)}
                      className="rounded border border-slate-700 bg-[#080F1E] px-2 py-1 text-xs uppercase text-blue-300"
                    >
                      <option value="admin">admin</option>
                      <option value="commander">commander</option>
                      <option value="logistics">logistics</option>
                      <option value="viewer">viewer</option>
                    </select>
                  ) : (
                    <span className="rounded bg-blue-500/15 px-2.5 py-0.5 text-xs font-semibold uppercase text-blue-300">
                      {u.role}
                    </span>
                  )}
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      u.is_active
                        ? "bg-emerald-500/15 text-emerald-400"
                        : "bg-red-500/15 text-red-400"
                    }`}
                  >
                    {u.is_active ? "ACTIVE" : "DISABLED"}
                  </span>
                </td>
                {isAdmin && (
                  <td className="px-4 py-3 text-right">
                    {u.id !== currentUser?.id && (
                      <div className="inline-flex items-center gap-2">
                        <button
                          onClick={() => handleToggleActive(u)}
                          className="rounded border border-slate-700 px-2.5 py-1 text-xs text-slate-300 hover:border-blue-500/50"
                        >
                          <UserCheck className="inline h-3.5 w-3.5 mr-1" />
                          {u.is_active ? "Disable" : "Enable"}
                        </button>
                        <button
                          onClick={() => handleDelete(u)}
                          className="rounded border border-red-500/30 p-1.5 text-red-400 hover:bg-red-500/15"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal open={modalOpen} title="Add Command Operator" onClose={() => setModalOpen(false)}>
        <form onSubmit={handleCreate} className="space-y-3">
          <div>
            <label className="text-xs text-slate-400">Full Name</label>
            <input
              required
              value={form.full_name}
              onChange={(e) => setForm({ ...form, full_name: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-[#080F1E] px-3 py-2 text-sm text-white"
            />
          </div>
          <div>
            <label className="text-xs text-slate-400">Email</label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-[#080F1E] px-3 py-2 text-sm text-white"
            />
          </div>
          <div>
            <label className="text-xs text-slate-400">Initial Password (min 6 chars)</label>
            <input
              type="password"
              minLength={6}
              required
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-[#080F1E] px-3 py-2 text-sm text-white"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-slate-400">Role</label>
              <select
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value as UserRole })}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-[#080F1E] px-3 py-2 text-sm text-white"
              >
                <option value="admin">admin</option>
                <option value="commander">commander</option>
                <option value="logistics">logistics</option>
                <option value="viewer">viewer</option>
              </select>
            </div>
            <div>
              <label className="text-xs text-slate-400">Department</label>
              <input
                required
                value={form.department}
                onChange={(e) => setForm({ ...form, department: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-[#080F1E] px-3 py-2 text-sm text-white"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-300">Cancel</button>
            <button type="submit" className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white">Create Account</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
