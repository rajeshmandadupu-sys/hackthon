/* RescueAI Standalone Client Application (HTML/CSS/JS) */
const STORAGE_KEY = "rescueai_standalone_state_v1";

function createSeedState() {
  const now = new Date().toISOString();
  const stale = new Date(Date.now() - 36 * 3600 * 1000).toISOString();
  return {
    currentUser: null,
    settings: {
      demoMode: true,
      llmProvider: "rule_based",
      llmModel: "gpt-4o-mini",
      liveWeatherEnabled: false,
      lowStockPct: 30,
    },
    users: [
      { id: 1, name: "Cmdr. Elena Vance", email: "admin@rescueai.org", pass: "RescueAdmin!2026", role: "admin", dept: "Strategic Command", active: true },
      { id: 2, name: "Marcus Thorne", email: "commander@rescueai.org", pass: "Commander!2026", role: "commander", dept: "Emergency Operations", active: true },
      { id: 3, name: "Priya Nair", email: "logistics@rescueai.org", pass: "Logistics!2026", role: "logistics", dept: "Supply Chain & Fleet", active: true },
      { id: 4, name: "David Kim", email: "viewer@rescueai.org", pass: "Viewer!2026", role: "viewer", dept: "Situation Awareness", active: true },
    ],
    warehouses: [
      { id: 1, code: "WH-MUM-01", name: "Mumbai Central Relief Depot", city: "Mumbai", lat: 19.076, lng: 72.8777, capacity: 25000 },
      { id: 2, code: "WH-PUN-02", name: "Pune Highland Staging Hub", city: "Pune", lat: 18.5204, lng: 73.8567, capacity: 18000 },
      { id: 3, code: "WH-SUR-03", name: "Surat Coastal Logistics Base", city: "Surat", lat: 21.1702, lng: 72.8311, capacity: 15000 },
      { id: 4, code: "WH-NAS-04", name: "Nashik Northern Reserve", city: "Nashik", lat: 19.9975, lng: 73.7898, capacity: 12000 },
    ],
    facilities: [
      { code: "HSP-01", name: "KEM Trauma Hospital", type: "HOSPITAL", lat: 19.0022, lng: 72.8419 },
      { code: "HSP-02", name: "Sassoon General Hospital", type: "HOSPITAL", lat: 18.5256, lng: 73.8712 },
      { code: "RLF-01", name: "Thane Civic Relief Center", type: "RELIEF_CENTER", lat: 19.2183, lng: 72.9781 },
      { code: "RLF-02", name: "Alibaug Evacuation Center", type: "RELIEF_CENTER", lat: 18.6414, lng: 72.8722 },
    ],
    incidents: [
      { id: 1, code: "EMG-1001", title: "Severe Coastal Flash Flooding & Tidal Surge", type: "flood", severity: "CRITICAL", status: "ACTIVE", location: "Alibaug & Raigad Coastal Belt", lat: 18.6414, lng: 72.8722, affected: 48500, desc: "3.4m tidal surge submerged coastal wards and cut substations.", aiSummary: "P1-CRITICAL flood affecting ~48,500 citizens.", simulated: true, reportedAt: now },
      { id: 2, code: "EMG-1002", title: "Cyclone Landfall Windstorm & Grid Disruption", type: "cyclone", severity: "CRITICAL", status: "ACTIVE", location: "Valsad Coastal Sector", lat: 20.5992, lng: 72.9342, affected: 34200, desc: "118 km/h gusts damaged shelter roofs and blocked arterial access.", aiSummary: "P2-CRITICAL cyclone impacting ~34,200 citizens.", simulated: true, reportedAt: now },
      { id: 3, code: "EMG-1003", title: "5.4M Seismic Tremor & Structural Damage", type: "earthquake", severity: "HIGH", status: "ACTIVE", location: "Koyna - Satara Ridge", lat: 17.4008, lng: 73.7512, affected: 19400, desc: "Masonry collapses and landslide risk on mountain passes.", aiSummary: "P3-HIGH seismic event impacting ~19,400 citizens.", simulated: true, reportedAt: now },
      { id: 4, code: "EMG-1004", title: "Industrial Chemical Depot Fire", type: "fire", severity: "HIGH", status: "CONTAINED", location: "Navi Mumbai MIDC Zone", lat: 19.033, lng: 73.0297, affected: 11000, desc: "Perimeter contained; respiratory kits and clean water needed.", aiSummary: "P4-HIGH contained fire; medical supply priority.", simulated: true, reportedAt: now },
      { id: 5, code: "EMG-1005", title: "Port Arterial Bottleneck & Cold-Chain Delay", type: "supply_disruption", severity: "MEDIUM", status: "ACTIVE", location: "Nhava Sheva Logistics Corridor", lat: 18.9522, lng: 72.9488, affected: 8500, desc: "Waterlogging slowed cold-chain medical transfers.", aiSummary: "Supply chain delay flagged for rerouting.", simulated: true, reportedAt: now },
      { id: 6, code: "EMG-1006", title: "Localized Riverbank Overflow", type: "flood", severity: "LOW", status: "RESOLVED", location: "Kalyan East Lowlands", lat: 19.2403, lng: 73.1305, affected: 3200, desc: "Water receded; shelters returned to standby.", aiSummary: "Resolved.", simulated: true, reportedAt: now },
    ],
    weather: [
      { code: "WX-SIM-01", region: "Alibaug & Konkan Coast", type: "Extreme Monsoon Flash Flood Warning", severity: "SEVERE", wind: 64, rain: 142, temp: 26.5, source: "SIMULATED_DEMO", live: false, precautions: ["Avoid submerged coastal causeways (RD-03 CLOSED).", "Deploy waterproof tarping and 4x4 trucks."] },
      { code: "WX-SIM-02", region: "Valsad & South Gujarat Coast", type: "Cyclonic Gale Advisory", severity: "SEVERE", wind: 112, rain: 88, temp: 27.2, source: "SIMULATED_DEMO", live: false, precautions: ["Restrict high-profile cargo vehicles during gusts >90 km/h.", "Require road scout verification on RD-05."] },
      { code: "WX-SIM-03", region: "Mumbai & Thane", type: "Urban Waterlogging Advisory", severity: "MODERATE", wind: 38, rain: 54, temp: 27.8, source: "SIMULATED_DEMO", live: false, precautions: ["Add +25% buffer to urban convoy ETAs."] },
    ],
    inventory: [
      { id: 1, productId: "SUP-101", name: "High-Energy Ration Packs (MRE)", category: "Food", avail: 4200, req: 3500, unit: "packs", warehouseId: 1, expiry: "2027-08-30" },
      { id: 2, productId: "SUP-102", name: "Potable Water Jerrycans (20L)", category: "Drinking water", avail: 620, req: 2500, unit: "cans", warehouseId: 1, expiry: "2027-04-15" },
      { id: 3, productId: "SUP-103", name: "Trauma & First-Aid Field Kits", category: "Medical supplies", avail: 310, req: 800, unit: "kits", warehouseId: 2, expiry: "2027-03-01" },
      { id: 4, productId: "SUP-104", name: "Water Purification Tablets", category: "Drinking water", avail: 1850, req: 1200, unit: "boxes", warehouseId: 2, expiry: "2028-01-20" },
      { id: 5, productId: "SUP-105", name: "Family Solar & Hygiene Kits", category: "Emergency kits", avail: 950, req: 1100, unit: "kits", warehouseId: 1, expiry: "2029-01-01" },
      { id: 6, productId: "SUP-106", name: "Thermal Blankets & Ponchos", category: "Clothing", avail: 3100, req: 2000, unit: "sets", warehouseId: 4, expiry: "2030-01-01" },
      { id: 7, productId: "SUP-107", name: "Inflatable Rescue Boats & Vests", category: "Rescue equipment", avail: 24, req: 120, unit: "sets", warehouseId: 3, expiry: "2029-06-30" },
      { id: 8, productId: "SUP-108", name: "Protective Footwear & Dry Gear", category: "Clothing", avail: 0, req: 500, unit: "sets", warehouseId: 3, expiry: "2029-11-01" },
    ],
    requests: [
      { id: 1, code: "REQ-2001", location: "Alibaug & Raigad Coastal Belt", lat: 18.6414, lng: 72.8722, type: "flood", priority: "CRITICAL", supplies: "Potable Water Jerrycans (20L)", qty: 450, itemId: 2, warehouseId: 1, vehicleId: null, status: "Pending", desc: "Immediate drinking water for 3,000 sheltered evacuees.", history: [{ ts: now, actor: "Field EOC", action: "CREATED", note: "Urgent water request." }] },
      { id: 2, code: "REQ-2002", location: "Valsad Coastal Sector", lat: 20.5992, lng: 72.9342, type: "cyclone", priority: "CRITICAL", supplies: "Family Solar & Hygiene Kits", qty: 350, itemId: 5, warehouseId: 1, vehicleId: null, status: "Under Review", desc: "Grid failure requires solar lighting and hygiene packs.", history: [{ ts: now, actor: "District EOC", action: "CREATED", note: "Submitted for review." }] },
      { id: 3, code: "REQ-2003", location: "Koyna - Satara Ridge", lat: 17.4008, lng: 73.7512, type: "earthquake", priority: "HIGH", supplies: "Trauma & First-Aid Field Kits", qty: 180, itemId: 3, warehouseId: 2, vehicleId: null, status: "Approved", desc: "Trauma kits requested for mountain clinic.", history: [{ ts: now, actor: "commander@rescueai.org", action: "APPROVED", note: "Approved for Pune medical dispatch." }] },
      { id: 4, code: "REQ-2004", location: "Navi Mumbai MIDC Zone", lat: 19.033, lng: 73.0297, type: "fire", priority: "HIGH", supplies: "High-Energy Ration Packs (MRE)", qty: 200, itemId: 1, warehouseId: 1, vehicleId: 5, status: "Dispatched", desc: "Support for displaced workers.", history: [{ ts: now, actor: "commander@rescueai.org", action: "DISPATCHED", note: "VEH-05 en route." }] },
      { id: 5, code: "REQ-2005", location: "Kalyan East Lowlands", lat: 19.2403, lng: 73.1305, type: "flood", priority: "LOW", supplies: "High-Energy Ration Packs (MRE)", qty: 600, itemId: 1, warehouseId: 1, vehicleId: null, status: "Delivered", desc: "Delivered to temporary relief shelter.", history: [{ ts: now, actor: "Kalyan EOC", action: "DELIVERED", note: "Signed off." }] },
    ],
    vehicles: [
      { id: 1, code: "VEH-01", type: "Relief Truck", operator: "Capt. Rajesh Deshmukh", capacity: 1200, loc: "Mumbai Central Relief Depot", lat: 19.076, lng: 72.8777, dest: null, dLat: null, dLng: null, avail: "AVAILABLE", delivery: "IDLE", simGps: true, updated: now },
      { id: 2, code: "VEH-02", type: "4x4 Rescue SUV", operator: "Lt. Ananya Kulkarni", capacity: 450, loc: "Panvel Staging Junction", lat: 18.9894, lng: 73.1175, dest: "Alibaug Evacuation Center", dLat: 18.6414, dLng: 72.8722, avail: "IN_TRANSIT", delivery: "EN_ROUTE", simGps: true, updated: now },
      { id: 3, code: "VEH-03", type: "Medical Ambulance", operator: "Dr. Vikram Joshi", capacity: 300, loc: "Pune Highland Staging Hub", lat: 18.5204, lng: 73.8567, avail: "AVAILABLE", delivery: "IDLE", simGps: true, updated: now },
      { id: 4, code: "VEH-04", type: "Cargo Helicopter", operator: "Sqn. Ldr. Kabir Mehta", capacity: 900, loc: "Juhu Helibase", lat: 19.0974, lng: 72.8337, avail: "AVAILABLE", delivery: "IDLE", simGps: true, updated: now },
      { id: 5, code: "VEH-05", type: "Refrigerated Van", operator: "Suresh Patil", capacity: 650, loc: "Thane Bypass", lat: 19.2183, lng: 72.9781, dest: "Navi Mumbai MIDC Zone", dLat: 19.033, dLng: 73.0297, avail: "IN_TRANSIT", delivery: "DELAYED", simGps: true, updated: now },
      { id: 6, code: "VEH-06", type: "Rescue Boat", operator: "Nitin Sawant", capacity: 200, loc: "Surat Coastal Base", lat: 21.1702, lng: 72.8311, avail: "AVAILABLE", delivery: "IDLE", simGps: true, updated: now },
      { id: 7, code: "VEH-07", type: "Relief Truck", operator: "Arjun Verma", capacity: 1500, loc: "Nashik Maintenance Bay", lat: 19.9975, lng: 73.7898, avail: "MAINTENANCE", delivery: "IDLE", simGps: true, updated: now },
    ],
    roads: [
      { id: 1, code: "RD-01", name: "Mumbai-Panvel Expressway", oLat: 19.076, oLng: 72.8777, dLat: 18.9894, dLng: 73.1175, km: 42.5, min: 55, status: "OPEN", weather: "MODERATE", note: "High clearance; light toll congestion.", verifiedAt: now },
      { id: 2, code: "RD-02", name: "NH-66 Pen-Alibaug Highway", oLat: 18.9894, oLng: 73.1175, dLat: 18.6414, dLng: 72.8722, km: 58, min: 85, status: "RESTRICTED", weather: "SEVERE", note: "15-ton limit due to culvert washout; escort advised.", verifiedAt: now },
      { id: 3, code: "RD-03", name: "Coastal Causeway Bridge", oLat: 19.076, oLng: 72.8777, dLat: 18.6414, dLng: 72.8722, km: 46, min: 65, status: "CLOSED", weather: "SEVERE", note: "SUBMERGED — tidal surge over deck.", verifiedAt: now },
      { id: 4, code: "RD-04", name: "NH-48 Mumbai-Valsad Highway", oLat: 19.076, oLng: 72.8777, dLat: 20.5992, dLng: 72.9342, km: 188, min: 210, status: "CONGESTED", weather: "MODERATE", note: "Evacuation outbound traffic; 1 emergency lane.", verifiedAt: now },
      { id: 5, code: "RD-05", name: "Surat-Valsad Coastal Feeder", oLat: 21.1702, oLng: 72.8311, dLat: 20.5992, dLng: 72.9342, km: 74, min: 95, status: "UNVERIFIED", weather: "SEVERE", note: "Telemetry lost during cyclone.", verifiedAt: stale },
      { id: 6, code: "RD-06", name: "Pune-Satara NH-48 Corridor", oLat: 18.5204, oLng: 73.8567, dLat: 17.4008, dLng: 73.7512, km: 132, min: 150, status: "OPEN", weather: "NONE", note: "Clear.", verifiedAt: now },
      { id: 7, code: "RD-07", name: "Koyna Valley Ridge Pass", oLat: 18.5204, oLng: 73.8567, dLat: 17.4008, dLng: 73.7512, km: 118, min: 165, status: "UNVERIFIED", weather: "NONE", note: "Post-tremor rockfall check missing.", verifiedAt: null },
    ],
    approvals: [
      { id: 1, code: "APR-SEED01", reqId: 1, itemId: 2, qty: 450, vehId: 1, title: "Authorize Dispatch for REQ-2001 → Alibaug & Raigad Coastal Belt", risk: "CRITICAL", rationale: "Allocate 450x Potable Water Jerrycans from Mumbai Depot via VEH-01 along NH-66 detour (RD-03 CLOSED).", status: "PENDING_APPROVAL", reviewedBy: null, ts: now },
    ],
    swarmMessages: [
      { from: "Emergency Monitoring Agent", to: "Weather Intelligence Agent", type: "INCIDENT_TRIAGE", text: "Triaged active incidents; EMG-1001 Alibaug Flood marked P1-CRITICAL." },
      { from: "Weather Intelligence Agent", to: "Supply Management Agent", type: "WEATHER_RISK_BRIEF", text: "Flagged 2 SEVERE coastal weather alerts [SIMULATED_DEMO]." },
      { from: "Supply Management Agent", to: "Vehicle Coordination Agent", type: "ALLOCATION_PROPOSAL", text: "Verified 450x Water Jerrycans at WH-MUM-01 (non-negative check passed)." },
      { from: "Vehicle Coordination Agent", to: "Route Optimization Agent", type: "FLEET_STAGING", text: "Staged VEH-01 [SIMULATED GPS] for Alibaug corridor." },
      { from: "Route Optimization Agent", to: "Coordination Agent", type: "CORRIDOR_SAFETY_REPORT", text: "RD-03 CLOSED; RD-05/RD-07 UNVERIFIED. Detour via RD-01 → RD-02." },
      { from: "Coordination Agent", to: "Human Incident Commander", type: "APPROVAL_GATE", text: "Proposal APR-SEED01 queued for mandatory human sign-off." },
    ],
    agentCards: [],
    auditLogs: [
      { ts: now, actor: "system@rescueai.org", role: "admin", action: "SYSTEM_SEEDED", target: "Demo Dataset" },
    ],
  };
}

