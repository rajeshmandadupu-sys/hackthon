from typing import Any, Dict, List
from sqlalchemy.orm import Session
from app.agents.base import AgentOutput
from app.models.models import RoadSegment, Warehouse
from app.services.routing_service import evaluate_routes


async def run_route_agent(
    db: Session,
    proposed_assignments: List[Dict[str, Any]],
) -> Dict[str, Any]:
    warehouses = {w.id: w for w in db.query(Warehouse).all()}
    all_segments = db.query(RoadSegment).all()

    closed_count = sum(1 for s in all_segments if s.status == "CLOSED")
    unverified_count = sum(1 for s in all_segments if s.status == "UNVERIFIED" or s.last_verified_at is None)

    route_plans: List[Dict[str, Any]] = []
    safety_warnings: List[str] = []

    for assign in proposed_assignments:
        wh = warehouses.get(assign["warehouse_id"])
        if not wh:
            continue
        evaluation = evaluate_routes(
            db=db,
            warehouse=wh,
            destination_name=assign["destination_name"],
            dest_lat=assign["destination_lat"],
            dest_lng=assign["destination_lng"],
            vehicle_type=assign["vehicle_type"],
            avoid_unverified=True,
            include_weather_checks=True,
        )
        route_plans.append({
            "request_code": assign["request_code"],
            "vehicle_code": assign["vehicle_code"],
            "recommended_route_id": evaluation["recommended_route_id"],
            "safety_verified": evaluation["safety_verified"],
            "routes": evaluation["routes"][:3],
            "warnings": evaluation["missing_or_stale_warnings"],
        })
        safety_warnings.extend(evaluation["missing_or_stale_warnings"])

    recommendations = []
    for rp in route_plans[:4]:
        if rp["safety_verified"] and rp["recommended_route_id"]:
            best = next((r for r in rp["routes"] if r["route_id"] == rp["recommended_route_id"]), rp["routes"][0])
            recommendations.append(
                f"{rp['request_code']} ({rp['vehicle_code']}): Use verified route {best['name']} "
                f"({best['distance_km']} km, ~{best['estimated_duration_min']} min, status {best['status']})."
            )
        else:
            recommendations.append(
                f"{rp['request_code']} ({rp['vehicle_code']}): CAUTION — Route safety CANNOT be verified due to missing/unverified/closed segments."
            )

    if unverified_count > 0:
        safety_warnings.append(f"{unverified_count} road segment(s) lack verified fresh telemetry and are excluded from safe routing.")

    output = AgentOutput(
        agent_id="route_agent",
        agent_name="Route Optimization Agent",
        role="Road Network & Hazard-Aware Routing",
        status="WARNING" if (closed_count > 0 or unverified_count > 0) else "COMPLETED",
        workload_pct=min(92, 25 + len(all_segments) * 6 + len(route_plans) * 10),
        analysis_summary=(
            f"Evaluated {len(all_segments)} road segments ({closed_count} CLOSED, {unverified_count} UNVERIFIED/stale). "
            f"Computed {len(route_plans)} corridor plan(s). Unverified roads are strictly never marked as safe."
        ),
        recommendations=recommendations or ["All monitored corridors evaluated; select origin and destination on Route Optimization for custom paths."],
        metrics={
            "total_road_segments": len(all_segments),
            "closed_segments": closed_count,
            "unverified_or_stale_segments": unverified_count,
            "route_plans_generated": len(route_plans),
        },
        alerts=list(dict.fromkeys(safety_warnings))[:6],
        data_sources=["ROAD_NETWORK_FEED", "WEATHER_ADVISORY_OVERLAY"],
    )

    return {
        "output": output.to_dict(),
        "route_plans": route_plans,
        "safety_warnings": list(dict.fromkeys(safety_warnings)),
    }
