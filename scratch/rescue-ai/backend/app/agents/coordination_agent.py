import uuid
from typing import Any, Dict, List
from sqlalchemy.orm import Session
from app.agents.base import AgentOutput
from app.agents.llm_client import generate_structured_summary
from app.models.models import ApprovalDecision


async def run_coordination_agent(
    db: Session,
    run_id: int,
    emergency_res: Dict[str, Any],
    weather_res: Dict[str, Any],
    supply_res: Dict[str, Any],
    vehicle_res: Dict[str, Any],
    route_res: Dict[str, Any],
) -> Dict[str, Any]:
    prioritized_incidents = emergency_res["prioritized_incidents"]
    proposed_allocations = supply_res["proposed_allocations"]
    proposed_assignments = vehicle_res["proposed_assignments"]
    route_plans = route_res["route_plans"]
    weather_alerts = weather_res["weather_alerts"]

    route_by_req = {rp["request_code"]: rp for rp in route_plans}
    assign_by_req = {a["request_code"]: a for a in proposed_assignments}

    unified_actions: List[Dict[str, Any]] = []
    created_approvals: List[Dict[str, Any]] = []

    for alloc in proposed_allocations:
        req_code = alloc["request_code"]
        assign = assign_by_req.get(req_code)
        route_plan = route_by_req.get(req_code)

        route_verified = route_plan["safety_verified"] if route_plan else False
        rec_route_name = "Pending Road Verification"
        if route_plan and route_plan["routes"]:
            rec_route_name = route_plan["routes"][0]["name"]

        action_item = {
            "request_id": alloc["request_id"],
            "request_code": req_code,
            "priority": alloc["priority"],
            "destination": alloc["incident_location"],
            "supply_plan": f"{alloc['recommended_alloc_qty']}x {alloc['product_name']} from {alloc['warehouse_name']}",
            "vehicle_plan": f"{assign['vehicle_code']} ({assign['vehicle_type']})" if assign else "No idle vehicle available (queue for next turnaround)",
            "route_plan": rec_route_name,
            "route_safety_verified": route_verified,
            "requires_human_approval": True,
        }
        unified_actions.append(action_item)

        # Avoid duplicating identical pending approvals for the same request
        existing_pending = (
            db.query(ApprovalDecision)
            .filter(
                ApprovalDecision.request_id == alloc["request_id"],
                ApprovalDecision.status == "PENDING_APPROVAL",
            )
            .first()
        )
        if not existing_pending:
            decision_code = f"APR-{uuid.uuid4().hex[:6].upper()}"
            risk_level = "CRITICAL" if (alloc["priority"] == "CRITICAL" or not route_verified) else "HIGH"
            rationale = (
                f"Swarm recommends allocating {alloc['recommended_alloc_qty']} units of {alloc['product_name']} "
                f"from {alloc['warehouse_name']} to {alloc['incident_location']}"
                + (f" via {assign['vehicle_code']} along {rec_route_name}." if assign else ".")
                + ("" if route_verified else " WARNING: Route safety unverified; commander clearance mandatory.")
            )
            approval = ApprovalDecision(
                decision_code=decision_code,
                run_id=run_id,
                request_id=alloc["request_id"],
                title=f"Authorize Dispatch for {req_code} -> {alloc['incident_location']}",
                action_type="VEHICLE_DISPATCH" if assign else "SUPPLY_ALLOCATION",
                proposed_payload={
                    "request_id": alloc["request_id"],
                    "request_code": req_code,
                    "inventory_item_id": alloc["inventory_item_id"],
                    "quantity": alloc["recommended_alloc_qty"],
                    "warehouse_id": alloc["warehouse_id"],
                    "vehicle_id": assign["vehicle_id"] if assign else None,
                    "vehicle_code": assign["vehicle_code"] if assign else None,
                    "route_name": rec_route_name,
                    "route_safety_verified": route_verified,
                },
                risk_level=risk_level,
                rationale=rationale,
                status="PENDING_APPROVAL",
            )
            db.add(approval)
            db.flush()
            created_approvals.append({
                "id": approval.id,
                "decision_code": approval.decision_code,
                "title": approval.title,
                "risk_level": approval.risk_level,
                "status": approval.status,
            })

    db.commit()

    severe_weather = [w for w in weather_alerts if w["severity"] == "SEVERE"]
    rule_plan_summary = (
        f"Unified Emergency Response Plan compiled across {len(prioritized_incidents)} active incident(s), "
        f"{len(severe_weather)} severe weather alert(s), and {len(unified_actions)} proposed dispatch operation(s). "
        f"All {len(created_approvals)} new high-impact action(s) are gated under PENDING_APPROVAL for human command sign-off."
    )

    llm_resp = await generate_structured_summary(
        db,
        "You are the Coordination Agent for RescueAI. Summarize the unified multi-agent disaster response plan in 3 concise operational bullet sentences, emphasizing human approval before dispatch.",
        {
            "top_incidents": prioritized_incidents[:3],
            "severe_weather": severe_weather[:3],
            "unified_actions": unified_actions[:4],
            "route_warnings": route_res["safety_warnings"][:3],
        },
    )
    final_summary = llm_resp["text"] if llm_resp["used_llm"] and llm_resp["text"] else rule_plan_summary

    recommendations = [
        "HUMAN APPROVAL REQUIRED: Review and approve/reject pending dispatch proposals before releasing inventory or vehicles.",
    ]
    if route_res["safety_warnings"]:
        recommendations.append("Verify unverified/stale road corridors with field scouts before authorizing ground convoys.")
    if supply_res["shortages"]:
        recommendations.append("Trigger emergency procurement for critical supply shortages identified by Supply Agent.")

    unified_plan = {
        "executive_summary": final_summary,
        "analysis_mode": "llm_enhanced" if llm_resp["used_llm"] else "rule_based_fallback",
        "llm_note": llm_resp.get("error"),
        "human_approval_required": True,
        "prioritized_incidents": prioritized_incidents[:5],
        "proposed_dispatches": unified_actions,
        "weather_precautions": weather_res["output"]["recommendations"],
        "route_safety_warnings": route_res["safety_warnings"],
        "new_approvals_created": created_approvals,
    }

    output = AgentOutput(
        agent_id="coordination_agent",
        agent_name="Coordination Agent",
        role="Swarm Synthesis & Human-in-the-Loop Governance",
        status="COMPLETED",
        workload_pct=min(96, 40 + len(unified_actions) * 12),
        analysis_summary=final_summary,
        recommendations=recommendations,
        metrics={
            "unified_actions": len(unified_actions),
            "new_approvals_queued": len(created_approvals),
            "auto_dispatched": 0,  # Strictly 0: human approval always required
            "analysis_mode": unified_plan["analysis_mode"],
        },
        alerts=[
            f"APPROVAL REQUIRED: {a['decision_code']} - {a['title']}" for a in created_approvals
        ],
        data_sources=["ALL_SWARM_AGENTS"],
    )

    return {
        "output": output.to_dict(),
        "unified_plan": unified_plan,
        "analysis_mode": unified_plan["analysis_mode"],
    }
