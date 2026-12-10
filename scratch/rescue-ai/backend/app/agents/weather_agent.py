from typing import Any, Dict, List
import httpx
from sqlalchemy.orm import Session
from app.agents.base import AgentOutput
from app.core.config import get_settings
from app.models.models import SystemSetting, WeatherAlert


def _is_live_weather_enabled(db: Session, force_live: bool) -> bool:
    if force_live:
        return True
    row = db.query(SystemSetting).filter(SystemSetting.key == "live_weather_enabled").first()
    if row is not None:
        return row.value.lower() == "true"
    return get_settings().LIVE_WEATHER_ENABLED


async def run_weather_agent(
    db: Session,
    prioritized_incidents: List[Dict[str, Any]],
    force_live_weather: bool = False,
) -> Dict[str, Any]:
    alerts: List[WeatherAlert] = db.query(WeatherAlert).all()
    live_enabled = _is_live_weather_enabled(db, force_live_weather)

    live_observations: List[Dict[str, Any]] = []
    live_fetch_error = None

    if live_enabled and prioritized_incidents:
        target = prioritized_incidents[0]
        try:
            async with httpx.AsyncClient(timeout=8.0) as client:
                resp = await client.get(
                    "https://api.open-meteo.com/v1/forecast",
                    params={
                        "latitude": target["latitude"],
                        "longitude": target["longitude"],
                        "current": "temperature_2m,precipitation,wind_speed_10m",
                    },
                )
                resp.raise_for_status()
                cur = resp.json().get("current", {})
                live_observations.append({
                    "region": target["location_name"],
                    "temperature_c": cur.get("temperature_2m"),
                    "precipitation_mm": cur.get("precipitation"),
                    "wind_speed_kmh": cur.get("wind_speed_10m"),
                    "data_source": "LIVE_OPEN_METEO",
                    "is_live": True,
                })
        except Exception as exc:
            live_fetch_error = f"Live weather API unreachable ({type(exc).__name__}); using labeled simulated weather alerts."

    severe_alerts = [a for a in alerts if a.severity == "SEVERE"]
    precautions: List[str] = []
    for a in severe_alerts:
        for p in (a.precautions or []):
            if p not in precautions:
                precautions.append(p)

    if live_observations:
        obs = live_observations[0]
        if (obs.get("wind_speed_kmh") or 0) > 50 or (obs.get("precipitation_mm") or 0) > 15:
            precautions.append(f"LIVE WEATHER RISK at {obs['region']}: High wind ({obs['wind_speed_kmh']} km/h) / precipitation ({obs['precipitation_mm']} mm).")

    if not precautions:
        precautions.append("Maintain standard monsoon/convoy waterproof tarping and VHF radio checks.")

    sources = list({a.data_source for a in alerts})
    if live_observations:
        sources.append("LIVE_OPEN_METEO")

    summary_parts = [
        f"Evaluated {len(alerts)} active weather alerts ({len(severe_alerts)} SEVERE)."
    ]
    if live_observations:
        obs = live_observations[0]
        summary_parts.append(
            f"Live Open-Meteo telemetry for {obs['region']}: {obs['temperature_c']}°C, "
            f"wind {obs['wind_speed_kmh']} km/h, rain {obs['precipitation_mm']} mm."
        )
    else:
        summary_parts.append("Operating on clearly labeled SIMULATED_DEMO weather feeds.")
    if live_fetch_error:
        summary_parts.append(live_fetch_error)

    output = AgentOutput(
        agent_id="weather_agent",
        agent_name="Weather Intelligence Agent",
        role="Meteorological Risk & Advisory Analysis",
        status="WARNING" if severe_alerts else "COMPLETED",
        workload_pct=min(90, 25 + len(alerts) * 14),
        analysis_summary=" ".join(summary_parts),
        recommendations=precautions[:5],
        metrics={
            "total_alerts": len(alerts),
            "severe_alerts": len(severe_alerts),
            "live_telemetry_count": len(live_observations),
            "live_weather_enabled": live_enabled,
        },
        alerts=[
            f"[{a.data_source}] {a.severity}: {a.alert_type} in {a.region} (Wind {a.wind_speed_kmh} km/h)"
            for a in alerts
        ],
        data_sources=sources or ["SIMULATED_DEMO"],
    )

    return {
        "output": output.to_dict(),
        "weather_alerts": [
            {
                "alert_code": a.alert_code,
                "region": a.region,
                "alert_type": a.alert_type,
                "severity": a.severity,
                "wind_speed_kmh": a.wind_speed_kmh,
                "precipitation_mm": a.precipitation_mm,
                "data_source": a.data_source,
                "is_live": a.is_live,
            }
            for a in alerts
        ],
        "live_observations": live_observations,
    }
