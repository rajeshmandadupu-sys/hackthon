from typing import Any, Dict, List, Optional
from sqlalchemy.orm import Session
from app.agents.base import AgentOutput
from app.agents.llm_client import generate_structured_summary
from app.models.models import EmergencyIncident


SEVERITY_SCORE = {"CRITICAL": 4, "HIGH": 3, "MEDIUM": 2, "LOW": 1}


async def run_emergency_agent(
    db: Session,
    target_incident_id: Optional[int] = None,
) -> Dict[str, Any]:
    query = db.query(EmergencyIncident).filter(EmergencyIncident.status != "RESOLVED")
    incidents: List[EmergencyIncident] = query.all()

    if target_incident_id:
        focused = [i for i in incidents if i.id == target_incident_id]
        if focused:
            incidents = focused

    # Rank incidents by severity and affected population
    ranked = sorted(
        incidents,
        key=lambda i: (SEVERITY_SCORE.get(i.severity, 0), i.affected_population),
        reverse=True,
    )

    critical_count = sum(1 for i in ranked if i.severity == "CRITICAL")
    high_count = sum(1 for i in ranked if i.severity == "HIGH")
    total_affected = sum(i.affected_population for i in ranked)
    affected_locations = [i.location_name for i in ranked]

    prioritized = []
    for idx, inc in enumerate(ranked, start=1):
        priority_label = f"P{min(idx, 4)} - {inc.severity}"
        concise_summary = (
            f"[{inc.code}] {inc.emergency_type.replace('_', ' ').title()} in {inc.location_name} "
            f"affecting ~{inc.affected_population:,} people. Severity assessed as {inc.severity}."
        )
        inc.ai_summary = concise_summary
        inc.recommended_priority = priority_label
        prioritized.append({
            "id": inc.id,
            "code": inc.code,
            "title": inc.title,
            "emergency_type": inc.emergency_type,
            "severity": inc.severity,
            "location_name": inc.location_name,
            "latitude": inc.latitude,
            "longitude": inc.longitude,
            "affected_population": inc.affected_population,
            "recommended_priority": priority_label,
            "summary": concise_summary,
        })

    db.commit()

    rule_summary = (
        f"Monitored {len(ranked)} active/contained incidents ({critical_count} CRITICAL, {high_count} HIGH) "
        f"across {len(affected_locations)} zones impacting ~{total_affected:,} citizens."
    )

    llm_resp = await generate_structured_summary(
        db,
        "You are the Emergency Monitoring Agent in RescueAI. Provide a 2-sentence operational situation summary and priority callout.",
        {"incidents": prioritized[:5], "critical_count": critical_count, "total_affected": total_affected},
    )
    analysis_summary = llm_resp["text"] if llm_resp["used_llm"] and llm_resp["text"] else rule_summary

    recommendations = []
    if prioritized:
        top = prioritized[0]
        recommendations.append(
            f"Prioritize {top['code']} ({top['location_name']}) as {top['recommended_priority']} for immediate resource staging."
        )
    if critical_count > 0:
        recommendations.append(f"Escalate {critical_count} CRITICAL incident(s) for Commander review and multi-warehouse relief mobilization.")
    if not prioritized:
        recommendations.append("No active emergency incidents requiring triage; maintain continuous monitoring.")

    output = AgentOutput(
        agent_id="emergency_agent",
        agent_name="Emergency Monitoring Agent",
        role="Incident Classification & Severity Triage",
        status="COMPLETED" if critical_count == 0 else "WARNING",
        workload_pct=min(95, 30 + len(ranked) * 12),
        analysis_summary=analysis_summary,
        recommendations=recommendations,
        metrics={
            "active_incidents": len(ranked),
            "critical_incidents": critical_count,
            "high_incidents": high_count,
            "total_affected_population": total_affected,
            "llm_used": llm_resp["used_llm"],
        },
        alerts=[f"{i['code']}: {i['severity']} {i['emergency_type']} at {i['location_name']}" for i in prioritized if i["severity"] in ("CRITICAL", "HIGH")],
        data_sources=["SIMULATED_INCIDENT_FEED" if any(i.is_simulated for i in ranked) else "LIVE_INCIDENT_DB"],
    )

    return {"output": output.to_dict(), "prioritized_incidents": prioritized, "llm_meta": llm_resp}
