import math
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List, Optional
from sqlalchemy.orm import Session
from app.models.models import RoadSegment, Warehouse, WeatherAlert


def haversine_km(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
    r = 6371.0
    p1 = math.radians(lat1)
    p2 = math.radians(lat2)
    dp = math.radians(lat2 - lat1)
    dl = math.radians(lng2 - lng1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return round(2 * r * math.atan2(math.sqrt(a), math.sqrt(1 - a)), 2)


def evaluate_routes(
    db: Session,
    warehouse: Warehouse,
    destination_name: str,
    dest_lat: float,
    dest_lng: float,
    vehicle_type: str = "Relief Truck",
    avoid_unverified: bool = True,
    include_weather_checks: bool = True,
) -> Dict[str, Any]:
    segments: List[RoadSegment] = db.query(RoadSegment).all()
    weather_alerts: List[WeatherAlert] = db.query(WeatherAlert).all() if include_weather_checks else []

    now = datetime.now(timezone.utc).replace(tzinfo=None)
    stale_cutoff = now - timedelta(hours=24)

    severe_weather_regions = [w.region.lower() for w in weather_alerts if w.severity == "SEVERE"]

    direct_km = haversine_km(warehouse.latitude, warehouse.longitude, dest_lat, dest_lng)
    candidate_routes: List[Dict[str, Any]] = []
    missing_or_stale_warnings: List[str] = []

    # Group road segments near the corridor or matching warehouse/destination
    relevant_segments = []
    for seg in segments:
        d_orig = haversine_km(warehouse.latitude, warehouse.longitude, seg.origin_lat, seg.origin_lng)
        d_dest = haversine_km(dest_lat, dest_lng, seg.dest_lat, seg.dest_lng)
        if d_orig < 250 or d_dest < 250 or warehouse.city.lower() in seg.origin_name.lower():
            relevant_segments.append(seg)

    if not relevant_segments:
        missing_or_stale_warnings.append(
            f"No verified road network segments found between {warehouse.name} and {destination_name}. Route safety CANNOT be verified."
        )
        # Provide an unverified direct-corridor estimate explicitly marked unsafe/unverified
        est_dist = round(max(direct_km * 1.28, 5.0), 1)
        est_min = int((est_dist / 42.0) * 60)
        candidate_routes.append({
            "route_id": "RT-UNVERIFIED-CORRIDOR",
            "name": f"Unverified Corridor: {warehouse.city} -> {destination_name}",
            "segments": [],
            "distance_km": est_dist,
            "estimated_duration_min": est_min,
            "status": "UNVERIFIED",
            "safety_verified": False,
            "data_freshness": "MISSING_DATA",
            "known_restrictions": [
                "No telemetry or field verification on this corridor.",
                "SAFETY CANNOT BE VERIFIED — manual scouting or local authority clearance required.",
            ],
            "weather_advisory": "Check local weather before dispatch." if include_weather_checks else "Weather check disabled.",
            "recommended": False,
            "waypoints": [
                [warehouse.latitude, warehouse.longitude],
                [dest_lat, dest_lng],
            ],
            "explanation": "Road data is missing for this origin-destination pair; RescueAI refuses to mark an unverified route as safe.",
        })
        return {
            "warehouse": {"id": warehouse.id, "name": warehouse.name, "city": warehouse.city},
            "destination": {"name": destination_name, "lat": dest_lat, "lng": dest_lng},
            "vehicle_type": vehicle_type,
            "routes": candidate_routes,
            "recommended_route_id": None,
            "safety_verified": False,
            "missing_or_stale_warnings": missing_or_stale_warnings,
            "weather_alerts_considered": len(weather_alerts),
        }

    # Build up to 3 route options from available segments
    for idx, seg in enumerate(relevant_segments[:4]):
        is_stale = seg.last_verified_at is None or seg.last_verified_at < stale_cutoff
        freshness = "FRESH"
        if seg.last_verified_at is None:
            freshness = "MISSING_TIMESTAMP"
        elif is_stale:
            freshness = f"STALE (>24h: {seg.last_verified_at.isoformat()})"

        restrictions: List[str] = []
        if seg.restriction_note:
            restrictions.append(seg.restriction_note)

        # Speed adjustment by vehicle & conditions
        speed_kmh = 55.0
        if "Helicopter" in vehicle_type:
            speed_kmh = 160.0
        elif "Boat" in vehicle_type:
            speed_kmh = 32.0

        weather_penalty = 1.0
        weather_adv = "Clear corridor conditions."
        if include_weather_checks:
            if seg.weather_impact == "SEVERE" or any(r in seg.name.lower() or r in destination_name.lower() for r in severe_weather_regions):
                weather_penalty = 1.45
                weather_adv = "SEVERE WEATHER RESTRICTION: High flood/wind risk on corridor."
                restrictions.append("Severe weather advisory active along corridor.")
            elif seg.weather_impact == "MODERATE":
                weather_penalty = 1.2
                weather_adv = "Moderate weather slowdown expected."

        status_penalty = 1.0
        safety_verified = True
        if seg.status == "CLOSED":
            status_penalty = 99.0
            safety_verified = False
            restrictions.append("ROAD CLOSED — impassable for ground relief convoys.")
        elif seg.status == "UNVERIFIED":
            status_penalty = 2.5
            safety_verified = False
            restrictions.append("UNVERIFIED ROAD — safety cannot be verified.")
        elif seg.status == "RESTRICTED":
            status_penalty = 1.4
            restrictions.append("Weight/convoy restriction in effect; escort recommended.")
        elif seg.status == "CONGESTED":
            status_penalty = 1.35
            restrictions.append("Heavy evacuation traffic congestion reported.")

        if is_stale:
            safety_verified = False
            warning = f"Segment {seg.segment_code} ({seg.name}) verification is stale or missing; route safety cannot be fully verified."
            missing_or_stale_warnings.append(warning)
            restrictions.append("Outdated verification timestamp (>24h).")

        # Calculate connector distance from segment end to exact destination
        tail_km = haversine_km(seg.dest_lat, seg.dest_lng, dest_lat, dest_lng)
        head_km = haversine_km(warehouse.latitude, warehouse.longitude, seg.origin_lat, seg.origin_lng)
        total_km = round(seg.distance_km + (tail_km * 0.4) + (head_km * 0.4), 1)
        est_minutes = int(((total_km / speed_kmh) * 60) * weather_penalty * (1.0 if status_penalty >= 99 else status_penalty))
        if seg.status == "CLOSED" and "Helicopter" not in vehicle_type:
            est_minutes = 999

        candidate_routes.append({
            "route_id": f"RT-{seg.segment_code}",
            "segment_code": seg.segment_code,
            "name": f"{seg.name} Corridor",
            "segments": [seg.segment_code],
            "distance_km": total_km,
            "estimated_duration_min": est_minutes,
            "status": seg.status,
            "safety_verified": safety_verified,
            "data_freshness": freshness,
            "last_verified_at": seg.last_verified_at.isoformat() if seg.last_verified_at else None,
            "known_restrictions": restrictions or ["No active restrictions reported."],
            "weather_advisory": weather_adv,
            "recommended": False,
            "waypoints": [
                [warehouse.latitude, warehouse.longitude],
                [seg.origin_lat, seg.origin_lng],
                [seg.dest_lat, seg.dest_lng],
                [dest_lat, dest_lng],
            ],
            "explanation": "",
        })

    # Choose best verified open/congested/restricted route
    eligible = [
        r for r in candidate_routes
        if r["status"] != "CLOSED" and (not avoid_unverified or r["safety_verified"])
    ]
    eligible.sort(key=lambda r: (0 if r["status"] == "OPEN" else 1, r["estimated_duration_min"]))

    recommended_id: Optional[str] = None
    overall_verified = False
    if eligible:
        best = eligible[0]
        best["recommended"] = True
        best["explanation"] = (
            f"Recommended because status is {best['status']}, telemetry is {best['data_freshness']}, "
            f"and estimated travel time ({best['estimated_duration_min']} min) is optimal among verified corridors."
        )
        recommended_id = best["route_id"]
        overall_verified = best["safety_verified"]
    else:
        missing_or_stale_warnings.append(
            "No verified open route meets safety criteria. Route safety CANNOT be verified; human commander review required."
        )

    for r in candidate_routes:
        if not r["explanation"]:
            if r["status"] == "CLOSED":
                r["explanation"] = "Excluded: Road segment is reported CLOSED."
            elif not r["safety_verified"]:
                r["explanation"] = "Not recommended as primary: Road data is unverified or stale; safety cannot be guaranteed."
            else:
                r["explanation"] = f"Alternative corridor ({r['status']}), +{max(0, r['estimated_duration_min'] - (eligible[0]['estimated_duration_min'] if eligible else 0))} min vs primary."

    candidate_routes.sort(key=lambda r: (0 if r["recommended"] else 1, 0 if r["safety_verified"] else 1, r["estimated_duration_min"]))

    return {
        "warehouse": {"id": warehouse.id, "name": warehouse.name, "city": warehouse.city},
        "destination": {"name": destination_name, "lat": dest_lat, "lng": dest_lng},
        "vehicle_type": vehicle_type,
        "routes": candidate_routes,
        "recommended_route_id": recommended_id,
        "safety_verified": overall_verified,
        "missing_or_stale_warnings": list(dict.fromkeys(missing_or_stale_warnings)),
        "weather_alerts_considered": len(weather_alerts),
    }
