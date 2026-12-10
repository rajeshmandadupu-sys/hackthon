from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.api.deps import get_current_user
from app.core.database import get_db
from app.models.models import (
    EmergencyIncident,
    EmergencyRequest,
    Facility,
    RoadSegment,
    User,
    Vehicle,
    Warehouse,
    WeatherAlert,
)

router = APIRouter(prefix="/api/map", tags=["Live Map"])


@router.get("/overview")
def get_map_overview(
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    incidents = db.query(EmergencyIncident).all()
    warehouses = db.query(Warehouse).all()
    facilities = db.query(Facility).all()
    vehicles = db.query(Vehicle).all()
    requests = db.query(EmergencyRequest).filter(EmergencyRequest.status != "Delivered").all()
    roads = db.query(RoadSegment).all()
    weather = db.query(WeatherAlert).all()

    return {
        "incidents": [
            {
                "id": i.id,
                "code": i.code,
                "title": i.title,
                "emergency_type": i.emergency_type,
                "severity": i.severity,
                "status": i.status,
                "location_name": i.location_name,
                "latitude": i.latitude,
                "longitude": i.longitude,
                "affected_population": i.affected_population,
                "ai_summary": i.ai_summary,
                "is_simulated": i.is_simulated,
            }
            for i in incidents
        ],
        "warehouses": [
            {
                "id": w.id,
                "code": w.code,
                "name": w.name,
                "city": w.city,
                "latitude": w.latitude,
                "longitude": w.longitude,
                "capacity_units": w.capacity_units,
                "status": w.status,
            }
            for w in warehouses
        ],
        "facilities": [
            {
                "id": f.id,
                "code": f.code,
                "name": f.name,
                "facility_type": f.facility_type,
                "city": f.city,
                "latitude": f.latitude,
                "longitude": f.longitude,
                "capacity": f.capacity,
                "status": f.status,
            }
            for f in facilities
        ],
        "vehicles": [
            {
                "id": v.id,
                "vehicle_code": v.vehicle_code,
                "vehicle_type": v.vehicle_type,
                "operator_name": v.operator_name,
                "current_location": v.current_location,
                "latitude": v.latitude,
                "longitude": v.longitude,
                "assigned_destination": v.assigned_destination,
                "destination_lat": v.destination_lat,
                "destination_lng": v.destination_lng,
                "availability": v.availability,
                "delivery_status": v.delivery_status,
                "is_simulated_gps": v.is_simulated_gps,
                "gps_label": "SIMULATED GPS" if v.is_simulated_gps else "LIVE GPS",
            }
            for v in vehicles
        ],
        "delivery_destinations": [
            {
                "id": r.id,
                "request_code": r.request_code,
                "incident_location": r.incident_location,
                "latitude": r.latitude,
                "longitude": r.longitude,
                "priority": r.priority,
                "required_supplies": r.required_supplies,
                "quantity": r.quantity,
                "status": r.status,
            }
            for r in requests
        ],
        "road_segments": [
            {
                "id": rd.id,
                "segment_code": rd.segment_code,
                "name": rd.name,
                "origin_lat": rd.origin_lat,
                "origin_lng": rd.origin_lng,
                "dest_lat": rd.dest_lat,
                "dest_lng": rd.dest_lng,
                "status": rd.status,
                "restriction_note": rd.restriction_note,
                "weather_impact": rd.weather_impact,
                "last_verified_at": rd.last_verified_at.isoformat() if rd.last_verified_at else None,
            }
            for rd in roads
        ],
        "weather_alerts": [
            {
                "alert_code": w.alert_code,
                "region": w.region,
                "severity": w.severity,
                "alert_type": w.alert_type,
                "data_source": w.data_source,
                "is_live": w.is_live,
            }
            for w in weather
        ],
    }
