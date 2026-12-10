from datetime import datetime
from typing import Any, Dict, List, Literal, Optional
from pydantic import BaseModel, Field


# --- Auth & Users ---
class LoginRequest(BaseModel):
    email: str
    password: str


class UserCreate(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=120)
    email: str = Field(..., min_length=3, max_length=160)
    password: str = Field(..., min_length=6)
    role: Literal["admin", "commander", "logistics", "viewer"] = "viewer"
    department: str = "Operations"


class UserUpdate(BaseModel):
    full_name: Optional[str] = None
    role: Optional[Literal["admin", "commander", "logistics", "viewer"]] = None
    department: Optional[str] = None
    is_active: Optional[bool] = None
    password: Optional[str] = Field(default=None, min_length=6)


class UserOut(BaseModel):
    id: int
    full_name: str
    email: str
    role: str
    department: str
    is_active: bool
    created_at: datetime
    last_login: Optional[datetime] = None

    model_config = {"from_attributes": True}


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


# --- Emergencies ---
class EmergencyCreate(BaseModel):
    title: str = Field(..., min_length=3, max_length=200)
    emergency_type: Literal["flood", "earthquake", "cyclone", "fire", "supply_disruption"]
    severity: Literal["CRITICAL", "HIGH", "MEDIUM", "LOW"]
    location_name: str
    latitude: float
    longitude: float
    affected_population: int = Field(default=0, ge=0)
    description: str
    is_simulated: bool = True


class EmergencyUpdate(BaseModel):
    title: Optional[str] = None
    severity: Optional[Literal["CRITICAL", "HIGH", "MEDIUM", "LOW"]] = None
    status: Optional[Literal["ACTIVE", "CONTAINED", "RESOLVED"]] = None
    affected_population: Optional[int] = Field(default=None, ge=0)
    description: Optional[str] = None
    ai_summary: Optional[str] = None
    recommended_priority: Optional[str] = None


class EmergencyOut(BaseModel):
    id: int
    code: str
    title: str
    emergency_type: str
    severity: str
    status: str
    location_name: str
    latitude: float
    longitude: float
    affected_population: int
    description: str
    ai_summary: Optional[str] = None
    recommended_priority: Optional[str] = None
    is_simulated: bool
    reported_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


# --- Warehouses & Facilities ---
class WarehouseOut(BaseModel):
    id: int
    code: str
    name: str
    city: str
    latitude: float
    longitude: float
    capacity_units: int
    status: str

    model_config = {"from_attributes": True}


class FacilityOut(BaseModel):
    id: int
    code: str
    name: str
    facility_type: str
    city: str
    latitude: float
    longitude: float
    capacity: int
    status: str
    contact: Optional[str] = None

    model_config = {"from_attributes": True}


# --- Inventory ---
class InventoryCreate(BaseModel):
    product_id: str = Field(..., min_length=2, max_length=32)
    product_name: str = Field(..., min_length=2, max_length=160)
    category: Literal[
        "Food",
        "Drinking water",
        "Medical supplies",
        "Emergency kits",
        "Clothing",
        "Rescue equipment",
    ]
    available_quantity: int = Field(..., ge=0)
    required_quantity: int = Field(..., ge=0)
    unit: str = "units"
    warehouse_id: int
    expiry_date: Optional[str] = None


class InventoryUpdate(BaseModel):
    product_name: Optional[str] = None
    category: Optional[
        Literal[
            "Food",
            "Drinking water",
            "Medical supplies",
            "Emergency kits",
            "Clothing",
            "Rescue equipment",
        ]
    ] = None
    available_quantity: Optional[int] = Field(default=None, ge=0)
    required_quantity: Optional[int] = Field(default=None, ge=0)
    unit: Optional[str] = None
    warehouse_id: Optional[int] = None
    expiry_date: Optional[str] = None


class InventoryAllocateRequest(BaseModel):
    request_id: int
    quantity: int = Field(..., gt=0)


class InventoryOut(BaseModel):
    id: int
    product_id: str
    product_name: str
    category: str
    available_quantity: int
    required_quantity: int
    unit: str
    warehouse_id: int
    warehouse_name: Optional[str] = None
    expiry_date: Optional[str] = None
    stock_status: str
    updated_at: datetime

    model_config = {"from_attributes": True}


# --- Emergency Requests ---
class EmergencyRequestCreate(BaseModel):
    incident_id: Optional[int] = None
    incident_location: str
    latitude: float
    longitude: float
    emergency_type: Literal["flood", "earthquake", "cyclone", "fire", "supply_disruption"]
    priority: Literal["CRITICAL", "HIGH", "MEDIUM", "LOW"]
    required_supplies: str
    quantity: int = Field(..., gt=0)
    inventory_item_id: Optional[int] = None
    description: str
    assigned_warehouse_id: Optional[int] = None


class EmergencyRequestUpdate(BaseModel):
    incident_location: Optional[str] = None
    priority: Optional[Literal["CRITICAL", "HIGH", "MEDIUM", "LOW"]] = None
    required_supplies: Optional[str] = None
    quantity: Optional[int] = Field(default=None, gt=0)
    inventory_item_id: Optional[int] = None
    description: Optional[str] = None
    assigned_warehouse_id: Optional[int] = None
    assigned_vehicle_id: Optional[int] = None


class RequestActionPayload(BaseModel):
    note: Optional[str] = None
    warehouse_id: Optional[int] = None
    vehicle_id: Optional[int] = None
    inventory_item_id: Optional[int] = None