let state = loadState();
let currentPage = "dashboard";
let leafletMap = null;

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch (_) {}
  const seeded = createSeedState();
  seeded.agentCards = buildBaselineAgentCards(seeded);
  saveState(seeded);
  return seeded;
}

function saveState(next = state) {
  state = next;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function stockStatus(item) {
  if (item.avail <= 0) return "OUT_OF_STOCK";
  if (item.req > 0 && item.avail < Math.max(1, Math.floor(item.req * 0.25))) return "CRITICAL_SHORTAGE";
  if (item.req > 0 && item.avail < item.req) return "LOW_STOCK";
  return "OPTIMAL";
}

function badgeClass(val) {
  if (["CRITICAL", "CRITICAL_SHORTAGE", "OUT_OF_STOCK", "SEVERE", "CLOSED", "REJECTED", "ACTIVE"].includes(val)) return "badge-red";
  if (["HIGH", "LOW_STOCK", "MODERATE", "RESTRICTED", "WARNING", "DELAYED"].includes(val)) return "badge-orange";
  if (["PENDING_APPROVAL", "Pending", "UNVERIFIED", "CONGESTED", "CONTAINED"].includes(val)) return "badge-amber";
  if (["OPTIMAL", "AVAILABLE", "OPEN", "RESOLVED", "Delivered", "DELIVERED", "APPROVED", "Approved", "COMPLETED", "ONLINE"].includes(val)) return "badge-green";
  if (["MEDIUM", "IN_TRANSIT", "EN_ROUTE", "Dispatched", "Under Review", "ADVISORY"].includes(val)) return "badge-blue";
  return "badge-gray";
}

function badgeHtml(val) {
  return `<span class="badge ${badgeClass(val)}">${String(val).replace(/_/g, " ")}</span>`;
}

function hasRole(...roles) {
  return state.currentUser && roles.includes(state.currentUser.role);
}

function haversineKm(lat1, lng1, lat2, lng2) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return +(2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))).toFixed(1);
}

