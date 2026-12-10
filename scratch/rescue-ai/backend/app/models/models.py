from datetime import datetime, timezone
from sqlalchemy import (
    Boolean,
    CheckConstraint,
    Column,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    JSON,
    String,
    Text,
)
from sqlalchemy.orm import relationship
from app.core.database import Base


def utc_now() -> datetime:
    return datetime.now(timezone.utc).replace(tzinfo=None)


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    full_name = Column(String(120), nullable=False)
    email = Column(String(160), unique=True, index=True, nullable=False)
    hashed_password = Column(String(256), nullable=False)
    role = Column(String(32), nullable=False, default="viewer")  # admin | commander | logistics | viewer
    department = Column(String(120), nullable=False, default="Operations")
    is_active = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime, default=utc_now, nullable=False)
    last_login = Column(DateTime, nullable=True)


class EmergencyIncident(Base):
    __tablename__ = "emergency_incidents"

    id = Column(Integer, primary_key=True, index=True)
    code = Column(String(32), unique=True, index=True, nullable=False)
    title = Column(String(200), nullable=False)
    emergency_type = Column(String(48), nullable=False)  # flood | earthquake | cyclone | fire | supply_disruption
    severity = Column(String(24), nullable=False)  # CRITICAL | HIGH | MEDIUM | LOW
    status = Column(String(24), nullable=False, default="ACTIVE")  # ACTIVE | CONTAINED | RESOLVED
    location_name = Column(String(200), nullable=False)
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    affected_population = Column(Integer, nullable=False, default=0)
    description = Column(Text, nullable=False)
    ai_summary = Column(Text, nullable=True)
    recommended_priority = Column(String(32), nullable=True)
    is_simulated = Column(Boolean, default=True, nullable=False)
    reported_at = Column(DateTime, default=utc_now, nullable=False)
    updated_at = Column(DateTime, default=utc_now, onupdate=utc_now, nullable=False)

    requests = relationship("EmergencyRequest", back_populates="incident")


class Warehouse(Base):
    __tablename__ = "warehouses"

    id = Column(Integer, primary_key=True, index=True)
    code = Column(String(32), unique=True, index=True, nullable=False)
    name = Column(String(160), nullable=False)
    city = Column(String(120), nullable=False)
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    capacity_units = Column(Integer, nullable=False, default=10000)
    status = Column(String(32), nullable=False, default="OPERATIONAL")  # OPERATIONAL | CONSTRAINED | OFFLINE

    inventory_items = relationship("InventoryItem", back_populates="warehouse")


class Facility(Base):
    __tablename__ = "facilities"

    id = Column(Integer, primary_key=True, index=True)
    code = Column(String(32), unique=True, index=True, nullable=False)
    name = Column(String(160), nullable=False)
    facility_type = Column(String(32), nullable=False)  # HOSPITAL | RELIEF_CENTER
    city = Column(String(120), nullable=False)
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    capacity = Column(Integer, nullable=False, default=500)
    status = Column(String(32), nullable=False, default="OPERATIONAL")
    contact = Column(String(120), nullable=True)


class InventoryItem(Base):
    __tablename__ = "inventory_items"
    __table_args__ = (
        CheckConstraint("available_quantity >= 0", name="ck_inventory_non_negative_avail"),
        CheckConstraint("required_quantity >= 0", name="ck_inventory_non_negative_req"),
    )

    id = Column(Integer, primary_key=True, index=True)
    product_id = Column(String(32), unique=True, index=True, nullable=False)
    product_name = Column(String(160), nullable=False)
    category = Column(String(64), nullable=False)  # Food | Drinking water | Medical supplies | Emergency kits | Clothing | Rescue equipment
    available_quantity = Column(Integer, nullable=False, default=0)
    required_quantity = Column(Integer, nullable=False, default=0)
    unit = Column(String(32), nullable=False, default="units")
    warehouse_id = Column(Integer, ForeignKey("warehouses.id"), nullable=False)
    expiry_date = Column(String(32), nullable=True)
    stock_status = Column(String(32), nullable=False, default="OPTIMAL")  # OPTIMAL | LOW_STOCK | CRITICAL_SHORTAGE | OUT_OF_STOCK
    updated_at = Column(DateTime, default=utc_now, onupdate=utc_now, nullable=False)

    warehouse = relationship("Warehouse", back_populates="inventory_items")


