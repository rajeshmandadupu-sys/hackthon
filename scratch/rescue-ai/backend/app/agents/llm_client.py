import json
from typing import Any, Dict, Optional
import httpx
from sqlalchemy.orm import Session
from app.core.config import get_settings
from app.models.models import SystemSetting


def get_runtime_llm_config(db: Optional[Session]) -> Dict[str, str]:
    settings = get_settings()
    config = {
        "provider": settings.LLM_PROVIDER,
        "api_key": settings.LLM_API_KEY,
        "model": settings.LLM_MODEL,
        "base_url": settings.LLM_BASE_URL,
    }
    if db is not None:
        rows = db.query(SystemSetting).filter(
            SystemSetting.key.in_(["llm_provider", "llm_api_key", "llm_model", "llm_base_url"])
        ).all()
        mapping = {r.key: r.value for r in rows}
        if mapping.get("llm_provider"):
            config["provider"] = mapping["llm_provider"]
        if mapping.get("llm_api_key"):
            config["api_key"] = mapping["llm_api_key"]
        if mapping.get("llm_model"):
            config["model"] = mapping["llm_model"]
        if mapping.get("llm_base_url"):
            config["base_url"] = mapping["llm_base_url"]
    return config


async def generate_structured_summary(
    db: Optional[Session],
    system_prompt: str,
    context_payload: Dict[str, Any],
) -> Dict[str, Any]:
    """
    Calls configured LLM provider if an API key is set and provider != 'rule_based'.
    Returns {'used_llm': bool, 'provider': str, 'text': Optional[str], 'error': Optional[str]}.
    Never raises; cleanly signals fallback so deterministic agent logic always completes.
    """
    cfg = get_runtime_llm_config(db)
    provider = (cfg.get("provider") or "rule_based").lower()
    api_key = (cfg.get("api_key") or "").strip()

    if provider == "rule_based" or not api_key:
        return {
            "used_llm": False,
            "provider": "rule_based_fallback",
            "text": None,
            "error": None,
        }

    user_content = json.dumps(context_payload, default=str)[:6000]

    try:
        async with httpx.AsyncClient(timeout=15.0) as client:
            if provider == "openai_compatible":
                base_url = cfg["base_url"].rstrip("/")
                resp = await client.post(
                    f"{base_url}/chat/completions",
                    headers={
                        "Authorization": f"Bearer {api_key}",
                        "Content-Type": "application/json",
                    },
                    json={
                        "model": cfg["model"] or "gpt-4o-mini",
                        "temperature": 0.2,
                        "messages": [
                            {"role": "system", "content": system_prompt},
                            {"role": "user", "content": user_content},
                        ],
                    },
                )
                resp.raise_for_status()
                data = resp.json()
                text = data["choices"][0]["message"]["content"]
                return {"used_llm": True, "provider": "openai_compatible", "text": text, "error": None}

            if provider == "gemini":
                model = cfg["model"] or "gemini-2.0-flash"
                url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
                resp = await client.post(
                    url,
                    params={"key": api_key},
                    json={
                        "contents": [
                            {
                                "role": "user",
                                "parts": [{"text": f"{system_prompt}\n\nContext JSON:\n{user_content}"}],
                            }
                        ]
                    },
                )
                resp.raise_for_status()
                data = resp.json()
                text = data["candidates"][0]["content"]["parts"][0]["text"]
                return {"used_llm": True, "provider": "gemini", "text": text, "error": None}

    except Exception as exc:
        return {
            "used_llm": False,
            "provider": "rule_based_fallback",
            "text": None,
            "error": f"LLM unavailable ({type(exc).__name__}); executed deterministic rule-based fallback.",
        }

    return {
        "used_llm": False,
        "provider": "rule_based_fallback",
        "text": None,
        "error": None,
    }