function addAudit(action, target) {
  state.auditLogs.unshift({
    ts: new Date().toISOString(),
    actor: state.currentUser?.email || "system",
    role: state.currentUser?.role || "system",
    action,
    target,
  });
  state.auditLogs = state.auditLogs.slice(0, 25);
}

function buildBaselineAgentCards(s) {
  const activeInc = s.incidents.filter((i) => i.status !== "RESOLVED");
  const shortages = s.inventory.filter((i) => stockStatus(i) !== "OPTIMAL");
  const availVeh = s.vehicles.filter((v) => v.avail === "AVAILABLE");
  const closedRoads = s.roads.filter((r) => r.status === "CLOSED").length;
  const unverifiedRoads = s.roads.filter((r) => r.status === "UNVERIFIED" || !r.verifiedAt).length;

  return [
    { id: "emergency", name: "Emergency Monitoring Agent", role: "Incident Triage", status: "WARNING", workload: 78, summary: `Monitoring ${activeInc.length} active/contained incidents (${activeInc.filter((i) => i.severity === "CRITICAL").length} CRITICAL).`, rec: "Prioritize EMG-1001 Alibaug Flood (P1-CRITICAL).", source: "SIMULATED_INCIDENT_FEED" },
    { id: "weather", name: "Weather Intelligence Agent", role: "Meteorological Risk", status: "WARNING", workload: 68, summary: `Assessed ${s.weather.length} weather advisories (${s.weather.filter((w) => w.severity === "SEVERE").length} SEVERE).`, rec: "Restrict high-profile trucks in Valsad gale corridor.", source: "SIMULATED_DEMO" },
    { id: "supply", name: "Supply Management Agent", role: "Non-Negative Allocation", status: shortages.length ? "WARNING" : "COMPLETED", workload: 72, summary: `Audited ${s.inventory.length} SKUs; flagged ${shortages.length} low/critical shortages.`, rec: "Allocate 450x Water Jerrycans from WH-MUM-01 to REQ-2001.", source: "WAREHOUSE_INVENTORY_DB" },
    { id: "vehicle", name: "Vehicle Coordination Agent", role: "Fleet Staging", status: "COMPLETED", workload: 58, summary: `Tracking ${s.vehicles.length} vehicles (${availVeh.length} AVAILABLE) via SIMULATED GPS.`, rec: "Stage VEH-01 for Alibaug dispatch.", source: "SIMULATED_VEHICLE_GPS" },
    { id: "route", name: "Route Optimization Agent", role: "Hazard-Aware Routing", status: "WARNING", workload: 64, summary: `Evaluated ${s.roads.length} corridors (${closedRoads} CLOSED, ${unverifiedRoads} UNVERIFIED).`, rec: "Block RD-03; never mark RD-05/RD-07 safe without verification.", source: "ROAD_NETWORK_FEED" },
    { id: "coord", name: "Coordination Agent", role: "Human Approval Gate", status: "COMPLETED", workload: 74, summary: "Unified plan compiled. Critical dispatches strictly gated for commander approval.", rec: "Review pending approval items before dispatch.", source: "ALL_SWARM_AGENTS" },
  ];
}

/* ================= AUTH & SHELL ================= */
function initAuth() {
  document.querySelectorAll(".role-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.getElementById("login-email").value = btn.dataset.email;
      document.getElementById("login-password").value = btn.dataset.pass;
    });
  });

  document.getElementById("login-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const email = document.getElementById("login-email").value.trim().toLowerCase();
    const pass = document.getElementById("login-password").value;
    const found = state.users.find((u) => u.email === email && u.pass === pass && u.active);
    const errEl = document.getElementById("login-error");
    if (!found) {
      errEl.textContent = "Invalid credentials or inactive operator account.";
      errEl.classList.remove("hidden");
      return;
    }
    errEl.classList.add("hidden");
    state.currentUser = { id: found.id, name: found.name, email: found.email, role: found.role };
    addAudit("LOGIN", found.email);
    saveState();
    showApp();
  });

  document.getElementById("logout-btn").addEventListener("click", () => {
    state.currentUser = null;
    saveState();
    showLogin();
  });
}

function showLogin() {
  document.getElementById("login-screen").classList.remove("hidden");
  document.getElementById("app-shell").classList.add("hidden");
}

function showApp() {
  document.getElementById("login-screen").classList.add("hidden");
  document.getElementById("app-shell").classList.remove("hidden");
  document.getElementById("user-name").textContent = state.currentUser.name;
  document.getElementById("user-role").textContent = state.currentUser.role;
  renderPage(currentPage);
}

function initNav() {
  const sidebar = document.getElementById("sidebar");
  const backdrop = document.getElementById("mobile-backdrop");
  const toggleSidebar = (open) => {
    sidebar.classList.toggle("open", open);
    backdrop.classList.toggle("hidden", !open);
  };
  document.getElementById("open-sidebar").addEventListener("click", () => toggleSidebar(true));
  document.getElementById("close-sidebar").addEventListener("click", () => toggleSidebar(false));
  backdrop.addEventListener("click", () => toggleSidebar(false));

  document.querySelectorAll(".nav-item").forEach((btn) => {
    btn.addEventListener("click", () => {
      currentPage = btn.dataset.page;
      document.querySelectorAll(".nav-item").forEach((b) => b.classList.toggle("active", b === btn));
      toggleSidebar(false);
      renderPage(currentPage);
    });
  });
}

/* ================= MODAL ================= */
function openModal(title, html, onBind) {
  document.getElementById("modal-title").textContent = title;
  document.getElementById("modal-body").innerHTML = html;
  document.getElementById("modal-overlay").classList.remove("hidden");
  if (onBind) onBind();
}

function closeModal() {
  document.getElementById("modal-overlay").classList.add("hidden");
}

/* ================= SVG BAR CHART HELPER ================= */
function renderBarChartSvg(items, valueKey, color = "#3B82F6") {
  const max = Math.max(1, ...items.map((x) => x[valueKey]));
  return `<div style="display:flex;flex-direction:column;gap:8px;margin-top:8px;">
    ${items
      .map((item) => {
        const pct = Math.round((item[valueKey] / max) * 100);
        return `<div>
          <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:3px;">
            <span>${item.label}</span>
            <span class="mono">${item[valueKey].toLocaleString()}</span>
          </div>
          <div class="progress-track">
            <div class="progress-fill" style="width:${pct}%;background:${color};"></div>
          </div>
        </div>`;
      })
      .join("")}
  </div>`;
}

/* ================= PAGE RENDERER ================= */
function renderPage(page) {
  if (leafletMap) {
    leafletMap.remove();
    leafletMap = null;
  }
  const root = document.getElementById("page-root");
  const handlers = {
    dashboard: renderDashboard,
    emergencies: renderEmergencies,
    map: renderMap,
    "ai-command": renderAiCommand,
    inventory: renderInventory,
    requests: renderRequests,
    vehicles: renderVehicles,
    routes: renderRoutes,
    analytics: renderAnalytics,
    users: renderUsers,
    settings: renderSettings,
  };
  (handlers[page] || renderDashboard)(root);
}

