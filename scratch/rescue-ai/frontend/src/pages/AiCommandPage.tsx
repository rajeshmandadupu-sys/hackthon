import { useCallback, useEffect, useState } from "react";
import {
  ArrowRight,
  Bot,
  CheckCircle2,
  Cpu,
  MessageSquare,
  Play,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { apiRequest } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { AgentMessage, AgentResult, ApprovalDecision } from "../types";
import { StatusBadge } from "../components/StatusBadge";

interface AgentsOverviewResponse {
  latest_run: {
    id: number;
    run_code: string;
    triggered_by: string;
    analysis_mode: string;
    status: string;
    summary: string;
    unified_plan: {
      executive_summary?: string;
      analysis_mode?: string;
      llm_note?: string | null;
      human_approval_required?: boolean;
      proposed_dispatches?: Array<{
        request_code: string;
        priority: string;
        destination: string;
        supply_plan: string;
        vehicle_plan: string;
        route_plan: string;
        route_safety_verified: boolean;
      }>;
      weather_precautions?: string[];
      route_safety_warnings?: string[];
    };
    agent_results: AgentResult[];
    created_at: string;
  } | null;
  messages: AgentMessage[];
  approvals: ApprovalDecision[];
}

const PIPELINE_STEPS = [
  { id: "emergency_agent", label: "Emergency Agent" },
  { id: "weather_agent", label: "Weather Agent" },
  { id: "supply_agent", label: "Supply Agent" },
  { id: "vehicle_agent", label: "Vehicle Agent" },
  { id: "route_agent", label: "Route Agent" },
  { id: "coordination_agent", label: "Coordination Agent" },
];

export function AiCommandPage() {
  const { hasRole } = useAuth();
  const canRunSwarm = hasRole("admin", "commander", "logistics");
  const canApprove = hasRole("admin", "commander");

  const [data, setData] = useState<AgentsOverviewResponse | null>(null);
  const [running, setRunning] = useState(false);
  const [activePipelineIdx, setActivePipelineIdx] = useState<number>(-1);
  const [forceLiveWeather, setForceLiveWeather] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [actionMsg, setActionMsg] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await apiRequest<AgentsOverviewResponse>("/api/agents/status");
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load AI Command Center");
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleRunAnalysis = async () => {
    setRunning(true);
    setError(null);
    setActionMsg(null);
    setActivePipelineIdx(0);

    // Visual progression indicator while backend executes the 6-agent pipeline
    const timer = window.setInterval(() => {
      setActivePipelineIdx((prev) => (prev < 5 ? prev + 1 : prev));
    }, 280);

    try {
      const res = await apiRequest<{ run_code: string; analysis_mode: string }>("/api/agents/analyze", {
        method: "POST",
        body: JSON.stringify({ force_live_weather: forceLiveWeather }),
      });
      setActivePipelineIdx(5);
      setActionMsg(
        `Swarm run ${res.run_code} completed (${res.analysis_mode}). Proposals queued for human approval.`
      );
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Swarm execution failed");
    } finally {
      window.clearInterval(timer);
      setRunning(false);
      setTimeout(() => setActivePipelineIdx(-1), 1200);
    }
  };

  const handleReviewApproval = async (id: number, decision: "APPROVED" | "REJECTED") => {
    setError(null);
    setActionMsg(null);
    try {
      const res = await apiRequest<ApprovalDecision>(`/api/agents/approvals/${id}/review`, {
        method: "POST",
        body: JSON.stringify({
          decision,
          review_note: `${decision} from AI Command Center`,
        }),
      });
      setActionMsg(`Decision ${res.decision_code} marked ${res.status}.`);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Approval review failed");
    }
  };

  const latest = data?.latest_run;
  const agents = latest?.agent_results || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">AI Command Center</h1>
          <p className="text-sm text-slate-400">
            6-agent autonomous logistics swarm with configurable LLM & deterministic rule-based fallback
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-[#172338] px-3 py-2 text-xs text-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={forceLiveWeather}
              onChange={(e) => setForceLiveWeather(e.target.checked)}
              className="rounded border-slate-600 bg-slate-900 text-blue-500"
            />
            <span>Query Live Open-Meteo Weather</span>
          </label>
          {canRunSwarm && (
            <button
              onClick={handleRunAnalysis}
              disabled={running}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-bold tracking-wide text-white shadow-lg shadow-blue-600/25 hover:bg-blue-500 disabled:opacity-50 transition-all"
            >
              <Play className={`h-4 w-4 ${running ? "animate-spin" : ""}`} />
              <span>{running ? "EXECUTING SWARM..." : "RUN AI EMERGENCY ANALYSIS"}</span>
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-red-500/40 bg-red-500/15 px-4 py-2.5 text-sm text-red-300">
          {error}
        </div>
      )}
      {actionMsg && (
        <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-4 py-2.5 text-sm text-emerald-300">
          {actionMsg}
        </div>
      )}

      {/* Visual Agent Communication Pipeline */}
      <div className="glass-card rounded-xl p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
            Swarm Execution Pipeline
          </h2>
          {latest && (
            <span className="font-mono text-xs text-blue-400">
              Latest Run: {latest.run_code} • Mode: {latest.analysis_mode.toUpperCase()}
            </span>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {PIPELINE_STEPS.map((step, idx) => {
            const isActive = running && idx === activePipelineIdx;
            const isDone = running ? idx < activePipelineIdx : Boolean(latest);
            return (
              <div key={step.id} className="flex items-center gap-2">
                <div
                  className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold transition-all ${
                    isActive
                      ? "border-blue-400 bg-blue-500/25 text-white animate-pulse"
                      : isDone
                      ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                      : "border-slate-700 bg-[#080F1E] text-slate-400"
                  }`}
                >
                  <Cpu className="h-3.5 w-3.5" />
                  <span>{step.label}</span>
                </div>
                {idx < PIPELINE_STEPS.length - 1 && (
                  <ArrowRight className="h-4 w-4 text-slate-500" />
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Six AI Agent Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {agents.map((ag) => (
          <div key={ag.agent_id} className="glass-card rounded-xl p-5 flex flex-col justify-between space-y-3">
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="rounded-lg bg-blue-500/15 p-2 text-blue-400">
                    <Bot className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-white">{ag.agent_name}</h3>
                    <p className="text-[11px] text-slate-400">{ag.role}</p>
                  </div>
                </div>
                <StatusBadge value={ag.status} pulse={ag.status === "WARNING"} />
              </div>

              {/* Workload bar */}
              <div>
                <div className="mb-1 flex justify-between text-[11px] text-slate-400">
                  <span>Agent Workload</span>
                  <span className="font-mono text-slate-200">{ag.workload_pct}%</span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-slate-800">
                  <div
                    className="h-1.5 rounded-full bg-blue-500 transition-all"
                    style={{ width: `${ag.workload_pct}%` }}
                  />
                </div>
              </div>

              <p className="text-xs leading-relaxed text-slate-200">{ag.analysis_summary}</p>

              {ag.recommendations.length > 0 && (
                <div className="space-y-1">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-blue-400">
                    Recommendations
                  </p>
                  <ul className="space-y-1 text-xs text-slate-300">
                    {ag.recommendations.slice(0, 3).map((rec, i) => (
                      <li key={i} className="rounded bg-[#080F1E]/70 px-2.5 py-1.5">
                        {rec}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            <div className="border-t border-slate-700/60 pt-2 text-[10px] font-mono text-slate-400">
              Sources: {ag.data_sources.join(", ")}
            </div>
          </div>
        ))}
      </div>

      {/* Unified Response Plan & Human Approval Gate */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Human Approval Queue */}
        <div className="glass-card rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-amber-400" />
              <h2 className="text-base font-bold text-white">
                Human-in-the-Loop Approval Gate
              </h2>
            </div>
            <span className="rounded bg-amber-500/15 px-2 py-0.5 text-[11px] font-semibold text-amber-300">
              NO AUTO-DISPATCH
            </span>
          </div>
          <p className="text-xs text-slate-400">
            High-impact supply allocations and vehicle dispatches generated by the swarm strictly require commander authorization.
          </p>

          <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
            {(data?.approvals || []).map((apr) => (
              <div
                key={apr.id}
                className="rounded-xl border border-slate-700/70 bg-[#080F1E]/75 p-4 space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-xs font-bold text-blue-400">
                    {apr.decision_code} • {apr.action_type}
                  </span>
                  <div className="flex items-center gap-2">
                    <StatusBadge value={apr.risk_level} />
                    <StatusBadge value={apr.status} />
                  </div>
                </div>
                <h3 className="text-sm font-semibold text-white">{apr.title}</h3>
                <p className="text-xs text-slate-300">{apr.rationale}</p>

                {apr.status === "PENDING_APPROVAL" && canApprove && (
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      onClick={() => handleReviewApproval(apr.id, "APPROVED")}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>Approve & Execute Dispatch</span>
                    </button>
                    <button
                      onClick={() => handleReviewApproval(apr.id, "REJECTED")}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/50 bg-red-500/15 px-3 py-1.5 text-xs font-semibold text-red-300 hover:bg-red-500/25"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      <span>Reject</span>
                    </button>
                  </div>
                )}
                {apr.reviewed_by && (
                  <p className="text-[11px] text-slate-400">
                    Reviewed by {apr.reviewed_by}: {apr.review_note}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Unified Plan & Inter-Agent Communication History */}
        <div className="space-y-6">
          <div className="glass-card rounded-xl p-5 space-y-3">
            <h2 className="text-base font-bold text-white">Unified Response Plan</h2>
            <p className="text-sm text-slate-200">
              {latest?.unified_plan?.executive_summary || latest?.summary || "Run analysis to generate unified plan."}
            </p>
            {latest?.unified_plan?.llm_note && (
              <p className="text-xs text-amber-300">{latest.unified_plan.llm_note}</p>
            )}
            {(latest?.unified_plan?.proposed_dispatches || []).length > 0 && (
              <div className="space-y-2 pt-1">
                {latest!.unified_plan.proposed_dispatches!.map((d, idx) => (
                  <div
                    key={idx}
                    className="rounded-lg border border-slate-700/60 bg-[#080F1E]/70 p-3 text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-bold text-blue-400">
                        {d.request_code} → {d.destination}
                      </span>
                      <StatusBadge value={d.priority} />
                    </div>
                    <p className="text-slate-200">Supply: {d.supply_plan}</p>
                    <p className="text-slate-300">Vehicle: {d.vehicle_plan}</p>
                    <p className={d.route_safety_verified ? "text-emerald-300" : "text-amber-300"}>
                      Route: {d.route_plan} ({d.route_safety_verified ? "Safety Verified" : "UNVERIFIED — Caution"})
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="glass-card rounded-xl p-5 space-y-3">
            <div className="flex items-center gap-2">
              <MessageSquare className="h-4 w-4 text-blue-400" />
              <h2 className="text-base font-bold text-white">Agent Communication History</h2>
            </div>
            <div className="space-y-2 max-h-[240px] overflow-y-auto pr-1">
              {(data?.messages || []).map((m) => (
                <div
                  key={m.id}
                  className="rounded-lg border border-slate-700/60 bg-[#080F1E]/60 p-2.5 text-xs"
                >
                  <div className="flex items-center justify-between text-[11px] font-semibold text-blue-400">
                    <span>
                      {m.sender_agent} → {m.recipient_agent}
                    </span>
                    <span className="font-mono text-slate-500">{m.message_type}</span>
                  </div>
                  <p className="mt-1 text-slate-200">{m.content}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
