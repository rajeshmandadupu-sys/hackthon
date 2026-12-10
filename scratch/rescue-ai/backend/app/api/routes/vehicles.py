from datetime import datetime, timezone
from typing import List
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.api.deps import get_current_user, record_audit, require_roles
from app.core.database import get_db
from app.models.models import EmergencyRequest, User, Vehicle
from app.schemas.schemas import VehicleAssignPayload, VehicleCreate, VehicleOut, VehicleUpdate
from app.services.ws_manager import ws_manager

router = APIRouter(prefix="/api/vehicles", tags=["Vehicles"])


@router.get("", response_model=List[VehicleOut])
def list_vehicles(
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    return db.query(Vehicle).order_by(Vehicle.vehicle_code.asc()).all()


@router.post("", response_model=VehicleOut)
async def register_vehicle(
    payload: VehicleCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["admin", "commander", "logistics"])),
):
    if db.query(Vehicle).filter(Vehicle.vehicle_code == payload.vehicle_code).first():
        raise HTTPException(status_code=400, detail="Vehicle code already exists")

    vehicle = Vehicle(
        vehicle_code=payload.vehicle_code,
        vehicle_type=payload.vehicle_type,
        operator_name=payload.operator_name,
        capacity_units=payload.capacity_units,
        current_location=payload.current_location,
        latitude=payload.latitude,
        longitude=payload.longitude,
        availability="AVAILABLE",
        delivery_status="IDLE",
        is_simulated_gps=True,
    )
    db.add(vehicle)
    record_audit(db, current_user, "REGISTER_VEHICLE", payload.vehicle_code, payload.vehicle_type)
    db.commit()
    db.refresh(vehicle)
    await ws_manager.broadcast("vehicle_registered", {"vehicle_code": vehicle.vehicle_code})
    return vehicle


@router.patch("/{vehicle_id}", response_model=VehicleOut)
def update_vehicle(
    vehicle_id: int,
    payload: VehicleUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["admin", "commander", "logistics"])),
):
    vehicle = db.query(Vehicle).filter(Vehicle.id == vehicle_id).first()
    if not vehicle:
        raise HTTPException(status_code=404, detail="Vehicle not found")

    for field, val in payload.model_dump(exclude_unset=True).items():
        setattr(vehicle, field, val)
    vehicle.last_updated = datetime.now(timezone.utc).replace(tzinfo=None)

    record_audit(db, current_user, "UPDATE_VEHICLE", vehicle.vehicle_code, f"Status={vehicle.availability}")
    db.commit()
    db.refresh(vehicle)
    return vehicle


@router.post("/{vehicle_id}/assign", response_model=VehicleOut)
async def assign_vehicle(
    vehicle_id: int,
    payload: VehicleAssignPayload,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["admin", "commander", "logistics"])),
):
    vehicle = db.query(Vehicle).filter(Vehicle.id == vehicle_id).first()
    if not vehicle:
        raise HTTPException(status_code=404, detail="Vehicle not found")
    if vehicle.availability == "MAINTENANCE":
        raise HTTPException(status_code=400, detail="Cannot assign vehicle in MAINTENANCE")

    vehicle.assigned_destination = payload.destination
    vehicle.destination_lat = payload.destination_lat
    vehicle.destination_lng = payload.destination_lng
    vehicle.availability = "IN_TRANSIT"
    vehicle.delivery_status = "EN_ROUTE"
    vehicle.last_updated = datetime.now(timezone.utc).replace(tzinfo=None)

    if payload.request_id:
        req = db.query(EmergencyRequest).filter(EmergencyRequest.id == payload.request_id).first()
        if req:
            req.assigned_vehicle_id = vehicle.id

    record_audit(db, current_user, "ASSIGN_VEHICLE", vehicle.vehicle_code, f"Dest={payload.destination}")
    db.commit()
    db.refresh(vehicle)
    await ws_manager.broadcast("vehicle_assigned", {"vehicle_code": vehicle.vehicle_code, "destination": payload.destination})
    return vehicle


@router.post("/simulate-step", response_model=List[VehicleOut])
async def simulate_vehicle_movement(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["admin", "commander", "logistics"])),
):
    """Advances IN_TRANSIT simulated GPS vehicles 25% closer to their assigned destination."""
    vehicles = db.query(Vehicle).all()
    now = datetime.now(timezone.utc).replace(tzinfo=None)
    moved = 0
    for v in vehicles:
        if v.availability == "IN_TRANSIT" and v.destination_lat is not None and v.destination_lng is not None:
            v.is_simulated_gps = True
            d_lat = v.destination_lat - v.latitude
            d_lng = v.destination_lng - v.longitude
            if abs(d_lat) < 0.015 and abs(d_lng) < 0.015:
                v.latitude = v.destination_lat
                v.longitude = v.destination_lng
                v.current_location = v.assigned_destination or v.current_location
                v.delivery_status = "DELIVERED"
                v.availability = "AVAILABLE"
            else:
                v.latitude = round(v.latitude + d_lat * 0.30, 5)
                v.longitude = round(v.longitude + d_lng * 0.30, 5)
                v.delivery_status = "EN_ROUTE"
            v.last_updated = now
            moved += 1

    record_audit(db, current_user, "SIMULATE_GPS_STEP", "Fleet", f"Updated {moved} in-transit simulated vehicles")
    db.commit()
    updated = db.query(Vehicle).order_by(Vehicle.vehicle_code.asc()).all()
    await ws_manager.broadcast("vehicles_moved", {"moved_count": moved})
    return updated
