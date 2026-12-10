export type UserRole = "admin" | "commander" | "logistics" | "viewer";

export interface User {
  id: number;
  full_name: string;
  email: string;
  role: UserRole;
  department: string;
  is_active: boolean;
  created_at: string;
  last_login?: string | null;
}

export interface EmergencyIncident {
  id: number;
  code: string;
  title: string;
  emergency_type: "flood" | "earthquake" | "cyclone" | "fire" | "supply_disruption";
  severity: "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";
  status: "ACTIVE" | "CONTAINED" | "RESOLVED";
  location_name: string;
  latitude: number;
  longitude: number;
  affected_population: number;
  description: string;
  ai_summary?: string | null;
  recommended_priority?: string | null;
  is_simulated: boolean;
  reported_at: string;
  updated_at: string;
}

export interface WeatherAlert {
  id: number;
  alert_code: string;
  region: string;
  alert_type: string;
  severity: "SEVERE" | "MODERATE" | "ADVISORY";
  wind_speed_kmh: number;
  precipitation_mm: number;
  temperature_c: number;
  description: string;
  precautions: string[];
  data_source: string;
  is_live: boolean;
  issued_at: string;
}

export interface Warehouse {
  id: number;
  code: string;
  name: string;
  city: string;
  latitude: number;
  longitude: number;
  capacity_units: number;
  status: string;
}

export interface InventoryItem {
  id: number;
  product_id: string;
  product_name: string;
  category:
    | "Food"
    | "Drinking water"
    | "Medical supplies"
    | "Emergency kits"
    | "Clothing"
    | "Rescue equipment";
  available_quantity: number;
  required_quantity: number;
  unit: string;
  warehouse_id: number;
  warehouse_name?: string;
  expiry_date?: string | null;
  stock_status: "OPTIMAL" | "LOW_STOCK" | "CRITICAL_SHORTAGE" | "OUT_OF_STOCK";
  updated_at: string;
}

export interface EmergencyRequest {
  id: number;
  request_code: string;
  incident_id?: number | null;
  incident_location: string;
  latitude: number;
  longitude: number;
  emergency_type: string;
  priority: "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";
  required_supplies: string;
  quantity: number;
  inventory_item_id?: number | null;
  description: string;
  assigned_warehouse_id?: number | null;
  assigned_vehicle_id?: number | null;
  status: "Pending" | "Under Review" | "Approved" | "Dispatched" | "Delivered" | "Rejected";
  history: Array<{
    timestamp: string;
    actor: string;
    action: string;
    note?: string;
  }>;
  created_at: string;
  updated_at: string;
}

export interface Vehicle {
  id: number;
  vehicle_code: string;
  vehicle_type: string;
  operator_name: string;
  capacity_units: number;
  current_location: string;
  latitude: number;
  longitude: number;
  assigned_destination?: string | null;
  destination_lat?: number | null;
  destination_lng?: number | null;
  availability: "AVAILABLE" | "ASSIGNED" | "IN_TRANSIT" | "MAINTENANCE";
  delivery_status: "IDLE" | "LOADING" | "EN_ROUTE" | "DELIVERED" | "DELAYED";
  is_simulated_gps: boolean;
  last_updated: string;
}

export interface RoadSegment {
  id: number;
  segment_code: string;
  name: string;
  origin_name: string;
  destination_name: string;
  origin_lat: number;
  origin_lng: number;
  dest_lat: number;
  dest_lng: number;
  distance_km: number;
  base_duration_min: number;
  status: "OPEN" | "CONGESTED" | "RESTRICTED" | "CLOSED" | "UNVERIFIED";
  restriction_note?: string | null;
  weather_impact: "NONE" | "MODERATE" | "SEVERE";
  last_verified_at?: string | null;
  data_source: string;
}

export interface AgentResult {
  agent_id: string;
  agent_name: string;
  role: string;
  status: string;
  workload_pct: number;
  analysis_summary: string;
  recommendations: string[];
  metrics: Record<string, unknown>;
  alerts: string[];
  data_sources: string[];
  executed_at: string;
}

export interface ApprovalDecision {
  id: number;
  decision_code: string;
  run_id?: number | null;
  request_id?: number | null;
  title: string;
  action_type: string;
  proposed_payload: Record<string, unknown>;
  risk_level: string;
  rationale: string;
  status: "PENDING_APPROVAL" | "APPROVED" | "REJECTED";
  reviewed_by?: string | null;
  review_note?: string | null;
  created_at: string;
  reviewed_at?: string | null;
}

export interface AgentMessage {
  id: number;
  sender_agent: string;
  recipient_agent: string;
  message_type: string;
  content: string;
  timestamp: string;
}

export interface SystemSettingsData {
  demo_mode: boolean;
  llm_provider: "rule_based" | "openai_compatible" | "gemini";
  llm_api_key_masked: string;
  llm_api_key_configured: boolean;
  llm_model: string;
  llm_base_url: string;
  live_weather_enabled: boolean;
  low_stock_threshold_pct: number;
  auto_telemetry_interval_sec: number;
}
