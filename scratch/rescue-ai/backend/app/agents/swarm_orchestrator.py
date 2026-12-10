import uuid
from typing import Any, Dict, Optional
from sqlalchemy.orm import Session
from app.agents.coordination_agent import run_coordination_agent
from app.agents.emergency_agent import run_emergency_agent
from app.agents.route_agent import run_route_agent
from app.agents.supply_agent import run_supply_agent
from app.agents.vehicle_agent import run_vehicle_agent
from app.agents.weather_agent import run_weather_agent
from app.models.models import AgentMessage, AgentRun


async def execute_swarm_analysis(
    db: Session,
    triggered_by: str,
    incident_id: Optional[int] = None,
    force_live_weather: bool = False,
) -> Dict[str, Any]:
    run_code = f"RUN-{uuid.uuid4().hex[:8].upper()}"
    agent_run = AgentRun(
        run_code=run_code,
        triggered_by=triggered_by,
        incident_id=incident_id,
        analysis_mode="rule_based_fallback",
        status="RUNNING",
        summary="Swarm execution in progress...",
        unified_plan={},
        agent_results=[],
    )
    db.add(agent_run)
    db.flush()

    def log_msg(sender: str, recipient: str, msg_type: str, content: str, payload: Dict[str, Any]):
        db.add(
            AgentMessage(
                run_id=agent_run.id,
                sender_agent=sender,
                recipient_agent=recipient,
                message_type=msg_type,
                content=content,
                payload=payload,
            )
        )

    # 1. Emergency Monitoring Agent
    emergency_res = await run_emergency_agent(db, target_incident_id=incident_id)
    log_msg(
        "Emergency Monitoring Agent",
        "Weather Intelligence Agent",
        "INCIDENT_TRIAGE",
        f"Triaged {len(emergency_res['prioritized_incidents'])} incident(s); requesting weather risk overlay.",
        {"top_incident": emergency_res["prioritized_incidents"][:1]},
    )

    # 2. Weather Intelligence Agent
    weather_res = await run_weather_agent(
        db,
        prioritized_incidents=emergency_res["prioritized_incidents"],
        force_live_weather=force_live_weather,
    )
    log_msg(
        "Weather Intelligence Agent",
        "Supply Management Agent",
        "WEATHER_RISK_BRIEF",
        f"Assessed {len(weather_res['weather_alerts'])} weather alert(s); forwarding hazard zones for supply staging.",
        {"severe_count": weather_res["output"]["metrics"]["severe_alerts"]},
    )

    # 3. Supply Management Agent
    supply_res = await run_supply_agent(db)
    log_msg(
        "Supply Management Agent",
        "Vehicle Coordination Agent",
        "ALLOCATION_PROPOSAL",
        f"Prepared {len(supply_res['proposed_allocations'])} non-negative supply allocation(s) and flagged {len(supply_res['shortages'])} shortage(s).",
        {"allocations_count": len(supply_res["proposed_allocations"])},
    )

    # 4. Vehicle Coordination Agent
    vehicle_res = await run_vehicle_agent(db, proposed_allocations=supply_res["proposed_allocations"])
    log_msg(
        "Vehicle Coordination Agent",
        "Route Optimization Agent",
        "FLEET_STAGING",
        f"Matched {len(vehicle_res['proposed_assignments'])} vehicle(s) [SIMULATED GPS]; requesting safe corridor evaluation.",
        {"assignments_count": len(vehicle_res["proposed_assignments"])},
    )

    # 5. Route Optimization Agent
    route_res = await run_route_agent(db, proposed_assignments=vehicle_res["proposed_assignments"])
    log_msg(
        "Route Optimization Agent",
        "Coordination Agent",
        "CORRIDOR_SAFETY_REPORT",
        f"Evaluated {len(route_res['route_plans'])} corridor(s); {len(route_res['safety_warnings'])} safety warning(s) flagged.",
        {"warnings_count": len(route_res["safety_warnings"])},
    )

    # 6. Coordination Agent
    coord_res = await run_coordination_agent(
        db=db,
        run_id=agent_run.id,
        emergency_res=emergency_res,
        weather_res=weather_res,
        supply_res=supply_res,
        vehicle_res=vehicle_res,
        route_res=route_res,
    )
    log_msg(
        "Coordination Agent",
        "Human Incident Commander",
        "APPROVAL_GATE",
        f"Unified response plan ready. {len(coord_res['unified_plan']['new_approvals_created'])} action(s) awaiting human approval.",
        {"human_approval_required": True},
    )

    all_outputs = [
        emergency_res["output"],
        weather_res["output"],
        supply_res["output"],
        vehicle_res["output"],
        route_res["output"],
        coord_res["output"],
    ]

    agent_run.analysis_mode = coord_res["analysis_mode"]
    agent_run.status = "COMPLETED"
    agent_run.summary = coord_res["unified_plan"]["executive_summary"]
    agent_run.unified_plan = coord_res["unified_plan"]
    agent_run.agent_results = all_outputs
    db.commit()
    db.refresh(agent_run)

    messages = (
        db.query(AgentMessage)
        .filter(AgentMessage.run_id == agent_run.id)
        .order_by(AgentMessage.id.asc())
        .all()
    )

    return {
        "run_id": agent_run.id,
        "run_code": agent_run.run_code,
        "triggered_by": agent_run.triggered_by,
        "analysis_mode": agent_run.analysis_mode,
        "status": agent_run.status,
        "summary": agent_run.summary,
        "unified_plan": agent_run.unified_plan,
        "agent_results": agent_run.agent_results,
        "messages": [
            {
                "id": m.id,
                "sender_agent": m.sender_agent,
                "recipient_agent": m.recipient_agent,
                "message_type": m.message_type,
                "content": m.content,
                "timestamp": m.timestamp.isoformat(),
            }
            for m in messages
        ],
        "created_at": agent_run.created_at.isoformat(),
    }
