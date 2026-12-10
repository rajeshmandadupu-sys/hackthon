from datetime import datetime, timezone
from typing import List
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.agents.swarm_orchestrator import execute_swarm_analysis
from app.api.deps import get_current_user, record_audit, require_roles
from app.core.database import get_db
from app.models.models import (
    AgentMessage,
    AgentRun,
    ApprovalDecision,
    EmergencyRequest,
    InventoryItem,
    User,
    Vehicle,
)
from app.agents.supply_agent import compute_stock_status
from app.schemas.schemas import AgentAnalyzeRequest, ApprovalOut, ApprovalReviewPayload
from app.services.ws_manager import ws_manager

router = APIRouter(prefix="/api/agents", tags=["AI Command Center"])


@router.get("/status")
def get_agents_overview(
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    latest_run = db.query(AgentRun).order_by(AgentRun.id.desc()).first()
    recent_runs = db.query(AgentRun).order_by(AgentRun.id.desc()).limit(5).all()
    approvals = db.query(ApprovalDecision).order_by(ApprovalDecision.created_at.desc()).limit(20).all()

    messages = []
    if latest_run:
        msgs = (
            db.query(AgentMessage)
            .filter(AgentMessage.run_id == latest_run.id)
            .order_by(AgentMessage.id.asc())
            .all()
        )
        messages = [
            {
                "id": m.id,
                "sender_agent": m.sender_agent,
                "recipient_agent": m.recipient_agent,
                "message_type": m.message_type,
                "content": m.content,
                "timestamp": m.timestamp.isoformat(),
            }
            for m in msgs
        ]

    return {
        "latest_run": {
            "id": latest_run.id,
            "run_code": latest_run.run_code,
            "triggered_by": latest_run.triggered_by,
            "analysis_mode": latest_run.analysis_mode,
            "status": latest_run.status,
            "summary": latest_run.summary,
            "unified_plan": latest_run.unified_plan,
            "agent_results": latest_run.agent_results,
            "created_at": latest_run.created_at.isoformat(),
        } if latest_run else None,
        "messages": messages,
        "recent_runs": [
            {
                "id": r.id,
                "run_code": r.run_code,
                "triggered_by": r.triggered_by,
                "analysis_mode": r.analysis_mode,
                "status": r.status,
                "summary": r.summary,
                "created_at": r.created_at.isoformat(),
            }
            for r in recent_runs
        ],
        "approvals": [ApprovalOut.model_validate(a).model_dump() for a in approvals],
    }


@router.post("/analyze")
async def run_ai_emergency_analysis(
    payload: AgentAnalyzeRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["admin", "commander", "logistics"])),
):
    result = await execute_swarm_analysis(
        db=db,
        triggered_by=current_user.email,
        incident_id=payload.incident_id,
        force_live_weather=payload.force_live_weather,
    )
    record_audit(db, current_user, "RUN_AI_SWARM", result["run_code"], f"Mode={result['analysis_mode']}")
    db.commit()
    await ws_manager.broadcast("swarm_completed", {"run_code": result["run_code"], "mode": result["analysis_mode"]})
    return result


@router.get("/approvals", response_model=List[ApprovalOut])
def list_approvals(
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    return db.query(ApprovalDecision).order_by(ApprovalDecision.created_at.desc()).all()


@router.post("/approvals/{approval_id}/review", response_model=ApprovalOut)
async def review_approval(
    approval_id: int,
    payload: ApprovalReviewPayload,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["admin", "commander"])),
):
    approval = db.query(ApprovalDecision).filter(ApprovalDecision.id == approval_id).first()
    if not approval:
        raise HTTPException(status_code=404, detail="Approval decision not found")
    if approval.status != "PENDING_APPROVAL":
        raise HTTPException(status_code=400, detail=f"Decision already {approval.status}")

    now = datetime.now(timezone.utc).replace(tzinfo=None)
    approval.status = payload.decision
    approval.reviewed_by = current_user.email
    approval.review_note = payload.review_note or f"{payload.decision} by {current_user.email}"
    approval.reviewed_at = now

    if payload.decision == "APPROVED":
        prop = approval.proposed_payload or {}
        req_id = prop.get("request_id") or approval.request_id
        inv_id = prop.get("inventory_item_id")
        qty = int(prop.get("quantity") or 0)
        veh_id = prop.get("vehicle_id")

        # Safely deduct inventory without allowing negative quantities
        if inv_id and qty > 0:
            item = db.query(InventoryItem).filter(InventoryItem.id == inv_id).first()
            if item:
                if item.available_quantity < qty:
                    raise HTTPException(
                        status_code=400,
                        detail=f"Cannot approve: insufficient stock for {item.product_name} ({item.available_quantity} available, {qty} needed)",
                    )
                item.available_quantity -= qty
                item.stock_status = compute_stock_status(item.available_quantity, item.required_quantity)

        req = db.query(EmergencyRequest).filter(EmergencyRequest.id == req_id).first() if req_id else None
        if veh_id:
            veh = db.query(Vehicle).filter(Vehicle.id == veh_id).first()
            if veh:
                veh.availability = "IN_TRANSIT"
                veh.delivery_status = "EN_ROUTE"
                if req:
                    veh.assigned_destination = req.incident_location
                    veh.destination_lat = req.latitude
                    veh.destination_lng = req.longitude

        if req:
            req.status = "Dispatched" if veh_id else "Approved"
            if prop.get("warehouse_id"):
                req.assigned_warehouse_id = prop.get("warehouse_id")
            if veh_id:
                req.assigned_vehicle_id = veh_id
            hist = list(req.history or [])
            hist.append({
                "timestamp": now.isoformat(),
                "actor": current_user.email,
                "action": f"HUMAN_APPROVED_{req.status.upper()}",
                "note": approval.review_note,
            })
            req.history = hist

    record_audit(db, current_user, f"APPROVAL_{payload.decision}", approval.decision_code, approval.review_note or "")
    db.commit()
    db.refresh(approval)
    await ws_manager.broadcast("approval_updated", {"decision_code": approval.decision_code, "status": approval.status})
    return approval