/* 1. OVERVIEW DASHBOARD */
function renderDashboard(root) {
  const activeEmg = state.incidents.filter((i) => i.status !== "RESOLVED").length;
  const critEmg = state.incidents.filter((i) => i.status !== "RESOLVED" && i.severity === "CRITICAL").length;
  const availVeh = state.vehicles.filter((v) => v.avail === "AVAILABLE").length;
  const totalInv = state.inventory.reduce((sum, i) => sum + Math.max(0, i.avail), 0);
  const pendingReq = state.requests.filter((r) => ["Pending", "Under Review", "Approved"].includes(r.status)).length;
  const delivered = state.requests.filter((r) => r.status === "Delivered").length;
  const pendingAppr = state.approvals.filter((a) => a.status === "PENDING_APPROVAL").length;

  const emgByType = ["flood", "cyclone", "earthquake", "fire", "supply_disruption"].map((t) => ({
    label: t.replace("_", " ").toUpperCase(),
    val: state.incidents.filter((i) => i.type === t).length,
  }));

  const supplyByCat = ["Food", "Drinking water", "Medical supplies", "Emergency kits", "Clothing", "Rescue equipment"].map((c) => ({
    label: c,
    val: state.inventory.filter((i) => i.category === c).reduce((a, b) => a + b.avail, 0),
  }));

  const vehByAvail = ["AVAILABLE", "IN_TRANSIT", "MAINTENANCE"].map((st) => ({
    label: st.replace("_", " "),
    val: state.vehicles.filter((v) => v.avail === st).length,
  }));

  const reqStages = ["Pending", "Under Review", "Approved", "Dispatched", "Delivered"].map((st) => ({
    label: st,
    val: state.requests.filter((r) => r.status === st).length,
  }));

  root.innerHTML = `
    <div class="page-header">
      <div>
        <h1>Operations Overview</h1>
        <p>Live computed metrics across emergencies, inventory, fleet, and human approval gates</p>
      </div>
      <button class="btn btn-primary" onclick="currentPage='ai-command';document.querySelector('[data-page=ai-command]').click();">🤖 Open AI Command Center</button>
    </div>

    <div class="grid-4">
      <div class="glass-card kpi-card"><div><div class="kpi-label">Active Emergencies</div><div class="kpi-val">${activeEmg}</div><div class="kpi-sub">${critEmg} CRITICAL</div></div><div class="kpi-icon">🚨</div></div>
      <div class="glass-card kpi-card"><div><div class="kpi-label">Available Vehicles</div><div class="kpi-val">${availVeh} / ${state.vehicles.length}</div><div class="kpi-sub">Simulated GPS active</div></div><div class="kpi-icon">🚚</div></div>
      <div class="glass-card kpi-card"><div><div class="kpi-label">Total Inventory</div><div class="kpi-val">${totalInv.toLocaleString()}</div><div class="kpi-sub">Across 4 depots</div></div><div class="kpi-icon">📦</div></div>
      <div class="glass-card kpi-card"><div><div class="kpi-label">Pending Requests</div><div class="kpi-val">${pendingReq}</div><div class="kpi-sub">${delivered} Delivered</div></div><div class="kpi-icon">📋</div></div>
      <div class="glass-card kpi-card"><div><div class="kpi-label">Weather Alerts</div><div class="kpi-val">${state.weather.length}</div><div class="kpi-sub">Simulated &amp; live ready</div></div><div class="kpi-icon">⛈️</div></div>
      <div class="glass-card kpi-card"><div><div class="kpi-label">Approval Queue</div><div class="kpi-val">${pendingAppr}</div><div class="kpi-sub">Mandatory human sign-off</div></div><div class="kpi-icon">🛡️</div></div>
    </div>

    <div class="grid-2">
      <div class="glass-card card-pad"><h3>Emergency Activity by Type</h3>${renderBarChartSvg(emgByType, "val", "#EF4444")}</div>
      <div class="glass-card card-pad"><h3>Supply Distribution by Category</h3>${renderBarChartSvg(supplyByCat, "val", "#3B82F6")}</div>
      <div class="glass-card card-pad"><h3>Vehicle Utilization</h3>${renderBarChartSvg(vehByAvail, "val", "#22C55E")}</div>
      <div class="glass-card card-pad"><h3>Delivery Completion Pipeline</h3>${renderBarChartSvg(reqStages, "val", "#38BDF8")}</div>
    </div>

    <div class="grid-3">
      <div class="glass-card card-pad">
        <h3 style="margin-bottom:10px;">Recent Emergency Reports</h3>
        <div class="form-stack">
          ${state.incidents.slice(0, 4).map((i) => `
            <div class="sub-box">
              <div style="display:flex;justify-content:space-between;align-items:center;">
                <span class="mono" style="color:#60a5fa;font-size:12px;">${i.code}</span>
                ${badgeHtml(i.severity)}
              </div>
              <div style="font-weight:600;font-size:13px;margin-top:4px;">${i.title}</div>
              <div class="muted-text" style="font-size:12px;">${i.location} • ~${i.affected.toLocaleString()} affected</div>
            </div>
          `).join("")}
        </div>
      </div>

      <div class="glass-card card-pad">
        <h3 style="margin-bottom:10px;">Priority Alerts</h3>
        <div class="form-stack">
          ${state.inventory.filter((i) => stockStatus(i) !== "OPTIMAL").slice(0, 3).map((i) => `
            <div class="alert alert-amber">${stockStatus(i).replace("_", " ")}: <strong>${i.name}</strong> (${i.avail}/${i.req})</div>
          `).join("")}
          ${state.approvals.filter((a) => a.status === "PENDING_APPROVAL").map((a) => `
            <div class="alert alert-red">APPROVAL GATE: ${a.title}</div>
          `).join("")}
        </div>
      </div>

      <div class="glass-card card-pad">
        <h3 style="margin-bottom:10px;">Recent Agent Activity</h3>
        <div class="form-stack">
          ${state.swarmMessages.slice(0, 4).map((m) => `
            <div class="sub-box" style="font-size:12px;">
              <div style="color:#60a5fa;font-weight:600;">${m.from} → ${m.to}</div>
              <div style="margin-top:3px;">${m.text}</div>
            </div>
          `).join("")}
        </div>
      </div>
    </div>
  `;
}

/* 2. EMERGENCY MONITORING */
function renderEmergencies(root) {
  const canEdit = hasRole("admin", "commander", "logistics");
  const canResolve = hasRole("admin", "commander");

  root.innerHTML = `
    <div class="page-header">
      <div><h1>Emergency Monitoring</h1><p>Incident severity classification &amp; weather risk intelligence</p></div>
      ${canEdit ? `<button id="btn-new-emg" class="btn btn-danger">+ Report Emergency Incident</button>` : ""}
    </div>

    <div class="grid-2">
      ${state.incidents.map((inc) => `
        <div class="glass-card card-pad form-stack">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;">
            <div><span class="mono" style="color:#60a5fa;font-weight:700;">${inc.code}</span> ${badgeHtml(inc.type)} ${inc.simulated ? badgeHtml("SIMULATED") : ""}</div>
            <div>${badgeHtml(inc.severity)} ${badgeHtml(inc.status)}</div>
          </div>
          <h3>${inc.title}</h3>
          <div class="muted-text">${inc.location} (${inc.lat.toFixed(3)}, ${inc.lng.toFixed(3)}) • Affected: <strong>${inc.affected.toLocaleString()}</strong></div>
          <p style="font-size:13px;">${inc.desc}</p>
          <div class="alert alert-blue"><strong>AI Triage:</strong> ${inc.aiSummary}</div>
          ${canResolve && inc.status !== "RESOLVED" ? `
            <div style="display:flex;gap:8px;">
              ${inc.status !== "CONTAINED" ? `<button class="btn btn-sm btn-outline" onclick="updateEmergencyStatus(${inc.id}, 'CONTAINED')">Mark Contained</button>` : ""}
              <button class="btn btn-sm btn-success" onclick="updateEmergencyStatus(${inc.id}, 'RESOLVED')">Mark Resolved</button>
            </div>` : ""}
        </div>
      `).join("")}
    </div>

    <div class="glass-card card-pad">
      <h3 style="margin-bottom:12px;">⛈️ Weather Intelligence Advisories</h3>
      <div class="grid-3">
        ${state.weather.map((w) => `
          <div class="sub-box form-stack">
            <div style="display:flex;justify-content:space-between;">
              <span class="mono muted-text">${w.code} • ${w.source}</span>
              ${badgeHtml(w.severity)}
            </div>
            <strong>${w.type} (${w.region})</strong>
            <div class="mono muted-text" style="font-size:12px;">Wind ${w.wind} km/h • Rain ${w.rain} mm • ${w.temp}°C</div>
            <ul style="padding-left:16px;font-size:12px;color:#fdba74;">${w.precautions.map((p) => `<li>${p}</li>`).join("")}</ul>
          </div>
        `).join("")}
      </div>
    </div>
  `;

  const btn = document.getElementById("btn-new-emg");
  if (btn) {
    btn.addEventListener("click", () => {
      openModal("Report Emergency Incident", `
        <form id="emg-form" class="form-stack">
          <label class="field"><span>Title</span><input id="emg-title" required /></label>
          <div class="grid-2">
            <label class="field"><span>Type</span><select id="emg-type"><option value="flood">Flood</option><option value="earthquake">Earthquake</option><option value="cyclone">Cyclone</option><option value="fire">Fire</option><option value="supply_disruption">Supply Disruption</option></select></label>
            <label class="field"><span>Severity</span><select id="emg-sev"><option>CRITICAL</option><option>HIGH</option><option>MEDIUM</option><option>LOW</option></select></label>
          </div>
          <label class="field"><span>Location</span><input id="emg-loc" required /></label>
          <div class="grid-3">
            <label class="field"><span>Lat</span><input id="emg-lat" type="number" step="0.0001" value="19.076" required /></label>
            <label class="field"><span>Lng</span><input id="emg-lng" type="number" step="0.0001" value="72.8777" required /></label>
            <label class="field"><span>Affected Pop.</span><input id="emg-pop" type="number" min="0" value="5000" required /></label>
          </div>
          <label class="field"><span>Description</span><textarea id="emg-desc" rows="3" required></textarea></label>
          <button class="btn btn-danger" type="submit">Submit Incident</button>
        </form>
      `, () => {
        document.getElementById("emg-form").addEventListener("submit", (e) => {
          e.preventDefault();
          const code = "EMG-" + Math.floor(1100 + Math.random() * 8800);
          state.incidents.unshift({
            id: Date.now(),
            code,
            title: document.getElementById("emg-title").value,
            type: document.getElementById("emg-type").value,
            severity: document.getElementById("emg-sev").value,
            status: "ACTIVE",
            location: document.getElementById("emg-loc").value,
            lat: parseFloat(document.getElementById("emg-lat").value),
            lng: parseFloat(document.getElementById("emg-lng").value),
            affected: parseInt(document.getElementById("emg-pop").value, 10) || 0,
            desc: document.getElementById("emg-desc").value,
            aiSummary: "Pending AI swarm triage.",
            simulated: true,
            reportedAt: new Date().toISOString(),
          });
          addAudit("CREATE_INCIDENT", code);
          saveState();
          closeModal();
          renderEmergencies(root);
        });
      });
    });
  }
}

window.updateEmergencyStatus = function (id, status) {
  const inc = state.incidents.find((i) => i.id === id);
  if (inc) {
    inc.status = status;
    addAudit("UPDATE_INCIDENT", `${inc.code} -> ${status}`);
    saveState();
    renderPage("emergencies");
  }
};