class Vehicle(Base):
    __tablename__ = "vehicles"

    id = Column(Integer, primary_key=True, index=True)
    vehicle_code = Column(String(32), unique=True, index=True, nullable=False)
    vehicle_type = Column(String(64), nullable=False)
    operator_name = Column(String(120), nullable=False)
    capacity_units = Column(Integer, nullable=False, default=500)
    current_location = Column(String(160), nullable=False)
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    assigned_destination = Column(String(160), nullable=True)
    destination_lat = Column(Float, nullable=True)
    destination_lng = Column(Float, nullable=True)
    availability = Column(String(32), nullable=False, default="AVAILABLE")  # AVAILABLE | ASSIGNED | IN_TRANSIT | MAINTENANCE
    delivery_status = Column(String(32), nullable=False, default="IDLE")  # IDLE | LOADING | EN_ROUTE | DELIVERED | DELAYED
    is_simulated_gps = Column(Boolean, default=True, nullable=False)
    last_updated = Column(DateTime, default=utc_now, onupdate=utc_now, nullable=False)


class EmergencyRequest(Base):
    __tablename__ = "emergency_requests"

    id = Column(Integer, primary_key=True, index=True)
    request_code = Column(String(32), unique=True, index=True, nullable=False)
    incident_id = Column(Integer, ForeignKey("emergency_incidents.id"), nullable=True)
    incident_location = Column(String(200), nullable=False)
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    emergency_type = Column(String(48), nullable=False)
    priority = Column(String(24), nullable=False)  # CRITICAL | HIGH | MEDIUM | LOW
    required_supplies = Column(String(160), nullable=False)
    quantity = Column(Integer, nullable=False)
    inventory_item_id = Column(Integer, ForeignKey("inventory_items.id"), nullable=True)
    description = Column(Text, nullable=False)
    assigned_warehouse_id = Column(Integer, ForeignKey("warehouses.id"), nullable=True)
    assigned_vehicle_id = Column(Integer, ForeignKey("vehicles.id"), nullable=True)
    status = Column(String(32), nullable=False, default="Pending")  # Pending | Under Review | Approved | Dispatched | Delivered | Rejected
    history = Column(JSON, nullable=False, default=list)
    created_at = Column(DateTime, default=utc_now, nullable=False)
    updated_at = Column(DateTime, default=utc_now, onupdate=utc_now, nullable=False)

    incident = relationship("EmergencyIncident", back_populates="requests")


class RoadSegment(Base):
    __tablename__ = "road_segments"

    id = Column(Integer, primary_key=True, index=True)
    segment_code = Column(String(32), unique=True, index=True, nullable=False)
    name = Column(String(160), nullable=False)
    origin_name = Column(String(120), nullable=False)
    destination_name = Column(String(120), nullable=False)
    origin_lat = Column(Float, nullable=False)
    origin_lng = Column(Float, nullable=False)
    dest_lat = Column(Float, nullable=False)
    dest_lng = Column(Float, nullable=False)
    distance_km = Column(Float, nullable=False)
    base_duration_min = Column(Integer, nullable=False)
    status = Column(String(32), nullable=False, default="OPEN")  # OPEN | CONGESTED | RESTRICTED | CLOSED | UNVERIFIED
    restriction_note = Column(Text, nullable=True)
    weather_impact = Column(String(64), nullable=False, default="NONE")  # NONE | MODERATE | SEVERE
    last_verified_at = Column(DateTime, nullable=True)
    data_source = Column(String(64), nullable=False, default="SIMULATED_ROAD_FEED")


