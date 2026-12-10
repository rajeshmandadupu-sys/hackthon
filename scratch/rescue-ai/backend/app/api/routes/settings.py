from typing import Dict
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.api.deps import get_current_user, record_audit, require_roles
from app.core.database import get_db
from app.models.models import SystemSetting, User
from app.schemas.schemas import SettingsUpdate

router = APIRouter(prefix="/api/settings", tags=["Settings"])


def _read_settings_dict(db: Session) -> Dict[str, str]:
    rows = db.query(SystemSetting).all()
    return {r.key: r.value for r in rows}


@router.get("")
def get_system_settings(
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    raw = _read_settings_dict(db)
    api_key = raw.get("llm_api_key", "")
    masked = f"{api_key[:4]}...{api_key[-4:]}" if len(api_key) >= 10 else ("Configured" if api_key else "")
    return {
        "demo_mode": raw.get("demo_mode", "true").lower() == "true",
        "llm_provider": raw.get("llm_provider", "rule_based"),
        "llm_api_key_masked": masked,
        "llm_api_key_configured": bool(api_key),
        "llm_model": raw.get("llm_model", "gpt-4o-mini"),
        "llm_base_url": raw.get("llm_base_url", "https://api.openai.com/v1"),
        "live_weather_enabled": raw.get("live_weather_enabled", "false").lower() == "true",
        "low_stock_threshold_pct": int(raw.get("low_stock_threshold_pct", "30")),
        "auto_telemetry_interval_sec": int(raw.get("auto_telemetry_interval_sec", "15")),
    }


@router.put("")
def update_system_settings(
    payload: SettingsUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["admin", "commander"])),
):
    updates = payload.model_dump(exclude_unset=True)
    for key, val in updates.items():
        # Don't overwrite API key with empty string unless explicitly clearing via special marker
        if key == "llm_api_key" and val is None:
            continue
        str_val = str(val).lower() if isinstance(val, bool) else str(val)
        row = db.query(SystemSetting).filter(SystemSetting.key == key).first()
        if row:
            row.value = str_val
        else:
            db.add(SystemSetting(key=key, value=str_val, is_secret=(key == "llm_api_key")))

    record_audit(db, current_user, "UPDATE_SETTINGS", "SystemSettings", f"Updated keys: {', '.join(updates.keys())}")
    db.commit()
    return get_system_settings(db=db, _=current_user)