/* 3. LIVE EMERGENCY MAP */
function renderMap(root) {
  const canSim = hasRole("admin", "commander", "logistics");
  root.innerHTML = `
    <div class="page-header">
      <div><h1>Live Emergency Map</h1><p>OpenStreetMap tactical overlay • Vehicle positions explicitly labeled SIMULATED GPS</p></div>
      ${canSim ? `<button class="btn btn-primary" onclick="stepVehicleSimulation(true)">🧭 Step Simulated Vehicle GPS</button>` : ""}
    </div>
    <div class="map-layout">
      <div class="glass-card" style="overflow:hidden;">
        <div id="rescue-map"></div>
      </div>
      <div class="glass-card card-pad form-stack">
        <h3>Selected Incident Intel</h3>
        <div id="map-selected-panel" class="form-stack">
          <div class="muted-text">Click any incident marker on the map to inspect details.</div>
        </div>
        <div class="alert alert-amber" style="font-size:11.5px;">
          Simulated GPS markers and demo incident pins are clearly labeled and must not be treated as live field telemetry.
        </div>
      </div>
    </div>
  `;

  if (typeof L === "undefined") {
    document.getElementById("rescue-map").innerHTML = `<div style="padding:30px;text-align:center;" class="muted-text">Leaflet CDN unreachable offline. Connect to internet to render OpenStreetMap tiles.</div>`;
    return;
  }

  leafletMap = L.map("rescue-map").setView([19.1, 73.15], 7);
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: "&copy; OpenStreetMap contributors",
  }).addTo(leafletMap);

  const sevColors = { CRITICAL: "#EF4444", HIGH: "#F97316", MEDIUM: "#3B82F6", LOW: "#22C55E" };

  state.roads.forEach((r) => {
    const color = r.status === "CLOSED" ? "#EF4444" : r.status === "UNVERIFIED" ? "#F59E0B" : r.status === "OPEN" ? "#22C55E" : "#F97316";
    L.polyline([[r.oLat, r.oLng], [r.dLat, r.dLng]], {
      color,
      weight: r.status === "CLOSED" ? 5 : 3,
      dashArray: r.status === "CLOSED" || r.status === "UNVERIFIED" ? "8 6" : null,
    }).bindPopup(`<b>${r.code}: ${r.name}</b><br/>Status: ${r.status}<br/>${r.note}`).addTo(leafletMap);
  });

  state.warehouses.forEach((w) => {
    L.circleMarker([w.lat, w.lng], { radius: 8, color: "#38BDF8", fillColor: "#38BDF8", fillOpacity: 0.85 })
      .bindPopup(`<b>WAREHOUSE ${w.code}</b><br/>${w.name} (${w.city})`)
      .addTo(leafletMap);
  });

  state.facilities.forEach((f) => {
    const col = f.type === "HOSPITAL" ? "#EC4899" : "#22C55E";
    L.circleMarker([f.lat, f.lng], { radius: 7, color: col, fillColor: col, fillOpacity: 0.8 })
      .bindPopup(`<b>${f.type}: ${f.code}</b><br/>${f.name}`)
      .addTo(leafletMap);
  });

  state.vehicles.forEach((v) => {
    L.circleMarker([v.lat, v.lng], { radius: 7, color: "#A855F7", fillColor: "#A855F7", fillOpacity: 0.9 })
      .bindPopup(`<b>${v.code} (${v.type})</b><br/><span style="color:#fbbf24">SIMULATED GPS</span><br/>Status: ${v.avail} (${v.delivery})`)
      .addTo(leafletMap);
  });

  state.incidents.forEach((inc) => {
    const col = sevColors[inc.severity] || "#3B82F6";
    const m = L.circleMarker([inc.lat, inc.lng], { radius: 10, color: "#fff", weight: 2, fillColor: col, fillOpacity: 0.95 })
      .bindPopup(`<b>${inc.code} (${inc.severity})</b><br/>${inc.title}<br/>${inc.location}`)
      .addTo(leafletMap);
    m.on("click", () => {
      document.getElementById("map-selected-panel").innerHTML = `
        <div><span class="mono" style="color:#60a5fa;">${inc.code}</span> ${badgeHtml(inc.severity)}</div>
        <strong>${inc.title}</strong>
        <div class="muted-text" style="font-size:12px;">${inc.location} • ~${inc.affected.toLocaleString()} affected</div>
        <p style="font-size:12px;">${inc.desc}</p>
        <div class="alert alert-blue" style="font-size:12px;">${inc.aiSummary}</div>
      `;
    });
  });
}

