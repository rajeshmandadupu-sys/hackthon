import uuid
from datetime import datetime, timezone
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from app.agents.supply_agent import compute_stock_status
from app.api.deps import get_current_user, record_audit, require_roles
from app.core.database import get_db
from app.models.models import EmergencyRequest, InventoryItem, User, Vehicle
from app.schemas.schemas import (
    EmergencyRequestCreate,
    EmergencyRequestOut,
    EmergencyRequestUpdate,
    RequestActionPayload,
)
from app.services.ws_manager import ws_manager

router = APIRouter(prefix="/api/requests", tags=["Emergency Requests"])


def _now_iso() -> str:
    return datetime.now(timezone.utc).replace(tzinfo=None).isoformat()


@router.get("", response_model=List[EmergencyRequestOut])
def list_requests(
    status: Optional[str] = Query(default=None),
    priority: Optional[str] = Query(default=None),
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    q = db.query(EmergencyRequest)
    if status:
        q = q.filter(EmergencyRequest.status == status)
    if priority:
        q = q.filter(EmergencyRequest.priority == priority)
    return q.order_by(EmergencyRequest.created_at.desc()).all()


@router.post("", response_model=EmergencyRequestOut)
async def create_request(
    payload: EmergencyRequestCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["admin", "commander", "logistics"])),
):
    code = f"REQ-{uuid.uuid4().hex[:4].upper()}"
    req = EmergencyRequest(
        request_code=code,
        incident_id=payload.incident_id,
        incident_location=payload.incident_location,
        latitude=payload.latitude,
        longitude=payload.longitude,
        emergency_type=payload.emergency_type,
        priority=payload.priority,
        required_supplies=payload.required_supplies,
        quantity=payload.quantity,
        inventory_item_id=payload.inventory_item_id,
        description=payload.description,
        assigned_warehouse_id=payload.assigned_warehouse_id,
        status="Pending",
        history=[{"timestamp": _now_iso(), "actor": current_user.email, "action": "CREATED", "note": payload.description}],
    )
    db.add(req)
    record_audit(db, current_user, "CREATE_REQUEST", code, payload.required_supplies)
    db.commit()
    db.refresh(req)
    await ws_manager.broadcast("request_created", {"request_code": req.request_code, "priority": req.priority})
    return req


@router.patch("/{request_id}", response_model=EmergencyRequestOut)
def update_request(
    request_id: int,
    payload: EmergencyRequestUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["admin", "commander", "logistics"])),
):
    req = db.query(EmergencyRequest).filter(EmergencyRequest.id == request_id).first()
    if not req:
        raise HTTPException(status_code=404, detail="Request not found")

    for field, val in payload.model_dump(exclude_unset=True).items():
        setattr(req, field, val)

    hist = list(req.history or [])
    hist.append({"timestamp": _now_iso(), "actor": current_user.email, "action": "EDITED", "note": "Updated request details"})
    req.history = hist
    record_audit(db, current_user, "UPDATE_REQUEST", req.request_code, "Edited request fields")
    db.commit()
    db.refresh(req)
    return req


@router.post("/{request_id}/approve", response_model=EmergencyRequestOut)
async def approve_request(
    request_id: int,
    payload: RequestActionPayload,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["admin", "commander"])),
):
    req = db.query(EmergencyRequest).filter(EmergencyRequest.id == request_id).first()
    if not req:
        raise HTTPException(status_code=404, detail="Request not found")
    if req.status in ("Delivered", "Rejected"):
        raise HTTPException(status_code=400, detail=f"Cannot approve request in status {req.status}")

    req.status = "Approved"
    if payload.warehouse_id:
        req.assigned_warehouse_id = payload.warehouse_id
    if payload.inventory_item_id:
        req.inventory_item_id = payload.inventory_item_id
    hist = list(req.history or [])
    hist.append({"timestamp": _now_iso(), "actor": current_user.email, "action": "APPROVED", "note": payload.note or "Approved by command."})
    req.history = hist

    record_audit(db, current_user, "APPROVE_REQUEST", req.request_code, payload.note or "")
    db.commit()
    db.refresh(req)
    await ws_manager.broadcast("request_updated", {"request_code": req.request_code, "status": req.status})
    return req