class EmergencyRequestOut(BaseModel):
    id: int
    request_code: str
    incident_id: Optional[int] = None
    incident_location: str
    latitude: float
    longitude: float
    emergency_type: str
    priority: str
    required_supplies: str
    quantity: int
    inventory_item_id: Optional[int] = None
    description: str
    assigned_warehouse_id: Optional[int] = None
    assigned_vehicle_id: Optional[int] = None
    status: str
    history: List[Dict[str, Any]]
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


# --- Vehicles ---
class VehicleCreate(BaseModel):
    vehicle_code: str
    vehicle_type: str
    operator_name: str
    capacity_units: int = Field(..., gt=0)
    current_location: str
    latitude: float
    longitude: float


class VehicleUpdate(BaseModel):
    vehicle_type: Optional[str] = None
    operator_name: Optional[str] = None
    capacity_units: Optional[int] = Field(default=None, gt=0)
    current_location: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    assigned_destination: Optional[str] = None
    destination_lat: Optional[float] = None
    destination_lng: Optional[float] = None
    availability: Optional[Literal["AVAILABLE", "ASSIGNED", "IN_TRANSIT", "MAINTENANCE"]] = None
    delivery_status: Optional[Literal["IDLE", "LOADING", "EN_ROUTE", "DELIVERED", "DELAYED"]] = None


class VehicleAssignPayload(BaseModel):
    destination: str
    destination_lat: float
    destination_lng: float
    request_id: Optional[int] = None


class VehicleOut(BaseModel):
    id: int
    vehicle_code: str
    vehicle_type: str
    operator_name: str
    capacity_units: int
    current_location: str
    latitude: float
    longitude: float
    assigned_destination: Optional[str] = None
    destination_lat: Optional[float] = None
    destination_lng: Optional[float] = None
    availability: str
    delivery_status: str
    is_simulated_gps: bool
    last_updated: datetime

    model_config = {"from_attributes": True}


# --- Roads & Route Optimization ---
class RoadSegmentCreate(BaseModel):
    segment_code: str
    name: str
    origin_name: str
    destination_name: str
    origin_lat: float
    origin_lng: float
    dest_lat: float
    dest_lng: float
    distance_km: float = Field(..., gt=0)
    base_duration_min: int = Field(..., gt=0)
    status: Literal["OPEN", "CONGESTED", "RESTRICTED", "CLOSED", "UNVERIFIED"] = "OPEN"
    restriction_note: Optional[str] = None
    weather_impact: Literal["NONE", "MODERATE", "SEVERE"] = "NONE"


class RoadSegmentUpdate(BaseModel):
    status: Optional[Literal["OPEN", "CONGESTED", "RESTRICTED", "CLOSED", "UNVERIFIED"]] = None
    restriction_note: Optional[str] = None
    weather_impact: Optional[Literal["NONE", "MODERATE", "SEVERE"]] = None
    mark_verified_now: bool = False


class RoadSegmentOut(BaseModel):
    id: int
    segment_code: str
    name: str
    origin_name: str
    destination_name: str
    origin_lat: float
    origin_lng: float
    dest_lat: float
    dest_lng: float
    distance_km: float
    base_duration_min: int
    status: str
    restriction_note: Optional[str] = None
    weather_impact: str
    last_verified_at: Optional[datetime] = None
    data_source: str

    model_config = {"from_attributes": True}


class RouteOptimizeRequest(BaseModel):
    warehouse_id: int
    destination_name: str
    destination_lat: float
    destination_lng: float
    vehicle_type: str = "Relief Truck"
    avoid_unverified: bool = True
    include_weather_checks: bool = True


# --- Weather ---
class WeatherAlertOut(BaseModel):
    id: int
    alert_code: str
    region: str
    alert_type: str
    severity: str
    wind_speed_kmh: float
    precipitation_mm: float
    temperature_c: float
    description: str
    precautions: List[str]
    data_source: str
    is_live: bool
    issued_at: datetime

    model_config = {"from_attributes": True}


# --- AI Agents & Approvals ---
class AgentAnalyzeRequest(BaseModel):
    incident_id: Optional[int] = None
    force_live_weather: bool = False


class ApprovalReviewPayload(BaseModel):
    decision: Literal["APPROVED", "REJECTED"]
    review_note: Optional[str] = None


class ApprovalOut(BaseModel):
    id: int
    decision_code: str
    run_id: Optional[int] = None
    request_id: Optional[int] = None
    title: str
    action_type: str
    proposed_payload: Dict[str, Any]
    risk_level: str
    rationale: str
    status: str
    reviewed_by: Optional[str] = None
    review_note: Optional[str] = None
    created_at: datetime
    reviewed_at: Optional[datetime] = None

    model_config = {"from_attributes": True}


# --- Settings ---
class SettingsUpdate(BaseModel):
    demo_mode: Optional[bool] = None
    llm_provider: Optional[Literal["rule_based", "openai_compatible", "gemini"]] = None
    llm_api_key: Optional[str] = None
    llm_model: Optional[str] = None
    llm_base_url: Optional[str] = None
    live_weather_enabled: Optional[bool] = None
    low_stock_threshold_pct: Optional[int] = Field(default=None, ge=5, le=90)
    auto_telemetry_interval_sec: Optional[int] = Field(default=None, ge=5, le=120)
