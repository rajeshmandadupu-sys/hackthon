from collections import defaultdict
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.api.deps import get_current_user
from app.core.database import get_db
from app.models.models import (
    AgentRun,
    ApprovalDecision,
    AuditLog,
    EmergencyIncident,
    EmergencyRequest,
    InventoryItem,
    RoadSegment,
    User,
    Vehicle,
    Warehouse,
)

router = APIRouter(prefix="/api/analytics", tags=["Analytics & Reporting"])


@router.get("/reports")
def get_analytics_reports(
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    incidents = db.query(EmergencyIncident).all()
    warehouses = db.query(Warehouse).all()
    inventory = db.query(InventoryItem).all()
    requests = db.query(EmergencyRequest).all()
    vehicles = db.query(Vehicle).all()
    roads = db.query(RoadSegment).all()
    approvals = db.query(ApprovalDecision).all()
    runs = db.query(AgentRun).order_by(AgentRun.id.desc()).limit(10).all()
    audits = db.query(AuditLog).order_by(AuditLog.id.desc()).limit(15).all()

    # Incident Severity Breakdown
    sev_counts = defaultdict(int)
    pop_by_type = defaultdict(int)
    for i in incidents:
        sev_counts[i.severity] += 1
        pop_by_type[i.emergency_type.replace("_", " ").title()] += i.affected_population

    # Warehouse Fill & Stock Health
    inv_by_wh = defaultdict(lambda: {"available": 0, "required": 0, "shortages": 0})
    for item in inventory:
        inv_by_wh[item.warehouse_id]["available"] += item.available_quantity
        inv_by_wh[item.warehouse_id]["required"] += item.required_quantity
        if item.stock_status in ("LOW_STOCK", "CRITICAL_SHORTAGE", "OUT_OF_STOCK"):
            inv_by_wh[item.warehouse_id]["shortages"] += 1

    warehouse_performance = [
        {
            "warehouse": wh.name,
            "code": wh.code,
            "city": wh.city,
            "capacity": wh.capacity_units,
            "available_units": inv_by_wh[wh.id]["available"],
            "required_units": inv_by_wh[wh.id]["required"],
            "shortages": inv_by_wh[wh.id]["shortages"],
            "utilization_pct": round(min(100.0, (inv_by_wh[wh.id]["available"] / max(1, wh.capacity_units)) * 100), 1),
        }
        for wh in warehouses
    ]

    # Request Priority & Fulfillment
    req_by_priority = defaultdict(lambda: {"total": 0, "delivered": 0, "dispatched": 0, "pending": 0})
    for r in requests:
        req_by_priority[r.priority]["total"] += 1
        if r.status == "Delivered":
            req_by_priority[r.priority]["delivered"] += 1
        elif r.status == "Dispatched":
            req_by_priority[r.priority]["dispatched"] += 1
        elif r.status in ("Pending", "Under Review", "Approved"):
            req_by_priority[r.priority]["pending"] += 1

    # Vehicle Type Readiness
    veh_by_type = defaultdict(lambda: {"available": 0, "in_transit": 0, "maintenance": 0})
    for v in vehicles:
        if v.availability == "AVAILABLE":
            veh_by_type[v.vehicle_type]["available"] += 1
        elif v.availability == "IN_TRANSIT":
            veh_by_type[v.vehicle_type]["in_transit"] += 1
        else:
            veh_by_type[v.vehicle_type]["maintenance"] += 1

    # Road Health
    road_counts = defaultdict(int)
    for rd in roads:
        road_counts[rd.status] += 1

    # Human Approval Governance Stats
    approval_counts = defaultdict(int)
    for ap in approvals:
        approval_counts[ap.status] += 1

    return {
        "incident_severity": [{"severity": k, "count": v} for k, v in sev_counts.items()],
        "affected_population_by_type": [{"type": k, "population": v} for k, v in pop_by_type.items()],
        "warehouse_performance": warehouse_performance,
        "request_fulfillment_by_priority": [{"priority": k, **v} for k, v in req_by_priority.items()],
        "fleet_by_type": [{"type": k, **v} for k, v in veh_by_type.items()],
        "road_network_health": [{"status": k, "count": v} for k, v in road_counts.items()],
        "human_approvals": [{"status": k, "count": v} for k, v in approval_counts.items()],
        "recent_swarm_runs": [
            {
                "run_code": r.run_code,
                "triggered_by": r.triggered_by,
                "analysis_mode": r.analysis_mode,
                "status": r.status,
                "created_at": r.created_at.isoformat(),
            }
            for r in runs
        ],
        "audit_trail": [
            {
                "id": a.id,
                "actor_email": a.actor_email,
                "actor_role": a.actor_role,
                "action": a.action,
                "target": a.target,
                "details": a.details,
                "timestamp": a.timestamp.isoformat(),
            }
            for a in audits
        ],
    }