@router.post("/{request_id}/reject", response_model=EmergencyRequestOut)
async def reject_request(
    request_id: int,
    payload: RequestActionPayload,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["admin", "commander"])),
):
    req = db.query(EmergencyRequest).filter(EmergencyRequest.id == request_id).first()
    if not req:
        raise HTTPException(status_code=404, detail="Request not found")

    req.status = "Rejected"
    hist = list(req.history or [])
    hist.append({"timestamp": _now_iso(), "actor": current_user.email, "action": "REJECTED", "note": payload.note or "Rejected by command."})
    req.history = hist

    record_audit(db, current_user, "REJECT_REQUEST", req.request_code, payload.note or "")
    db.commit()
    db.refresh(req)
    await ws_manager.broadcast("request_updated", {"request_code": req.request_code, "status": req.status})
    return req


@router.post("/{request_id}/dispatch", response_model=EmergencyRequestOut)
async def dispatch_request(
    request_id: int,
    payload: RequestActionPayload,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["admin", "commander", "logistics"])),
):
    req = db.query(EmergencyRequest).filter(EmergencyRequest.id == request_id).first()
    if not req:
        raise HTTPException(status_code=404, detail="Request not found")
    if req.status != "Approved":
        raise HTTPException(status_code=400, detail="Request must be Approved before dispatch")

    # Deduct inventory if linked
    inv_id = payload.inventory_item_id or req.inventory_item_id
    if inv_id:
        item = db.query(InventoryItem).filter(InventoryItem.id == inv_id).first()
        if item:
            if item.available_quantity < req.quantity:
                raise HTTPException(
                    status_code=400,
                    detail=f"Insufficient stock for {item.product_name}: {item.available_quantity} available, {req.quantity} required",
                )
            item.available_quantity -= req.quantity
            item.stock_status = compute_stock_status(item.available_quantity, item.required_quantity)
            req.inventory_item_id = item.id
            req.assigned_warehouse_id = item.warehouse_id

    veh_id = payload.vehicle_id or req.assigned_vehicle_id
    if veh_id:
        veh = db.query(Vehicle).filter(Vehicle.id == veh_id).first()
        if veh:
            veh.availability = "IN_TRANSIT"
            veh.delivery_status = "EN_ROUTE"
            veh.assigned_destination = req.incident_location
            veh.destination_lat = req.latitude
            veh.destination_lng = req.longitude
            req.assigned_vehicle_id = veh.id

    req.status = "Dispatched"
    hist = list(req.history or [])
    hist.append({"timestamp": _now_iso(), "actor": current_user.email, "action": "DISPATCHED", "note": payload.note or "Convoy dispatched."})
    req.history = hist

    record_audit(db, current_user, "DISPATCH_REQUEST", req.request_code, payload.note or "")
    db.commit()
    db.refresh(req)
    await ws_manager.broadcast("request_dispatched", {"request_code": req.request_code})
    return req


@router.post("/{request_id}/deliver", response_model=EmergencyRequestOut)
async def mark_delivered(
    request_id: int,
    payload: RequestActionPayload,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["admin", "commander", "logistics"])),
):
    req = db.query(EmergencyRequest).filter(EmergencyRequest.id == request_id).first()
    if not req:
        raise HTTPException(status_code=404, detail="Request not found")
    if req.status != "Dispatched":
        raise HTTPException(status_code=400, detail="Only Dispatched requests can be marked Delivered")

    req.status = "Delivered"
    if req.assigned_vehicle_id:
        veh = db.query(Vehicle).filter(Vehicle.id == req.assigned_vehicle_id).first()
        if veh:
            veh.availability = "AVAILABLE"
            veh.delivery_status = "DELIVERED"
            veh.current_location = req.incident_location
            veh.latitude = req.latitude
            veh.longitude = req.longitude
            veh.assigned_destination = None

    hist = list(req.history or [])
    hist.append({"timestamp": _now_iso(), "actor": current_user.email, "action": "DELIVERED", "note": payload.note or "Supplies delivered."})
    req.history = hist

    record_audit(db, current_user, "DELIVER_REQUEST", req.request_code, payload.note or "")
    db.commit()
    db.refresh(req)
    await ws_manager.broadcast("request_delivered", {"request_code": req.request_code})
    return req
