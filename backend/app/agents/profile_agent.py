from app.prompts.system_prompts import PROFILE_AGENT_PROMPT


class ProfileAgent:
    """Builds and normalizes a comprehensive candidate profile."""

    name = "Profile Agent"
    system_prompt = PROFILE_AGENT_PROMPT

    def compute_completeness(self, user_dict: dict) -> dict:
        checks = [
            {"key": "account", "label": "Account registered", "done": bool(user_dict.get("email"))},
            {"key": "resume", "label": "Resume uploaded & parsed", "done": len(user_dict.get("resumeText", "")) > 100},
            {"key": "github", "label": "GitHub connected", "done": bool(user_dict.get("githubConnected"))},
            {"key": "linkedin", "label": "LinkedIn connected", "done": bool(user_dict.get("linkedinConnected"))},
            {
                "key": "preferences",
                "label": "Target role preferences set",
                "done": bool((user_dict.get("preferences") or {}).get("targetRoles")),
            },
        ]
        score = round(sum(1 for c in checks if c["done"]) / len(checks) * 100)
        return {"completeness": score, "checks": checks}

    def get_initials(self, full_name: str) -> str:
        parts = [p for p in (full_name or "").strip().split() if p]
        if not parts:
            return "OS"
        if len(parts) == 1:
            return parts[0][:2].upper()
        return f"{parts[0][0]}{parts[-1][0]}".upper()


profile_agent = ProfileAgent()
