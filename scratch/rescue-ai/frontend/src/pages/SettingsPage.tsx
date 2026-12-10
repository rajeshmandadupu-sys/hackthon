import React, { useCallback, useEffect, useState } from "react";
import { Cpu, Save, Sliders } from "lucide-react";
import { apiRequest } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { SystemSettingsData } from "../types";

export function SettingsPage() {
  const { hasRole } = useAuth();
  const canEdit = hasRole("admin", "commander");

  const [settings, setSettings] = useState<SystemSettingsData | null>(null);
  const [apiKeyInput, setApiKeyInput] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await apiRequest<SystemSettingsData>("/api/settings");
      setSettings(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load settings");
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    setSaving(true);
    setMessage(null);
    setError(null);
    try {
      const payload: Record<string, unknown> = {
        demo_mode: settings.demo_mode,
        llm_provider: settings.llm_provider,
        llm_model: settings.llm_model,
        llm_base_url: settings.llm_base_url,
        live_weather_enabled: settings.live_weather_enabled,
        low_stock_threshold_pct: settings.low_stock_threshold_pct,
        auto_telemetry_interval_sec: settings.auto_telemetry_interval_sec,
      };
      if (apiKeyInput.trim()) {
        payload.llm_api_key = apiKeyInput.trim();
      }
      const updated = await apiRequest<SystemSettingsData>("/api/settings", {
        method: "PUT",
        body: JSON.stringify(payload),
      });
      setSettings(updated);
      setApiKeyInput("");
      setMessage("System configuration saved.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save settings");
    } finally {
      setSaving(false);
    }
  };

  if (!settings) {
    return <div className="p-8 text-center text-slate-400">Loading system settings...</div>;
  }

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Settings</h1>
        <p className="text-sm text-slate-400">
          Configure AI LLM providers, rule-based fallback, live weather integration, and operational thresholds
        </p>
      </div>

      {message && (
        <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-4 py-2 text-sm text-emerald-300">
          {message}
        </div>
      )}
      {error && (
        <div className="rounded-lg border border-red-500/40 bg-red-500/15 px-4 py-2 text-sm text-red-300">
          {error}
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6">
        <div className="glass-card rounded-xl p-5 space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-700/60 pb-2">
            <Cpu className="h-4 w-4 text-blue-400" />
            <h2 className="text-base font-semibold text-white">AI Provider & Fallback Configuration</h2>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="text-xs text-slate-400">LLM Provider</label>
              <select
                disabled={!canEdit}
                value={settings.llm_provider}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    llm_provider: e.target.value as SystemSettingsData["llm_provider"],
                  })
                }
                className="mt-1 w-full rounded-lg border border-slate-700 bg-[#080F1E] px-3 py-2 text-sm text-white"
              >
                <option value="rule_based">Rule-Based Deterministic Fallback (No API Key)</option>
                <option value="openai_compatible">OpenAI-Compatible API</option>
                <option value="gemini">Google Gemini API</option>
              </select>
            </div>
            <div>
              <label className="text-xs text-slate-400">Model Identifier</label>
              <input
                disabled={!canEdit}
                value={settings.llm_model}
                onChange={(e) => setSettings({ ...settings, llm_model: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-[#080F1E] px-3 py-2 text-sm text-white"
              />
            </div>
          </div>

          <div>
            <label className="text-xs text-slate-400">OpenAI-Compatible Base URL</label>
            <input
              disabled={!canEdit}
              value={settings.llm_base_url}
              onChange={(e) => setSettings({ ...settings, llm_base_url: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-[#080F1E] px-3 py-2 text-sm text-white"
            />
          </div>

          <div>
            <label className="text-xs text-slate-400">
              API Key {settings.llm_api_key_configured ? `(Currently: ${settings.llm_api_key_masked})` : "(Not configured — uses rule-based fallback)"}
            </label>
            <input
              type="password"
              disabled={!canEdit}
              value={apiKeyInput}
              onChange={(e) => setApiKeyInput(e.target.value)}
              placeholder="Enter new API key to update..."
              className="mt-1 w-full rounded-lg border border-slate-700 bg-[#080F1E] px-3 py-2 text-sm text-white"
            />
          </div>
        </div>

        <div className="glass-card rounded-xl p-5 space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-700/60 pb-2">
            <Sliders className="h-4 w-4 text-blue-400" />
            <h2 className="text-base font-semibold text-white">Operational & Telemetry Settings</h2>
          </div>

          <label className="flex items-center justify-between rounded-lg border border-slate-700/60 bg-[#080F1E]/70 p-3 cursor-pointer">
            <div>
              <p className="text-sm font-medium text-white">Demonstration Mode</p>
              <p className="text-xs text-slate-400">Labels simulated incidents and GPS coordinates clearly</p>
            </div>
            <input
              type="checkbox"
              disabled={!canEdit}
              checked={settings.demo_mode}
              onChange={(e) => setSettings({ ...settings, demo_mode: e.target.checked })}
              className="h-4 w-4 rounded border-slate-600 text-blue-500"
            />
          </label>

          <label className="flex items-center justify-between rounded-lg border border-slate-700/60 bg-[#080F1E]/70 p-3 cursor-pointer">
            <div>
              <p className="text-sm font-medium text-white">Live Open-Meteo Weather Integration</p>
              <p className="text-xs text-slate-400">Fetch live weather telemetry during Weather Intelligence Agent runs</p>
            </div>
            <input
              type="checkbox"
              disabled={!canEdit}
              checked={settings.live_weather_enabled}
              onChange={(e) => setSettings({ ...settings, live_weather_enabled: e.target.checked })}
              className="h-4 w-4 rounded border-slate-600 text-blue-500"
            />
          </label>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="text-xs text-slate-400">Low Stock Warning Threshold (%)</label>
              <input
                type="number"
                min={5}
                max={90}
                disabled={!canEdit}
                value={settings.low_stock_threshold_pct}
                onChange={(e) =>
                  setSettings({ ...settings, low_stock_threshold_pct: parseInt(e.target.value, 10) || 30 })
                }
                className="mt-1 w-full rounded-lg border border-slate-700 bg-[#080F1E] px-3 py-2 text-sm text-white"
              />
            </div>
            <div>
              <label className="text-xs text-slate-400">Telemetry Refresh Interval (sec)</label>
              <input
                type="number"
                min={5}
                max={120}
                disabled={!canEdit}
                value={settings.auto_telemetry_interval_sec}
                onChange={(e) =>
                  setSettings({ ...settings, auto_telemetry_interval_sec: parseInt(e.target.value, 10) || 15 })
                }
                className="mt-1 w-full rounded-lg border border-slate-700 bg-[#080F1E] px-3 py-2 text-sm text-white"
              />
            </div>
          </div>
        </div>

        {canEdit && (
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            <span>{saving ? "Saving..." : "Save Configuration"}</span>
          </button>
        )}
      </form>
    </div>
  );
}
