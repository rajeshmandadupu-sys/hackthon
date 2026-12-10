from datetime import datetime, timezone
from typing import List
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.api.deps import get_current_user, record_audit, require_roles
from app.core.database import get_db
from app.models.models import RoadSegment, User, Warehouse
from app.schemas.schemas import (
    RoadSegmentCreate,
    RoadSegmentOut,
    RoadSegmentUpdate,
    RouteOptimizeRequest,
)
from app.services.routing_service import evaluate_routes

router = APIRouter(prefix="/api/routes", tags=["Route Optimization"])


@router.get("/segments", response_model=List[RoadSegmentOut])
def list_road_segments(
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    return db.query(RoadSegment).order_by(RoadSegment.segment_code.asc()).all()


@router.post("/segments", response_model=RoadSegmentOut)
def create_road_segment(
    payload: RoadSegmentCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["admin", "commander", "logistics"])),
):
    if db.query(RoadSegment).filter(RoadSegment.segment_code == payload.segment_code).first():
        raise HTTPException(status_code=400, detail="Segment code already exists")
    now = datetime.now(timezone.utc).replace(tzinfo=None)
    seg = RoadSegment(
        segment_code=payload.segment_code,
        name=payload.name,
        origin_name=payload.origin_name,
        destination_name=payload.destination_name,
        origin_lat=payload.origin_lat,
        origin_lng=payload.origin_lng,
        dest_lat=payload.dest_lat,
        dest_lng=payload.dest_lng,
        distance_km=payload.distance_km,
        base_duration_min=payload.base_duration_min,
        status=payload.status,
        restriction_note=payload.restriction_note,
        weather_impact=payload.weather_impact,
        last_verified_at=None if payload.status == "UNVERIFIED" else now,
    )
    db.add(seg)
    record_audit(db, current_user, "CREATE_ROAD_SEGMENT", payload.segment_code, payload.name)
    db.commit()
    db.refresh(seg)
    return seg


@router.patch("/segments/{segment_id}", response_model=RoadSegmentOut)
def update_road_segment(
    segment_id: int,
    payload: RoadSegmentUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["admin", "commander", "logistics"])),
):
    seg = db.query(RoadSegment).filter(RoadSegment.id == segment_id).first()
    if not seg:
        raise HTTPException(status_code=404, detail="Road segment not found")

    if payload.status is not None:
        seg.status = payload.status
    if payload.restriction_note is not None:
        seg.restriction_note = payload.restriction_note
    if payload.weather_impact is not None:
        seg.weather_impact = payload.weather_impact
    if payload.mark_verified_now:
        seg.last_verified_at = datetime.now(timezone.utc).replace(tzinfo=None)

    record_audit(db, current_user, "UPDATE_ROAD_SEGMENT", seg.segment_code, f"Status={seg.status}")
    db.commit()
    db.refresh(seg)
    return seg


@router.post("/optimize")
def optimize_route(
    payload: RouteOptimizeRequest,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    wh = db.query(Warehouse).filter(Warehouse.id == payload.warehouse_id).first()
    if not wh:
        raise HTTPException(status_code=404, detail="Starting warehouse not found")

    return evaluate_routes(
        db=db,
        warehouse=wh,
        destination_name=payload.destination_name,
        dest_lat=payload.destination_lat,
        dest_lng=payload.destination_lng,
        vehicle_type=payload.vehicle_type,
        avoid_unverified=payload.avoid_unverified,
        include_weather_checks=payload.include_weather_checks,
    )