class WeatherAlert(Base):
    __tablename__ = "weather_alerts"

    id = Column(Integer, primary_key=True, index=True)
    alert_code = Column(String(32), unique=True, index=True, nullable=False)
    region = Column(String(120), nullable=False)
    alert_type = Column(String(64), nullable=False)
    severity = Column(String(24), nullable=False)  # SEVERE | MODERATE | ADVISORY
    wind_speed_kmh = Column(Float, nullable=False, default=0.0)
    precipitation_mm = Column(Float, nullable=False, default=0.0)
    temperature_c = Column(Float, nullable=False, default=26.0)
    description = Column(Text, nullable=False)
    precautions = Column(JSON, nullable=False, default=list)
    data_source = Column(String(48), nullable=False, default="SIMULATED_DEMO")  # SIMULATED_DEMO | LIVE_OPEN_METEO
    is_live = Column(Boolean, default=False, nullable=False)
    issued_at = Column(DateTime, default=utc_now, nullable=False)


class AgentRun(Base):
    __tablename__ = "agent_runs"

    id = Column(Integer, primary_key=True, index=True)
    run_code = Column(String(40), unique=True, index=True, nullable=False)
    triggered_by = Column(String(120), nullable=False)
    incident_id = Column(Integer, ForeignKey("emergency_incidents.id"), nullable=True)
    analysis_mode = Column(String(32), nullable=False, default="rule_based_fallback")  # rule_based_fallback | llm_enhanced
    status = Column(String(24), nullable=False, default="COMPLETED")
    summary = Column(Text, nullable=False)
    unified_plan = Column(JSON, nullable=False, default=dict)
    agent_results = Column(JSON, nullable=False, default=list)
    created_at = Column(DateTime, default=utc_now, nullable=False)


class AgentMessage(Base):
    __tablename__ = "agent_messages"

    id = Column(Integer, primary_key=True, index=True)
    run_id = Column(Integer, ForeignKey("agent_runs.id"), nullable=False)
    sender_agent = Column(String(64), nullable=False)
    recipient_agent = Column(String(64), nullable=False)
    message_type = Column(String(48), nullable=False)
    content = Column(Text, nullable=False)
    payload = Column(JSON, nullable=False, default=dict)
    timestamp = Column(DateTime, default=utc_now, nullable=False)


class ApprovalDecision(Base):
    __tablename__ = "approval_decisions"

    id = Column(Integer, primary_key=True, index=True)
    decision_code = Column(String(40), unique=True, index=True, nullable=False)
    run_id = Column(Integer, ForeignKey("agent_runs.id"), nullable=True)
    request_id = Column(Integer, ForeignKey("emergency_requests.id"), nullable=True)
    title = Column(String(200), nullable=False)
    action_type = Column(String(48), nullable=False)  # SUPPLY_ALLOCATION | VEHICLE_DISPATCH | ROUTE_OVERRIDE | EMERGENCY_ESCALATION
    proposed_payload = Column(JSON, nullable=False, default=dict)
    risk_level = Column(String(24), nullable=False, default="HIGH")
    rationale = Column(Text, nullable=False)
    status = Column(String(32), nullable=False, default="PENDING_APPROVAL")  # PENDING_APPROVAL | APPROVED | REJECTED
    reviewed_by = Column(String(120), nullable=True)
    review_note = Column(Text, nullable=True)
    created_at = Column(DateTime, default=utc_now, nullable=False)
    reviewed_at = Column(DateTime, nullable=True)


class SystemSetting(Base):
    __tablename__ = "system_settings"

    id = Column(Integer, primary_key=True, index=True)
    key = Column(String(64), unique=True, index=True, nullable=False)
    value = Column(Text, nullable=False, default="")
    is_secret = Column(Boolean, default=False, nullable=False)
    updated_at = Column(DateTime, default=utc_now, onupdate=utc_now, nullable=False)


class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(Integer, primary_key=True, index=True)
    actor_email = Column(String(160), nullable=False)
    actor_role = Column(String(32), nullable=False)
    action = Column(String(80), nullable=False)
    target = Column(String(160), nullable=False)
    details = Column(Text, nullable=True)
    timestamp = Column(DateTime, default=utc_now, nullable=False)
