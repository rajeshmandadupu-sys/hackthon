import { useCallback, useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "leaflet.markercluster";
import "leaflet.markercluster/dist/MarkerCluster.css";
import "leaflet.markercluster/dist/MarkerCluster.Default.css";
import { Filter, Navigation, RefreshCw, ShieldAlert } from "lucide-react";
import { apiRequest } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { StatusBadge } from "../components/StatusBadge";

interface MapOverview {
  incidents: Array<{
    id: number;
    code: string;
    title: string;
    emergency_type: string;
    severity: string;
    status: string;
    location_name: string;
    latitude: number;
    longitude: number;
    affected_population: number;
    ai_summary?: string;
    is_simulated: boolean;
  }>;
  warehouses: Array<{
    id: number;
    code: string;
    name: string;
    city: string;
    latitude: number;
    longitude: number;
    capacity_units: number;
    status: string;
  }>;
  facilities: Array<{
    id: number;
    code: string;
    name: string;
    facility_type: string;
    city: string;
    latitude: number;
    longitude: number;
    capacity: number;
    status: string;
  }>;
  vehicles: Array<{
    id: number;
    vehicle_code: string;
    vehicle_type: string;
    operator_name: string;
    current_location: string;
    latitude: number;
    longitude: number;
    assigned_destination?: string | null;
    destination_lat?: number | null;
    destination_lng?: number | null;
    availability: string;
    delivery_status: string;
    is_simulated_gps: boolean;
    gps_label: string;
  }>;
  delivery_destinations: Array<{
    id: number;
    request_code: string;
    incident_location: string;
    latitude: number;
    longitude: number;
    priority: string;
    required_supplies: string;
    quantity: number;
    status: string;
  }>;
  road_segments: Array<{
    id: number;
    segment_code: string;
    name: string;
    origin_lat: number;
    origin_lng: number;
    dest_lat: number;
    dest_lng: number;
    status: string;
    restriction_note?: string | null;
  }>;
}

const SEVERITY_COLORS: Record<string, string> = {
  CRITICAL: "#EF4444",
  HIGH: "#F97316",
  MEDIUM: "#3B82F6",
  LOW: "#22C55E",
};

function makeDotIcon(color: string, label: string, ring = false) {
  return L.divIcon({
    className: "custom-rescue-pin",
    html: `<div style="display:flex;align-items:center;gap:4px;transform:translate(-50%,-50%);">
      <div style="width:16px;height:16px;border-radius:9999px;background:${color};border:2px solid #ffffff;box-shadow:0 0 ${ring ? "12px" : "6px"} ${color};"></div>
      <span style="background:rgba(8,15,30,0.88);color:#f8fafc;font-size:10px;font-weight:700;padding:1px 5px;border-radius:4px;border:1px solid ${color};white-space:nowrap;">${label}</span>
    </div>`,
    iconSize: [20, 20],
    iconAnchor: [10, 10],
  });
}

export function LiveMapPage() {
  const { hasRole } = useAuth();
  const canSimulate = hasRole("admin", "commander", "logistics");

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const clusterLayerRef = useRef<L.MarkerClusterGroup | null>(null);
  const roadLayerRef = useRef<L.LayerGroup | null>(null);

  const [data, setData] = useState<MapOverview | null>(null);
  const [selectedIncident, setSelectedIncident] = useState<MapOverview["incidents"][0] | null>(null);
  const [simulating, setSimulating] = useState(false);

  const [filters, setFilters] = useState({
    incidents: true,
    warehouses: true,
    facilities: true,
    vehicles: true,
    deliveries: true,
    roads: true,
    severity: "",
  });

  const loadMap = useCallback(async () => {
    const res = await apiRequest<MapOverview>("/api/map/overview");
    setData(res);
    setSelectedIncident((prev) => {
      if (prev) {
        return res.incidents.find((i) => i.id === prev.id) || res.incidents[0] || null;
      }
      return res.incidents[0] || null;
    });
  }, []);

  useEffect(() => {
    loadMap();
  }, [loadMap]);

  // Initialize Leaflet map once
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [19.1, 73.15],
      zoom: 7,
      zoomControl: true,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors",
      maxZoom: 18,
    }).addTo(map);

    const clusterGroup = L.markerClusterGroup({
      chunkedLoading: true,
      maxClusterRadius: 42,
    });
    const roadGroup = L.layerGroup();

    map.addLayer(roadGroup);
    map.addLayer(clusterGroup);

    mapRef.current = map;
    clusterLayerRef.current = clusterGroup;
    roadLayerRef.current = roadGroup;

    return () => {
      map.remove();
      mapRef.current = null;
      clusterLayerRef.current = null;
      roadLayerRef.current = null;
    };
  }, []);

  // Sync markers and roads when data or filters change
  useEffect(() => {
    if (!data || !clusterLayerRef.current || !roadLayerRef.current) return;

    const cluster = clusterLayerRef.current;
    const roadGroup = roadLayerRef.current;
    cluster.clearLayers();
    roadGroup.clearLayers();

    if (filters.incidents) {
      data.incidents
        .filter((i) => !filters.severity || i.severity === filters.severity)
        .forEach((inc) => {
          const color = SEVERITY_COLORS[inc.severity] || "#3B82F6";
          const marker = L.marker([inc.latitude, inc.longitude], {
            icon: makeDotIcon(color, inc.code, inc.severity === "CRITICAL"),
          });
          marker.bindPopup(
            `<div style="min-width:200px">
              <div style="font-weight:700;color:${color}">${inc.code} (${inc.severity})</div>
              <div style="font-weight:600;margin-top:2px">${inc.title}</div>
              <div style="font-size:12px;color:#cbd5e1;margin-top:4px">${inc.location_name}</div>
              <div style="font-size:11px;color:#fbbf24;margin-top:4px">${inc.is_simulated ? "SIMULATED DEMO INCIDENT" : "LIVE INCIDENT"}</div>
            </div>`
          );
          marker.on("click", () => setSelectedIncident(inc));
          cluster.addLayer(marker);
        });
    }

    if (filters.warehouses) {
      data.warehouses.forEach((wh) => {
        const marker = L.marker([wh.latitude, wh.longitude], {
          icon: makeDotIcon("#38BDF8", wh.code),
        });
        marker.bindPopup(
          `<div>
            <div style="font-weight:700;color:#38BDF8">WAREHOUSE: ${wh.code}</div>
            <div>${wh.name}</div>
            <div style="font-size:12px;color:#94a3b8">${wh.city} • Capacity ${wh.capacity_units.toLocaleString()}</div>
          </div>`
        );
        cluster.addLayer(marker);
      });
    }

    if (filters.facilities) {
      data.facilities.forEach((fac) => {
        const isHosp = fac.facility_type === "HOSPITAL";
        const color = isHosp ? "#EC4899" : "#22C55E";
        const marker = L.marker([fac.latitude, fac.longitude], {
          icon: makeDotIcon(color, fac.code),
        });
        marker.bindPopup(
          `<div>
            <div style="font-weight:700;color:${color}">${fac.facility_type.replace("_", " ")}: ${fac.code}</div>
            <div>${fac.name}</div>
            <div style="font-size:12px;color:#94a3b8">Capacity: ${fac.capacity} • ${fac.status}</div>
          </div>`
        );
        cluster.addLayer(marker);
      });
    }

    if (filters.vehicles) {
      data.vehicles.forEach((veh) => {
        const color = veh.availability === "IN_TRANSIT" ? "#A855F7" : "#10B981";
        const marker = L.marker([veh.latitude, veh.longitude], {
          icon: makeDotIcon(color, `${veh.vehicle_code} [SIM]`),
        });
        marker.bindPopup(
          `<div>
            <div style="font-weight:700;color:${color}">${veh.vehicle_code} — ${veh.vehicle_type}</div>
            <div style="font-size:11px;color:#fbbf24;font-weight:600">COORDINATE SOURCE: ${veh.gps_label}</div>
            <div style="font-size:12px;margin-top:3px">Operator: ${veh.operator_name}</div>
            <div style="font-size:12px">Status: ${veh.availability} (${veh.delivery_status})</div>
            <div style="font-size:12px;color:#94a3b8">${veh.current_location}</div>
          </div>`
        );
        cluster.addLayer(marker);
      });
    }

    if (filters.deliveries) {
      data.delivery_destinations.forEach((dest) => {
        const marker = L.marker([dest.latitude, dest.longitude], {
          icon: makeDotIcon("#FACC15", dest.request_code),
        });
        marker.bindPopup(
          `<div>
            <div style="font-weight:700;color:#FACC15">DELIVERY TARGET: ${dest.request_code}</div>
            <div>${dest.required_supplies} (Qty: ${dest.quantity})</div>
            <div style="font-size:12px;color:#94a3b8">${dest.incident_location} • ${dest.status}</div>
          </div>`
        );
        cluster.addLayer(marker);
      });
    }

    if (filters.roads) {
      data.road_segments.forEach((rd) => {
        const color =
          rd.status === "CLOSED"
            ? "#EF4444"
            : rd.status === "UNVERIFIED"
            ? "#F59E0B"
            : rd.status === "RESTRICTED" || rd.status === "CONGESTED"
            ? "#F97316"
            : "#22C55E";
        const line = L.polyline(
          [
            [rd.origin_lat, rd.origin_lng],
            [rd.dest_lat, rd.dest_lng],
          ],
          {
            color,
            weight: rd.status === "CLOSED" ? 5 : 3.5,
            dashArray: rd.status === "CLOSED" || rd.status === "UNVERIFIED" ? "8 6" : undefined,
            opacity: 0.85,
          }
        );
        line.bindPopup(
          `<div>
            <div style="font-weight:700;color:${color}">${rd.segment_code}: ${rd.name}</div>
            <div>Status: <b>${rd.status}</b></div>
            <div style="font-size:12px;color:#cbd5e1;margin-top:2px">${rd.restriction_note || "No restrictions."}</div>
            <div style="font-size:11px;color:#94a3b8;margin-top:2px">Last verified: ${rd.last_verified_at || "MISSING"}</div>
          </div>`
        );
        roadGroup.addLayer(line);
      });
    }
  }, [data, filters]);

  const handleSimulateVehicles = async () => {
    setSimulating(true);
    try {
      await apiRequest("/api/vehicles/simulate-step", { method: "POST" });
      await loadMap();
    } finally {
      setSimulating(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Live Emergency Map</h1>
          <p className="text-sm text-slate-400">
            Clustered OpenStreetMap tactical view • Vehicle positions are explicitly labeled SIMULATED GPS
          </p>
        </div>
        <div className="flex items-center gap-2">
          {canSimulate && (
            <button
              onClick={handleSimulateVehicles}
              disabled={simulating}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-50"
            >
              <Navigation className="h-4 w-4" />
              <span>{simulating ? "Simulating..." : "Step Simulated Vehicle GPS"}</span>
            </button>
          )}
          <button
            onClick={loadMap}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-[#172338] px-3 py-2 text-sm text-slate-200"
          >
            <RefreshCw className="h-4 w-4" />
            <span>Reload</span>
          </button>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="glass-card flex flex-wrap items-center gap-4 rounded-xl p-3.5 text-xs">
        <div className="flex items-center gap-1.5 font-semibold text-slate-300">
          <Filter className="h-4 w-4 text-blue-400" />
          <span>Layers:</span>
        </div>
        {(
          [
            ["incidents", "Incidents"],
            ["warehouses", "Warehouses"],
            ["facilities", "Hospitals & Relief Centers"],
            ["vehicles", "Vehicles (Simulated GPS)"],
            ["deliveries", "Delivery Targets"],
            ["roads", "Road Closures & Corridors"],
          ] as const
        ).map(([key, label]) => (
          <label key={key} className="inline-flex cursor-pointer items-center gap-1.5 text-slate-200">
            <input
              type="checkbox"
              checked={filters[key]}
              onChange={(e) => setFilters({ ...filters, [key]: e.target.checked })}
              className="rounded border-slate-600 bg-slate-900 text-blue-500"
            />
            <span>{label}</span>
          </label>
        ))}

        <select
          value={filters.severity}
          onChange={(e) => setFilters({ ...filters, severity: e.target.value })}
          className="ml-auto rounded-lg border border-slate-700 bg-[#080F1E] px-2.5 py-1.5 text-xs text-white"
        >
          <option value="">All Incident Severities</option>
          <option value="CRITICAL">CRITICAL Only</option>
          <option value="HIGH">HIGH Only</option>
          <option value="MEDIUM">MEDIUM Only</option>
          <option value="LOW">LOW Only</option>
        </select>
      </div>

      {/* Map + Selected Incident Side Panel */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-4">
        <div className="glass-card overflow-hidden rounded-xl lg:col-span-3">
          <div ref={mapContainerRef} className="h-[580px] w-full" />
        </div>

        <div className="glass-card rounded-xl p-4 space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-700/60 pb-2">
            <ShieldAlert className="h-4 w-4 text-red-400" />
            <h2 className="text-sm font-semibold uppercase tracking-wider text-white">
              Selected Incident Intel
            </h2>
          </div>

          {selectedIncident ? (
            <div className="space-y-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-bold text-blue-400">
                  {selectedIncident.code}
                </span>
                <StatusBadge value={selectedIncident.severity} pulse={selectedIncident.severity === "CRITICAL"} />
              </div>
              <h3 className="font-semibold text-white">{selectedIncident.title}</h3>
              <div className="space-y-1 text-xs text-slate-300">
                <p>
                  <span className="text-slate-400">Location:</span> {selectedIncident.location_name}
                </p>
                <p>
                  <span className="text-slate-400">Coordinates:</span> {selectedIncident.latitude.toFixed(4)}, {selectedIncident.longitude.toFixed(4)}
                </p>
                <p>
                  <span className="text-slate-400">Affected Pop.:</span> {selectedIncident.affected_population.toLocaleString()}
                </p>
                <p>
                  <span className="text-slate-400">Status:</span> {selectedIncident.status}
                </p>
              </div>
              {selectedIncident.ai_summary && (
                <div className="rounded-lg border border-blue-500/30 bg-blue-500/10 p-3 text-xs text-blue-200">
                  {selectedIncident.ai_summary}
                </div>
              )}
              <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-2.5 text-[11px] text-amber-200">
                Map Disclaimer: Demonstration coordinates and simulated vehicle GPS markers are explicitly labeled and must not be treated as live field telemetry.
              </div>
            </div>
          ) : (
            <p className="text-xs text-slate-400">Click any incident pin on the map to inspect details.</p>
          )}

          {/* Legend */}
          <div className="border-t border-slate-700/60 pt-3 space-y-1.5 text-xs">
            <p className="font-semibold text-slate-300">Tactical Legend</p>
            <div className="grid grid-cols-2 gap-1.5 text-[11px] text-slate-400">
              <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-red-500" /> Critical / Closed</span>
              <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-orange-500" /> High / Restricted</span>
              <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-sky-400" /> Warehouse</span>
              <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-purple-500" /> Vehicle (Sim)</span>
              <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-pink-500" /> Hospital</span>
              <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-emerald-500" /> Relief / Open</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
