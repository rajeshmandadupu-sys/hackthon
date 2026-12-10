from typing import Any, Dict, List
from sqlalchemy.orm import Session
from app.agents.base import AgentOutput
from app.models.models import EmergencyRequest, Vehicle, Warehouse
from app.services.routing_service import haversine_km


async def run_vehicle_agent(
    db: Session,
    proposed_allocations: List[Dict[str, Any]],
) -> Dict[str, Any]:
    vehicles: List[Vehicle] = db.query(Vehicle).all()
    requests_by_id = {r.id: r for r in db.query(EmergencyRequest).all()}
    warehouses_by_id = {w.id: w for w in db.query(Warehouse).all()}

    available_vehicles = [v for v in vehicles if v.availability == "AVAILABLE"]
    in_transit = [v for v in vehicles if v.availability == "IN_TRANSIT"]
    maintenance = [v for v in vehicles if v.availability == "MAINTENANCE"]

    proposed_assignments: List[Dict[str, Any]] = []
    used_vehicle_ids = set()

    for alloc in proposed_allocations:
        req = requests_by_id.get(alloc["request_id"])
        wh = warehouses_by_id.get(alloc["warehouse_id"])
        if not req or not wh:
            continue

        # Select closest available vehicle with sufficient capacity (or highest capacity available)
        candidates = [v for v in available_vehicles if v.id not in used_vehicle_ids]
        if not candidates:
            break

        candidates.sort(
            key=lambda v: (
                0 if v.capacity_units >= alloc["recommended_alloc_qty"] else 1,
                haversine_km(v.latitude, v.longitude, wh.latitude, wh.longitude),
            )
        )
        chosen = candidates[0]
        used_vehicle_ids.add(chosen.id)

        proposed_assignments.append({
            "vehicle_id": chosen.id,
            "vehicle_code": chosen.vehicle_code,
            "vehicle_type": chosen.vehicle_type,
            "operator_name": chosen.operator_name,
            "capacity_units": chosen.capacity_units,
            "request_id": req.id,
            "request_code": req.request_code,
            "warehouse_id": wh.id,
            "warehouse_name": wh.name,
            "destination_name": req.incident_location,
            "destination_lat": req.latitude,
            "destination_lng": req.longitude,
            "gps_source": "SIMULATED_GPS" if chosen.is_simulated_gps else "LIVE_TELEMETRY",
            "current_coords": [chosen.latitude, chosen.longitude],
        })

    recommendations = [
        f"Assign {a['vehicle_code']} ({a['vehicle_type']}, {a['gps_source']}) from {a['warehouse_name']} -> {a['destination_name']} for {a['request_code']}."
        for a in proposed_assignments[:4]
    ]
    if not available_vehicles:
        recommendations.append("No AVAILABLE vehicles currently idle; monitor IN_TRANSIT fleet for turnaround.")

    sim_count = sum(1 for v in vehicles if v.is_simulated_gps)

    output = AgentOutput(
        agent_id="vehicle_agent",
        agent_name="Vehicle Coordination Agent",
        role="Fleet Readiness & Dispatch Staging",
        status="COMPLETED" if available_vehicles else "WARNING",
        workload_pct=min(92, 20 + len(in_transit) * 14 + len(proposed_assignments) * 10),
        analysis_summary=(
            f"Tracked {len(vehicles)} relief vehicles ({len(available_vehicles)} AVAILABLE, "
            f"{len(in_transit)} IN_TRANSIT, {len(maintenance)} MAINTENANCE). "
            f"Note: {sim_count}/{len(vehicles)} vehicle coordinates use clearly labeled SIMULATED GPS telemetry. "
            f"Prepared {len(proposed_assignments)} dispatch candidate(s)."
        ),
        recommendations=recommendations,
        metrics={
            "total_vehicles": len(vehicles),
            "available_vehicles": len(available_vehicles),
            "in_transit_vehicles": len(in_transit),
            "maintenance_vehicles": len(maintenance),
            "simulated_gps_count": sim_count,
            "proposed_assignments": len(proposed_assignments),
        },
        alerts=[
            f"{v.vehicle_code} ({v.vehicle_type}) is DELAYED near {v.current_location} [SIMULATED GPS]"
            for v in vehicles if v.delivery_status == "DELAYED"
        ],
        data_sources=["SIMULATED_VEHICLE_GPS" if sim_count > 0 else "FLEET_TELEMETRY"],
    )

    return {
        "output": output.to_dict(),
        "proposed_assignments": proposed_assignments,
    }
