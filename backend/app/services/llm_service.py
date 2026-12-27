import json
import os
from typing import Any


def get_ai_status() -> dict:
    gemini_key = os.getenv("GEMINI_API_KEY", "").strip()
    openai_key = os.getenv("OPENAI_API_KEY", "").strip()
    if gemini_key:
        return {
            "mode": "cloud",
            "provider": "gemini",
            "label": "Gemini Connected",
            "model": os.getenv("GEMINI_MODEL", "gemini-2.0-flash"),
        }
    if openai_key:
        return {
            "mode": "cloud",
            "provider": "openai",
            "label": "OpenAI Connected",
            "model": os.getenv("OPENAI_MODEL", "gpt-4o-mini"),
        }
    return {
        "mode": "local",
        "provider": "local",
        "label": "Local Multi-Agent Engine",
        "model": "Deterministic NLP & Scoring v2",
    }


def call_llm(system: str, prompt: str, expect_json: bool = False) -> Any:
    """Optional LLM call; cleanly returns None when running offline/local."""
    status = get_ai_status()
    if status["mode"] != "cloud":
        return None
    try:
        if status["provider"] == "gemini":
            from google import genai
            from google.genai import types

            client = genai.Client(api_key=os.getenv("GEMINI_API_KEY"))
            cfg = types.GenerateContentConfig(
                system_instruction=system or None,
                temperature=0.35,
                response_mime_type="application/json" if expect_json else "text/plain",
            )
            resp = client.models.generate_content(model=status["model"], contents=prompt, config=cfg)
            text = (resp.text or "").strip()
            return json.loads(text) if (expect_json and text) else (text or None)
        if status["provider"] == "openai":
            from openai import OpenAI

            client = OpenAI(api_key=os.getenv("OPENAI_API_KEY"))
            kwargs: dict[str, Any] = {
                "model": status["model"],
                "temperature": 0.35,
                "messages": [{"role": "system", "content": system}, {"role": "user", "content": prompt}],
            }
            if expect_json:
                kwargs["response_format"] = {"type": "json_object"}
            resp = client.chat.completions.create(**kwargs)
            text = (resp.choices[0].message.content or "").strip()
            return json.loads(text) if (expect_json and text) else (text or None)
    except Exception:
        return None
    return None