/* 4. AI COMMAND CENTER */
function renderAiCommand(root) {
  const canRun = hasRole("admin", "commander", "logistics");
  const canApprove = hasRole("admin", "commander");

  root.innerHTML = `
    <div class="page-header">
      <div><h1>AI Command Center</h1><p>6-agent autonomous swarm with deterministic rule-based engine &amp; human approval gate</p></div>
      ${canRun ? `<button id="btn-run-swarm" class="btn btn-primary">▶ RUN AI EMERGENCY ANALYSIS</button>` : ""}
    </div>

    <div class="glass-card card-pad form-stack">
      <div class="muted-label">AGENT EXECUTION PIPELINE</div>
      <div id="swarm-pipeline" class="pipeline">
        <span class="pipe-node">Emergency Agent</span> →
        <span class="pipe-node">Weather Agent</span> →
        <span class="pipe-node">Supply Agent</span> →
        <span class="pipe-node">Vehicle Agent</span> →
        <span class="pipe-node">Route Agent</span> →
        <span class="pipe-node">Coordination Agent</span>
      </div>
    </div>

    <div class="grid-3">
      ${state.agentCards.map((ag) => `
        <div class="glass-card card-pad form-stack">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;">
            <div><strong>${ag.name}</strong><div class="muted-text" style="font-size:11px;">${ag.role}</div></div>
            ${badgeHtml(ag.status)}
          </div>
          <div>
            <div style="display:flex;justify-content:space-between;font-size:11px;" class="muted-text"><span>Workload</span><span class="mono">${ag.workload}%</span></div>
            <div class="progress-track"><div class="progress-fill" style="width:${ag.workload}%"></div></div>
          </div>
          <p style="font-size:12.5px;">${ag.summary}</p>
          <div class="sub-box" style="font-size:12px;"><strong style="color:#60a5fa;">Recommendation:</strong> ${ag.rec}</div>
          <div class="mono muted-text" style="font-size:10.5px;">Source: ${ag.source}</div>
        </div>
      `).join("")}
    </div>

    <div class="grid-2">
      <div class="glass-card card-pad form-stack">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <h3>🛡️ Human-in-the-Loop Approval Gate</h3>
          ${badgeHtml("NO AUTO-DISPATCH")}
        </div>
        ${state.approvals.map((apr) => `
          <div class="sub-box form-stack">
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <span class="mono" style="color:#60a5fa;font-size:12px;">${apr.code}</span>
              <div>${badgeHtml(apr.risk)} ${badgeHtml(apr.status)}</div>
            </div>
            <strong>${apr.title}</strong>
            <p class="muted-text" style="font-size:12px;">${apr.rationale}</p>
            ${apr.status === "PENDING_APPROVAL" && canApprove ? `
              <div style="display:flex;gap:8px;">
                <button class="btn btn-sm btn-success" onclick="reviewSwarmApproval(${apr.id}, 'APPROVED')">✓ Approve &amp; Dispatch</button>
                <button class="btn btn-sm btn-danger" onclick="reviewSwarmApproval(${apr.id}, 'REJECTED')">✕ Reject</button>
              </div>` : `<div class="muted-text" style="font-size:11px;">Reviewed by: ${apr.reviewedBy || "Pending"}</div>`}
          </div>
        `).join("")}
      </div>

      <div class="glass-card card-pad form-stack">
        <h3>💬 Agent Communication History</h3>
        ${state.swarmMessages.map((m) => `
          <div class="sub-box" style="font-size:12px;">
            <div style="display:flex;justify-content:space-between;color:#60a5fa;font-weight:600;">
              <span>${m.from} → ${m.to}</span>
              <span class="mono muted-text">${m.type}</span>
            </div>
            <div style="margin-top:4px;">${m.text}</div>
          </div>
        `).join("")}
      </div>
    </div>
  `;

  const runBtn = document.getElementById("btn-run-swarm");
  if (runBtn) {
    runBtn.addEventListener("click", async () => {
      runBtn.disabled = true;
      runBtn.textContent = "⏳ EXECUTING 6-AGENT SWARM...";
      const nodes = document.querySelectorAll("#swarm-pipeline .pipe-node");
      for (let i = 0; i < nodes.length; i++) {
        nodes[i].classList.add("running");
        await new Promise((r) => setTimeout(r, 220));
        nodes[i].classList.remove("running");
      }

      // Optional live Open-Meteo check if enabled
      let weatherNote = "Evaluated simulated weather advisories.";
      if (state.settings.liveWeatherEnabled && state.incidents[0]) {
        try {
          const inc = state.incidents[0];
          const res = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${inc.lat}&longitude=${inc.lng}&current=temperature_2m,precipitation,wind_speed_10m`);
          const json = await res.json();
          if (json.current) {
            weatherNote = `LIVE Open-Meteo (${inc.location}): ${json.current.temperature_2m}°C, wind ${json.current.wind_speed_10m} km/h, rain ${json.current.precipitation} mm.`;
          }
        } catch (_) {
          weatherNote = "Live Open-Meteo unreachable; fell back to SIMULATED_DEMO alerts.";
        }
      }

      // Non-negative allocation check + approval queueing for pending requests
      const pendingReqs = state.requests.filter((r) => ["Pending", "Under Review"].includes(r.status));
      let queuedCount = 0;
      pendingReqs.forEach((req) => {
        const already = state.approvals.some((a) => a.reqId === req.id && a.status === "PENDING_APPROVAL");
        const item = state.inventory.find((i) => i.id === req.itemId) || state.inventory.find((i) => i.avail > 0);
        const veh = state.vehicles.find((v) => v.avail === "AVAILABLE");
        if (!already && item && item.avail > 0) {
          const allocQty = Math.min(req.qty, item.avail);
          state.approvals.unshift({
            id: Date.now() + Math.floor(Math.random() * 999),
            code: "APR-" + Math.random().toString(36).slice(2, 7).toUpperCase(),
            reqId: req.id,
            itemId: item.id,
            qty: allocQty,
            vehId: veh ? veh.id : null,
            title: `Authorize Dispatch for ${req.code} → ${req.location}`,
            risk: req.priority === "CRITICAL" ? "CRITICAL" : "HIGH",
            rationale: `Swarm recommends ${allocQty}× ${item.name} via ${veh ? veh.code : "next available vehicle"}. Human authorization required.`,
            status: "PENDING_APPROVAL",
            reviewedBy: null,
            ts: new Date().toISOString(),
          });
          queuedCount++;
        }
      });

      state.agentCards = buildBaselineAgentCards(state);
      state.agentCards[1].summary = weatherNote;
      state.swarmMessages.unshift({
        from: "Coordination Agent",
        to: "Human Incident Commander",
        type: "SWARM_RUN_COMPLETE",
        text: `Completed 6-agent sweep. ${queuedCount} new approval item(s) queued; 0 auto-dispatched.`,
      });
      document.getElementById("telemetry-feed").textContent = "Feed: SWARM ANALYSIS COMPLETED";
      addAudit("RUN_AI_SWARM", `Queued ${queuedCount} approvals`);
      saveState();
      renderAiCommand(root);
    });
  }
}

window.reviewSwarmApproval = function (id, decision) {
  const apr = state.approvals.find((a) => a.id === id);
  if (!apr || apr.status !== "PENDING_APPROVAL") return;

  if (decision === "APPROVED") {
    const item = state.inventory.find((i) => i.id === apr.itemId);
    if (item) {
      if (item.avail < apr.qty) {
        alert(`Negative inventory prevented: ${item.name} only has ${item.avail} available.`);
        return;
      }
      item.avail -= apr.qty;
    }
    const req = state.requests.find((r) => r.id === apr.reqId);
    const veh = state.vehicles.find((v) => v.id === apr.vehId);
    if (veh && req) {
      veh.avail = "IN_TRANSIT";
      veh.delivery = "EN_ROUTE";
      veh.dest = req.location;
      veh.dLat = req.lat;
      veh.dLng = req.lng;
    }
    if (req) {
      req.status = veh ? "Dispatched" : "Approved";
      req.vehicleId = veh ? veh.id : req.vehicleId;
      req.history.push({ ts: new Date().toISOString(), actor: state.currentUser.email, action: "HUMAN_APPROVED", note: `Approved via ${apr.code}` });
    }
  }
  apr.status = decision;
  apr.reviewedBy = state.currentUser.email;
  addAudit(`APPROVAL_${decision}`, apr.code);
  saveState();
  renderPage("ai-command");
};

/* 5. SUPPLY INVENTORY */
function renderInventory(root) {
  const canEdit = hasRole("admin", "commander", "logistics");
  const canDelete = hasRole("admin", "commander");
  const whMap = Object.fromEntries(state.warehouses.map((w) => [w.id, w.name]));

  root.innerHTML = `
    <div class="page-header">
      <div><h1>Supply Inventory</h1><p>Warehouse stock management with non-negative quantity enforcement</p></div>
      ${canEdit ? `<button id="btn-add-inv" class="btn btn-primary">+ Add Supply SKU</button>` : ""}
    </div>
    <div class="glass-card toolbar">
      <input id="inv-search" placeholder="Search SKU or name..." style="flex:1;min-width:180px;" />
      <select id="inv-cat"><option value="">All Categories</option><option>Food</option><option>Drinking water</option><option>Medical supplies</option><option>Emergency kits</option><option>Clothing</option><option>Rescue equipment</option></select>
      <select id="inv-wh"><option value="">All Warehouses</option>${state.warehouses.map((w) => `<option value="${w.id}">${w.name}</option>`).join("")}</select>
    </div>
    <div class="glass-card table-wrap">
      <table>
        <thead><tr><th>Product ID</th><th>Name</th><th>Category</th><th>Available</th><th>Required</th><th>Warehouse</th><th>Status</th>${canEdit ? "<th>Actions</th>" : ""}</tr></thead>
        <tbody id="inv-tbody"></tbody>
      </table>
    </div>
  `;

  const paintRows = () => {
    const q = document.getElementById("inv-search").value.toLowerCase();
    const cat = document.getElementById("inv-cat").value;
    const wh = document.getElementById("inv-wh").value;
    const filtered = state.inventory.filter((i) =>
      (!q || i.name.toLowerCase().includes(q) || i.productId.toLowerCase().includes(q)) &&
      (!cat || i.category === cat) &&
      (!wh || String(i.warehouseId) === wh)
    );
    document.getElementById("inv-tbody").innerHTML = filtered.map((i) => `
      <tr>
        <td class="mono" style="color:#60a5fa;">${i.productId}</td>
        <td><strong>${i.name}</strong></td>
        <td>${i.category}</td>
        <td class="mono">${i.avail.toLocaleString()} ${i.unit}</td>
        <td class="mono muted-text">${i.req.toLocaleString()}</td>
        <td>${whMap[i.warehouseId] || "Warehouse"}</td>
        <td>${badgeHtml(stockStatus(i))}</td>
        ${canEdit ? `<td>
          <button class="btn btn-sm btn-outline" onclick="restockItem(${i.id})">+100</button>
          ${canDelete ? `<button class="btn btn-sm btn-danger" onclick="deleteInv(${i.id})">Del</button>` : ""}
        </td>` : ""}
      </tr>
    `).join("");
  };

  ["inv-search", "inv-cat", "inv-wh"].forEach((id) => document.getElementById(id).addEventListener("input", paintRows));
  paintRows();

  const addBtn = document.getElementById("btn-add-inv");
  if (addBtn) {
    addBtn.addEventListener("click", () => {
      openModal("Add Supply SKU", `
        <form id="inv-form" class="form-stack">
          <label class="field"><span>Product Name</span><input id="f-name" required /></label>
          <div class="grid-2">
            <label class="field"><span>Category</span><select id="f-cat"><option>Food</option><option>Drinking water</option><option>Medical supplies</option><option>Emergency kits</option><option>Clothing</option><option>Rescue equipment</option></select></label>
            <label class="field"><span>Warehouse</span><select id="f-wh">${state.warehouses.map((w) => `<option value="${w.id}">${w.name}</option>`).join("")}</select></label>
          </div>
          <div class="grid-2">
            <label class="field"><span>Available Qty (≥ 0)</span><input id="f-avail" type="number" min="0" value="250" required /></label>
            <label class="field"><span>Required Qty</span><input id="f-req" type="number" min="0" value="200" required /></label>
          </div>
          <button class="btn btn-primary" type="submit">Save SKU</button>
        </form>
      `, () => {
        document.getElementById("inv-form").addEventListener("submit", (e) => {
          e.preventDefault();
          const pid = "SUP-" + Math.floor(200 + Math.random() * 799);
          state.inventory.push({
            id: Date.now(),
            productId: pid,
            name: document.getElementById("f-name").value,
            category: document.getElementById("f-cat").value,
            avail: Math.max(0, parseInt(document.getElementById("f-avail").value, 10) || 0),
            req: Math.max(0, parseInt(document.getElementById("f-req").value, 10) || 0),
            unit: "units",
            warehouseId: parseInt(document.getElementById("f-wh").value, 10),
            expiry: "2028-06-30",
          });
          addAudit("CREATE_INVENTORY", pid);
          saveState();
          closeModal();
          renderInventory(root);
        });
      });
    });
  }
}

window.restockItem = function (id) {
  const item = state.inventory.find((i) => i.id === id);
  if (item) {
    item.avail += 100;
    addAudit("RESTOCK_SKU", `${item.productId} +100`);
    saveState();
    renderPage("inventory");
  }
};

window.deleteInv = function (id) {
  if (!confirm("Delete this inventory SKU?")) return;
  state.inventory = state.inventory.filter((i) => i.id !== id);
  saveState();
  renderPage("inventory");
};

/* 6. EMERGENCY REQUESTS */
function renderRequests(root) {
  const canCreate = hasRole("admin", "commander", "logistics");
  const canApprove = hasRole("admin", "commander");

  root.innerHTML = `
    <div class="page-header">
      <div><h1>Emergency Requests</h1><p>Lifecycle: Pending → Under Review → Approved → Dispatched → Delivered</p></div>
      ${canCreate ? `<button id="btn-new-req" class="btn btn-primary">+ New Request</button>` : ""}
    </div>
    <div class="form-stack">
      ${state.requests.map((r) => `
        <div class="glass-card card-pad form-stack">
          <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px;align-items:center;">
            <div><span class="mono" style="color:#60a5fa;font-weight:700;">${r.code}</span> ${badgeHtml(r.priority)} ${badgeHtml(r.status)}</div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              ${canApprove && ["Pending", "Under Review"].includes(r.status) ? `
                <button class="btn btn-sm btn-success" onclick="transitionReq(${r.id}, 'Approved')">Approve</button>
                <button class="btn btn-sm btn-danger" onclick="transitionReq(${r.id}, 'Rejected')">Reject</button>` : ""}
              ${canCreate && r.status === "Approved" ? `<button class="btn btn-sm btn-primary" onclick="transitionReq(${r.id}, 'Dispatched')">Dispatch</button>` : ""}
              ${canCreate && r.status === "Dispatched" ? `<button class="btn btn-sm btn-success" onclick="transitionReq(${r.id}, 'Delivered')">Mark Delivered</button>` : ""}
            </div>
          </div>
          <div><strong>${r.qty}× ${r.supplies}</strong> → ${r.location}</div>
          <div class="muted-text" style="font-size:12.5px;">${r.desc}</div>
        </div>
      `).join("")}
    </div>
  `;

  const btn = document.getElementById("btn-new-req");
  if (btn) {
    btn.addEventListener("click", () => {
      openModal("Create Emergency Request", `
        <form id="req-form" class="form-stack">
          <label class="field"><span>Incident Location</span><input id="rq-loc" required /></label>
          <div class="grid-2">
            <label class="field"><span>Priority</span><select id="rq-pri"><option>CRITICAL</option><option>HIGH</option><option>MEDIUM</option><option>LOW</option></select></label>
            <label class="field"><span>Quantity</span><input id="rq-qty" type="number" min="1" value="100" required /></label>
          </div>
          <label class="field"><span>Required Supplies</span><input id="rq-sup" required /></label>
          <label class="field"><span>Description</span><textarea id="rq-desc" rows="2" required></textarea></label>
          <button class="btn btn-primary" type="submit">Submit Request</button>
        </form>
      `, () => {
        document.getElementById("req-form").addEventListener("submit", (e) => {
          e.preventDefault();
          const code = "REQ-" + Math.floor(2100 + Math.random() * 7800);
          state.requests.unshift({
            id: Date.now(),
            code,
            location: document.getElementById("rq-loc").value,
            lat: 19.076,
            lng: 72.8777,
            type: "flood",
            priority: document.getElementById("rq-pri").value,
            supplies: document.getElementById("rq-sup").value,
            qty: parseInt(document.getElementById("rq-qty").value, 10) || 1,
            itemId: 1,
            warehouseId: 1,
            vehicleId: null,
            status: "Pending",
            desc: document.getElementById("rq-desc").value,
            history: [{ ts: new Date().toISOString(), actor: state.currentUser.email, action: "CREATED", note: "Logged." }],
          });
          addAudit("CREATE_REQUEST", code);
          saveState();
          closeModal();
          renderRequests(root);
        });
      });
    });
  }
}

window.transitionReq = function (id, nextStatus) {
  const req = state.requests.find((r) => r.id === id);
  if (!req) return;
  if (nextStatus === "Dispatched") {
    const item = state.inventory.find((i) => i.id === req.itemId);
    if (item) {
      if (item.avail < req.qty) {
        alert(`Negative inventory prevented: only ${item.avail} available.`);
        return;
      }
      item.avail -= req.qty;
    }
  }
  req.status = nextStatus;
  req.history.push({ ts: new Date().toISOString(), actor: state.currentUser.email, action: nextStatus.toUpperCase(), note: "Status updated." });
  addAudit("REQUEST_" + nextStatus.toUpperCase(), req.code);
  saveState();
  renderPage("requests");
};

/* 7. VEHICLE MANAGEMENT */
function renderVehicles(root) {
  const canManage = hasRole("admin", "commander", "logistics");
  root.innerHTML = `
    <div class="page-header">
      <div><h1>Vehicle Management</h1><p>Demonstration fleet telemetry explicitly labeled SIMULATED GPS</p></div>
      ${canManage ? `
        <div style="display:flex;gap:8px;">
          <button class="btn btn-outline" onclick="stepVehicleSimulation(false)">🧭 Simulate Movement Step</button>
          <button id="btn-reg-veh" class="btn btn-primary">+ Register Vehicle</button>
        </div>` : ""}
    </div>
    <div class="grid-3">
      ${state.vehicles.map((v) => `
        <div class="glass-card card-pad form-stack">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;">
            <div><strong class="mono">${v.code}</strong><div class="muted-text" style="font-size:12px;">${v.type}</div></div>
            <div>${badgeHtml(v.avail)} ${badgeHtml(v.delivery)}</div>
          </div>
          <div style="font-size:12.5px;">
            <div>Operator: <strong>${v.operator}</strong></div>
            <div>Capacity: <span class="mono">${v.capacity} units</span></div>
            <div>Location: ${v.loc}</div>
            <div class="mono" style="color:#fcd34d;font-size:11px;margin-top:4px;">SIMULATED GPS: ${v.lat.toFixed(4)}, ${v.lng.toFixed(4)}</div>
            ${v.dest ? `<div style="color:#93c5fd;">Destination: ${v.dest}</div>` : ""}
          </div>
        </div>
      `).join("")}
    </div>
  `;

  const regBtn = document.getElementById("btn-reg-veh");
  if (regBtn) {
    regBtn.addEventListener("click", () => {
      openModal("Register Vehicle", `
        <form id="veh-form" class="form-stack">
          <label class="field"><span>Vehicle Type</span><select id="v-type"><option>Relief Truck</option><option>4x4 Rescue SUV</option><option>Medical Ambulance</option><option>Cargo Helicopter</option><option>Rescue Boat</option></select></label>
          <label class="field"><span>Operator Name</span><input id="v-op" required /></label>
          <label class="field"><span>Capacity (units)</span><input id="v-cap" type="number" min="50" value="800" required /></label>
          <button class="btn btn-primary" type="submit">Register</button>
        </form>
      `, () => {
        document.getElementById("veh-form").addEventListener("submit", (e) => {
          e.preventDefault();
          const code = "VEH-" + Math.floor(10 + Math.random() * 89);
          state.vehicles.push({
            id: Date.now(),
            code,
            type: document.getElementById("v-type").value,
            operator: document.getElementById("v-op").value,
            capacity: parseInt(document.getElementById("v-cap").value, 10) || 500,
            loc: "Mumbai Central Relief Depot",
            lat: 19.076,
            lng: 72.8777,
            avail: "AVAILABLE",
            delivery: "IDLE",
            simGps: true,
            updated: new Date().toISOString(),
          });
          addAudit("REGISTER_VEHICLE", code);
          saveState();
          closeModal();
          renderVehicles(root);
        });
      });
    });
  }
}

window.stepVehicleSimulation = function (onMap) {
  state.vehicles.forEach((v) => {
    if (v.avail === "IN_TRANSIT" && v.dLat != null) {
      const dLat = v.dLat - v.lat;
      const dLng = v.dLng - v.lng;
      if (Math.abs(dLat) < 0.02 && Math.abs(dLng) < 0.02) {
        v.lat = v.dLat;
        v.lng = v.dLng;
        v.loc = v.dest;
        v.avail = "AVAILABLE";
        v.delivery = "DELIVERED";
      } else {
        v.lat = +(v.lat + dLat * 0.3).toFixed(4);
        v.lng = +(v.lng + dLng * 0.3).toFixed(4);
      }
      v.updated = new Date().toISOString();
    }
  });
  addAudit("SIMULATE_GPS_STEP", "In-transit vehicles");
  saveState();
  renderPage(onMap ? "map" : "vehicles");
};

/* 8. ROUTE OPTIMIZATION */
function renderRoutes(root) {
  root.innerHTML = `
    <div class="page-header">
      <div><h1>Route Optimization</h1><p>Missing, stale (&gt;24h), or unverified roads are NEVER labeled safe</p></div>
    </div>
    <form id="route-form" class="glass-card card-pad form-stack">
      <div class="grid-3">
        <label class="field"><span>Starting Warehouse</span><select id="rt-wh">${state.warehouses.map((w) => `<option value="${w.id}">${w.code} — ${w.name}</option>`).join("")}</select></label>
        <label class="field"><span>Destination Incident</span><select id="rt-inc">${state.incidents.map((i) => `<option value="${i.id}">${i.code} — ${i.location}</option>`).join("")}</select></label>
        <label class="field"><span>Vehicle Type</span><select id="rt-veh"><option>Relief Truck</option><option>4x4 Rescue SUV</option><option>Cargo Helicopter</option><option>Rescue Boat</option></select></label>
      </div>
      <div><button class="btn btn-primary" type="submit">🧭 Evaluate &amp; Compare Routes</button></div>
    </form>
    <div id="route-output" class="form-stack"></div>
    <div class="glass-card table-wrap">
      <table>
        <thead><tr><th>Code</th><th>Corridor</th><th>Distance</th><th>Status</th><th>Last Verified</th><th>Notes</th></tr></thead>
        <tbody>
          ${state.roads.map((r) => `
            <tr>
              <td class="mono" style="color:#60a5fa;">${r.code}</td>
              <td><strong>${r.name}</strong></td>
              <td class="mono">${r.km} km (${r.min} min)</td>
              <td>${badgeHtml(r.status)}</td>
              <td class="mono muted-text">${r.verifiedAt ? new Date(r.verifiedAt).toLocaleString() : "MISSING"}</td>
              <td>${r.note}</td>
            </tr>
          `).join("")}
        </tbody>
      </table>
    </div>
  `;

  document.getElementById("route-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const wh = state.warehouses.find((w) => w.id === parseInt(document.getElementById("rt-wh").value, 10));
    const inc = state.incidents.find((i) => i.id === parseInt(document.getElementById("rt-inc").value, 10));
    const vType = document.getElementById("rt-veh").value;
    const cutoff = Date.now() - 24 * 3600 * 1000;

    const relevant = state.roads.filter((r) => haversineKm(wh.lat, wh.lng, r.oLat, r.oLng) < 220 || haversineKm(inc.lat, inc.lng, r.dLat, r.dLng) < 220);
    const speed = vType.includes("Helicopter") ? 160 : vType.includes("Boat") ? 32 : 52;

    const evaluated = relevant.map((r) => {
      const stale = !r.verifiedAt || new Date(r.verifiedAt).getTime() < cutoff;
      const safetyVerified = r.status !== "CLOSED" && r.status !== "UNVERIFIED" && !stale;
      const dist = +(r.km + haversineKm(r.dLat, r.dLng, inc.lat, inc.lng) * 0.4).toFixed(1);
      const wxMult = r.weather === "SEVERE" ? 1.45 : r.weather === "MODERATE" ? 1.2 : 1.0;
      const eta = r.status === "CLOSED" && !vType.includes("Helicopter") ? 999 : Math.round((dist / speed) * 60 * wxMult);
      return { ...r, dist, eta, safetyVerified, freshness: !r.verifiedAt ? "MISSING" : stale ? "STALE (>24h)" : "FRESH" };
    });

    const safeOnes = evaluated.filter((x) => x.safetyVerified).sort((a, b) => a.eta - b.eta);
    const bestId = safeOnes[0]?.id || null;

    document.getElementById("route-output").innerHTML = `
      ${!bestId ? `<div class="alert alert-red"><strong>ROUTE SAFETY CANNOT BE VERIFIED:</strong> No open, freshly verified road corridor found between ${wh.city} and ${inc.location}.</div>` : ""}
      <div class="grid-2">
        ${evaluated.map((rt) => `
          <div class="glass-card card-pad form-stack" style="${rt.id === bestId ? "border-color:#22C55E;" : ""}">
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <strong>${rt.code}: ${rt.name}</strong>
              <div>${rt.id === bestId ? badgeHtml("RECOMMENDED") : ""} ${badgeHtml(rt.status)}</div>
            </div>
            <div class="mono" style="font-size:12px;">Distance: ${rt.dist} km • ETA: ${rt.eta >= 999 ? "IMPASSABLE" : rt.eta + " min"} • Freshness: ${rt.freshness}</div>
            <div style="font-size:12.5px;">${rt.safetyVerified ? "Verified corridor available." : "⚠️ Safety CANNOT be verified (unverified/stale/closed)."} ${rt.note}</div>
          </div>
        `).join("")}
      </div>
    `;
  });
}

/* 9. ANALYTICS */
function renderAnalytics(root) {
  const whData = state.warehouses.map((w) => ({
    label: w.city,
    val: state.inventory.filter((i) => i.warehouseId === w.id).reduce((a, b) => a + b.avail, 0),
  }));
  const popData = state.incidents.map((i) => ({ label: i.code, val: i.affected }));

  root.innerHTML = `
    <div class="page-header">
      <div><h1>Reports &amp; Analytics</h1><p>Warehouse fill capacity, population impact, and governance audit trail</p></div>
      <button id="btn-export" class="btn btn-primary">⬇ Export JSON Report</button>
    </div>
    <div class="grid-2">
      <div class="glass-card card-pad"><h3>Inventory Units by Warehouse</h3>${renderBarChartSvg(whData, "val", "#3B82F6")}</div>
      <div class="glass-card card-pad"><h3>Affected Population by Incident</h3>${renderBarChartSvg(popData, "val", "#EF4444")}</div>
    </div>
    <div class="glass-card table-wrap">
      <table>
        <thead><tr><th>Timestamp</th><th>Actor</th><th>Role</th><th>Action</th><th>Target</th></tr></thead>
        <tbody>
          ${state.auditLogs.map((l) => `
            <tr>
              <td class="mono muted-text">${new Date(l.ts).toLocaleString()}</td>
              <td>${l.actor}</td>
              <td style="text-transform:uppercase;color:#60a5fa;">${l.role}</td>
              <td class="mono">${l.action}</td>
              <td>${l.target}</td>
            </tr>
          `).join("")}
        </tbody>
      </table>
    </div>
  `;

  document.getElementById("btn-export").addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "rescueai-report.json";
    a.click();
    URL.revokeObjectURL(url);
  });
}

/* 10. USER MANAGEMENT */
function renderUsers(root) {
  if (!hasRole("admin", "commander")) {
    root.innerHTML = `<div class="alert alert-amber">RBAC Notice: User Management requires Admin or Commander role.</div>`;
    return;
  }
  const isAdmin = hasRole("admin");
  root.innerHTML = `
    <div class="page-header">
      <div><h1>User Management</h1><p>Role-Based Access Control across RescueAI operations</p></div>
      ${isAdmin ? `<button id="btn-add-user" class="btn btn-primary">+ Add Operator</button>` : ""}
    </div>
    <div class="glass-card table-wrap">
      <table>
        <thead><tr><th>Name</th><th>Email</th><th>Department</th><th>Role</th><th>Status</th></tr></thead>
        <tbody>
          ${state.users.map((u) => `
            <tr>
              <td><strong>${u.name}</strong></td>
              <td class="mono">${u.email}</td>
              <td>${u.dept}</td>
              <td>${badgeHtml(u.role.toUpperCase())}</td>
              <td>${badgeHtml(u.active ? "ACTIVE" : "DISABLED")}</td>
            </tr>
          `).join("")}
        </tbody>
      </table>
    </div>
  `;

  const btn = document.getElementById("btn-add-user");
  if (btn) {
    btn.addEventListener("click", () => {
      openModal("Add Operator", `
        <form id="u-form" class="form-stack">
          <label class="field"><span>Full Name</span><input id="u-name" required /></label>
          <label class="field"><span>Email</span><input id="u-email" type="email" required /></label>
          <label class="field"><span>Password</span><input id="u-pass" type="password" minlength="6" required /></label>
          <label class="field"><span>Role</span><select id="u-role"><option>logistics</option><option>commander</option><option>viewer</option><option>admin</option></select></label>
          <button class="btn btn-primary" type="submit">Create Operator</button>
        </form>
      `, () => {
        document.getElementById("u-form").addEventListener("submit", (e) => {
          e.preventDefault();
          const email = document.getElementById("u-email").value.trim().toLowerCase();
          state.users.push({
            id: Date.now(),
            name: document.getElementById("u-name").value,
            email,
            pass: document.getElementById("u-pass").value,
            role: document.getElementById("u-role").value,
            dept: "Field Operations",
            active: true,
          });
          addAudit("CREATE_USER", email);
          saveState();
          closeModal();
          renderUsers(root);
        });
      });
    });
  }
}

/* 11. SETTINGS */
function renderSettings(root) {
  const canEdit = hasRole("admin", "commander");
  root.innerHTML = `
    <div class="page-header">
      <div><h1>Settings</h1><p>Configure AI provider mode, live Open-Meteo weather, and demonstration data</p></div>
    </div>
    <form id="set-form" class="glass-card card-pad form-stack" style="max-width:680px;">
      <label class="field"><span>AI Analysis Provider</span>
        <select id="s-llm" ${!canEdit ? "disabled" : ""}>
          <option value="rule_based" ${state.settings.llmProvider === "rule_based" ? "selected" : ""}>Rule-Based Deterministic Fallback</option>
          <option value="openai_compatible" ${state.settings.llmProvider === "openai_compatible" ? "selected" : ""}>OpenAI-Compatible API (via Backend)</option>
          <option value="gemini" ${state.settings.llmProvider === "gemini" ? "selected" : ""}>Google Gemini API (via Backend)</option>
        </select>
      </label>
      <label style="display:flex;align-items:center;gap:10px;font-size:13px;">
        <input type="checkbox" id="s-wx" ${state.settings.liveWeatherEnabled ? "checked" : ""} ${!canEdit ? "disabled" : ""} />
        <span>Enable Live Open-Meteo Weather Query during Swarm Runs</span>
      </label>
      <div style="display:flex;gap:10px;flex-wrap:wrap;">
        ${canEdit ? `<button class="btn btn-primary" type="submit">Save Settings</button>` : ""}
        <button class="btn btn-outline" type="button" id="btn-reset-demo">↺ Reset Demo Dataset</button>
      </div>
    </form>
  `;

  document.getElementById("set-form").addEventListener("submit", (e) => {
    e.preventDefault();
    state.settings.llmProvider = document.getElementById("s-llm").value;
    state.settings.liveWeatherEnabled = document.getElementById("s-wx").checked;
    addAudit("UPDATE_SETTINGS", state.settings.llmProvider);
    saveState();
    alert("Settings saved.");
  });

  document.getElementById("btn-reset-demo").addEventListener("click", () => {
    const user = state.currentUser;
    const fresh = createSeedState();
    fresh.agentCards = buildBaselineAgentCards(fresh);
    fresh.currentUser = user;
    saveState(fresh);
    renderSettings(root);
  });
}

/* ================= BOOT ================= */
document.addEventListener("DOMContentLoaded", () => {
  initAuth();
  initNav();
  document.getElementById("modal-close").addEventListener("click", closeModal);
  if (state.currentUser) {
    showApp();
  } else {
    showLogin();
  }
});
