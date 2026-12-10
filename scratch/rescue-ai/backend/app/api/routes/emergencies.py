import uuid
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from app.api.deps import get_current_user, record_audit, require_roles
from app.core.database import get_db
from app.models.models import EmergencyIncident, User, WeatherAlert
from app.schemas.schemas import EmergencyCreate, EmergencyOut, EmergencyUpdate, WeatherAlertOut
from app.services.ws_manager import ws_manager

router = APIRouter(prefix="/api/emergencies", tags=["Emergencies"])


@router.get("", response_model=List[EmergencyOut])
def list_emergencies(
    status: Optional[str] = Query(default=None),
    severity: Optional[str] = Query(default=None),
    emergency_type: Optional[str] = Query(default=None),
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    q = db.query(EmergencyIncident)
    if status:
        q = q.filter(EmergencyIncident.status == status)
    if severity:
        q = q.filter(EmergencyIncident.severity == severity)
    if emergency_type:
        q = q.filter(EmergencyIncident.emergency_type == emergency_type)
    return q.order_by(EmergencyIncident.reported_at.desc()).all()


@router.get("/weather", response_model=List[WeatherAlertOut])
def list_weather_alerts(
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    return db.query(WeatherAlert).order_by(WeatherAlert.issued_at.desc()).all()


@router.post("", response_model=EmergencyOut)
async def create_emergency(
    payload: EmergencyCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["admin", "commander", "logistics"])),
):
    code = f"EMG-{uuid.uuid4().hex[:4].upper()}"
    incident = EmergencyIncident(
        code=code,
        title=payload.title,
        emergency_type=payload.emergency_type,
        severity=payload.severity,
        status="ACTIVE",
        location_name=payload.location_name,
        latitude=payload.latitude,
        longitude=payload.longitude,
        affected_population=payload.affected_population,
        description=payload.description,
        is_simulated=payload.is_simulated,
        ai_summary=f"Pending AI triage for {payload.emergency_type} in {payload.location_name}.",
        recommended_priority=f"PENDING - {payload.severity}",
    )
    db.add(incident)
    record_audit(db, current_user, "CREATE_INCIDENT", code, payload.title)
    db.commit()
    db.refresh(incident)
    await ws_manager.broadcast("emergency_created", {"code": incident.code, "severity": incident.severity, "location": incident.location_name})
    return incident


@router.patch("/{incident_id}", response_model=EmergencyOut)
async def update_emergency(
    incident_id: int,
    payload: EmergencyUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["admin", "commander"])),
):
    incident = db.query(EmergencyIncident).filter(EmergencyIncident.id == incident_id).first()
    if not incident:
        raise HTTPException(status_code=404, detail="Emergency incident not found")

    for field, val in payload.model_dump(exclude_unset=True).items():
        setattr(incident, field, val)

    record_audit(db, current_user, "UPDATE_INCIDENT", incident.code, f"Status={incident.status}, Severity={incident.severity}")
    db.commit()
    db.refresh(incident)
    await ws_manager.broadcast("emergency_updated", {"code": incident.code, "status": incident.status})
    return incident
