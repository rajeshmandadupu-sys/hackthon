from collections import defaultdict
from typing import Any, Dict, List
from sqlalchemy.orm import Session
from app.models.models import (
    AgentMessage,
    AgentRun,
    ApprovalDecision,
    EmergencyIncident,
    EmergencyRequest,
    InventoryItem,
    Vehicle,
    Warehouse,
    WeatherAlert,
)


def compute_dashboard_summary(db: Session) -> Dict[str, Any]:
    incidents = db.query(EmergencyIncident).all()
    vehicles = db.query(Vehicle).all()
    inventory = db.query(InventoryItem).all()
    requests = db.query(EmergencyRequest).all()
    weather_alerts = db.query(WeatherAlert).all()
    warehouses = {w.id: w for w in db.query(Warehouse).all()}
    pending_approvals = (
        db.query(ApprovalDecision)
        .filter(ApprovalDecision.status == "PENDING_APPROVAL")
        .all()
    )

    active_emergencies = sum(1 for i in incidents if i.status in ("ACTIVE", "CONTAINED"))
    critical_incidents = sum(1 for i in incidents if i.status != "RESOLVED" and i.severity == "CRITICAL")
    available_vehicles = sum(1 for v in vehicles if v.availability == "AVAILABLE")
    total_inventory = sum(max(0, item.available_quantity) for item in inventory)
    pending_requests = sum(1 for r in requests if r.status in ("Pending", "Under Review", "Approved"))
    completed_deliveries = sum(1 for r in requests if r.status == "Delivered")
    active_weather_alerts = len(weather_alerts)

    # Chart 1: Emergency Activity by Type & Severity
    type_counts: Dict[str, Dict[str, int]] = defaultdict(lambda: {"active": 0, "contained": 0, "resolved": 0})
    for inc in incidents:
        key = inc.emergency_type.replace("_", " ").title()
        if inc.status == "ACTIVE":
            type_counts[key]["active"] += 1
        elif inc.status == "CONTAINED":
            type_counts[key]["contained"] += 1
        else:
            type_counts[key]["resolved"] += 1

    emergency_activity_chart = [
        {"name": k, **v} for k, v in type_counts.items()
    ]

    # Chart 2: Supply Distribution by Category
    cat_totals: Dict[str, Dict[str, int]] = defaultdict(lambda: {"available": 0, "required": 0})
    for item in inventory:
        cat_totals[item.category]["available"] += item.available_quantity
        cat_totals[item.category]["required"] += item.required_quantity

    supply_distribution_chart = [
        {"category": k, "available": v["available"], "required": v["required"]}
        for k, v in cat_totals.items()
    ]

    # Chart 3: Vehicle Utilization
    avail_map: Dict[str, int] = defaultdict(int)
    for v in vehicles:
        avail_map[v.availability] += 1
    vehicle_utilization_chart = [
        {"status": status, "count": count} for status, count in avail_map.items()
    ]

    # Chart 4: Delivery Completion Breakdown
    req_status_map: Dict[str, int] = defaultdict(int)
    for r in requests:
        req_status_map[r.status] += 1
    ordered_statuses = ["Pending", "Under Review", "Approved", "Dispatched", "Delivered", "Rejected"]
    delivery_completion_chart = [
        {"stage": st, "count": req_status_map.get(st, 0)}
        for st in ordered_statuses
        if req_status_map.get(st, 0) > 0 or st in ("Pending", "Approved", "Dispatched", "Delivered")
    ]

    # Recent Emergency Reports
    recent_emergencies = [
        {
            "id": i.id,
            "code": i.code,
            "title": i.title,
            "emergency_type": i.emergency_type,
            "severity": i.severity,
            "status": i.status,
            "location_name": i.location_name,
            "affected_population": i.affected_population,
            "is_simulated": i.is_simulated,
            "reported_at": i.reported_at.isoformat(),
        }
        for i in sorted(incidents, key=lambda x: x.reported_at, reverse=True)[:5]
    ]

    # Priority Alerts (Critical incidents + critical shortages + pending approvals + severe weather)
    priority_alerts: List[Dict[str, Any]] = []
    for i in incidents:
        if i.severity in ("CRITICAL", "HIGH") and i.status != "RESOLVED":
            priority_alerts.append({
                "id": f"inc-{i.id}",
                "level": i.severity,
                "category": "INCIDENT",
                "message": f"{i.code}: {i.title} ({i.location_name})",
                "timestamp": i.reported_at.isoformat(),
            })
    for item in inventory:
        if item.stock_status in ("CRITICAL_SHORTAGE", "OUT_OF_STOCK"):
            wh_name = warehouses[item.warehouse_id].name if item.warehouse_id in warehouses else "Warehouse"
            priority_alerts.append({
                "id": f"inv-{item.id}",
                "level": "CRITICAL",
                "category": "INVENTORY",
                "message": f"{item.stock_status}: {item.product_name} at {wh_name} ({item.available_quantity}/{item.required_quantity})",
                "timestamp": item.updated_at.isoformat(),
            })
    for apr in pending_approvals:
        priority_alerts.append({
            "id": f"apr-{apr.id}",
            "level": apr.risk_level,
            "category": "HUMAN_APPROVAL",
            "message": f"Approval Required [{apr.decision_code}]: {apr.title}",
            "timestamp": apr.created_at.isoformat(),
        })
    for w in weather_alerts:
        if w.severity == "SEVERE":
            priority_alerts.append({
                "id": f"wx-{w.id}",
                "level": "HIGH",
                "category": f"WEATHER ({w.data_source})",
                "message": f"{w.alert_type} in {w.region} — Wind {w.wind_speed_kmh} km/h",
                "timestamp": w.issued_at.isoformat(),
            })

    # Recent Agent Activity
    latest_run = db.query(AgentRun).order_by(AgentRun.id.desc()).first()
    recent_agent_activity: List[Dict[str, Any]] = []
    if latest_run:
        msgs = (
            db.query(AgentMessage)
            .filter(AgentMessage.run_id == latest_run.id)
            .order_by(AgentMessage.id.desc())
            .limit(6)
            .all()
        )
        recent_agent_activity = [
            {
                "id": m.id,
                "run_code": latest_run.run_code,
                "sender_agent": m.sender_agent,
                "recipient_agent": m.recipient_agent,
                "message_type": m.message_type,
                "content": m.content,
                "timestamp": m.timestamp.isoformat(),
            }
            for m in msgs
        ]

    return {
        "kpis": {
            "active_emergencies": active_emergencies,
            "available_vehicles": available_vehicles,
            "total_vehicles": len(vehicles),
            "total_inventory": total_inventory,
            "pending_requests": pending_requests,
            "completed_deliveries": completed_deliveries,
            "active_weather_alerts": active_weather_alerts,
            "critical_incidents": critical_incidents,
            "pending_approvals": len(pending_approvals),
        },
        "charts": {
            "emergency_activity": emergency_activity_chart,
            "supply_distribution": supply_distribution_chart,
            "vehicle_utilization": vehicle_utilization_chart,
            "delivery_completion": delivery_completion_chart,
        },
        "recent_emergencies": recent_emergencies,
        "priority_alerts": priority_alerts[:10],
        "recent_agent_activity": recent_agent_activity,
    }
