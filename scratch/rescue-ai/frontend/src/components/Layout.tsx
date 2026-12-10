import { useCallback, useState } from "react";
import { NavLink, Outlet } from "react-router-dom";
import {
  Activity,
  AlertTriangle,
  BarChart3,
  Bot,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Map as MapIcon,
  Menu,
  Package,
  Route,
  Settings,
  ShieldAlert,
  Truck,
  Users,
  Wifi,
  WifiOff,
  X,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { TelemetryEvent, useTelemetryWebSocket } from "../lib/ws";

const NAV_ITEMS = [
  { to: "/", label: "Overview Dashboard", icon: LayoutDashboard },
  { to: "/emergencies", label: "Emergency Monitoring", icon: AlertTriangle },
  { to: "/map", label: "Live Emergency Map", icon: MapIcon },
  { to: "/ai-command", label: "AI Command Center", icon: Bot },
  { to: "/inventory", label: "Supply Inventory", icon: Package },
  { to: "/requests", label: "Emergency Requests", icon: ClipboardList },
  { to: "/vehicles", label: "Vehicle Management", icon: Truck },
  { to: "/routes", label: "Route Optimization", icon: Route },
  { to: "/analytics", label: "Reports & Analytics", icon: BarChart3 },
  { to: "/users", label: "User Management", icon: Users },
  { to: "/settings", label: "Settings", icon: Settings },
];

export function Layout() {
  const { user, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [lastEvent, setLastEvent] = useState<string>("Telemetry stream standby");

  const handleWsEvent = useCallback((evt: TelemetryEvent) => {
    setLastEvent(`${evt.event.replace(/_/g, " ").toUpperCase()}`);
  }, []);

  const { connected } = useTelemetryWebSocket(handleWsEvent);

  return (
    <div className="flex min-h-screen bg-[#080F1E] text-slate-100">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/60 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-slate-800/80 bg-[#111827]/95 backdrop-blur-xl transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600/20 text-blue-400 ring-1 ring-blue-500/40">
              <ShieldAlert className="h-5 w-5" />
            </div>
            <div>
              <div className="text-base font-bold tracking-tight text-white">
                Rescue<span className="text-blue-400">AI</span>
              </div>
              <div className="text-[10px] font-medium uppercase tracking-widest text-slate-400">
                Logistics Swarm
              </div>
            </div>
          </div>
          <button
            onClick={() => setSidebarOpen(false)}
            className="rounded-lg p-1 text-slate-400 hover:text-white lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === "/"}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all ${
                    isActive
                      ? "bg-blue-600/20 text-blue-300 ring-1 ring-blue-500/40 shadow-sm"
                      : "text-slate-400 hover:bg-slate-800/70 hover:text-slate-100"
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="border-t border-slate-800 p-4">
          <div className="rounded-xl bg-[#172338]/80 p-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-white truncate max-w-[150px]">
                  {user?.full_name}
                </p>
                <p className="text-[11px] uppercase tracking-wider text-blue-400">
                  {user?.role}
                </p>
              </div>
              <button
                onClick={logout}
                title="Sign out"
                className="rounded-lg p-2 text-slate-400 hover:bg-red-500/15 hover:text-red-400 transition-colors"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* Main content area */}
      <div className="flex flex-1 flex-col min-w-0">
        <header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 bg-[#080F1E]/90 px-4 py-3 backdrop-blur-md lg:px-6">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg border border-slate-700/70 p-2 text-slate-300 hover:bg-slate-800 lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2 rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-xs font-medium text-amber-300">
              <Activity className="h-3.5 w-3.5 animate-pulse" />
              <span>DEMONSTRATION MODE • SIMULATED TELEMETRY LABELED</span>
            </div>
          </div>

          <div className="flex items-center gap-4 text-xs">
            <span className="hidden sm:inline font-mono text-slate-400">
              Feed: {lastEvent}
            </span>
            <div
              className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-medium ${
                connected
                  ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-400"
                  : "border-slate-700 bg-slate-800 text-slate-400"
              }`}
            >
              {connected ? (
                <Wifi className="h-3.5 w-3.5" />
              ) : (
                <WifiOff className="h-3.5 w-3.5" />
              )}
              <span>{connected ? "WS LIVE" : "WS RECONNECTING"}</span>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
