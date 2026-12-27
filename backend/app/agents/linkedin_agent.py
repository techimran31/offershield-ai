import re
from datetime import datetime, timezone

from app.prompts.system_prompts import LINKEDIN_AGENT_PROMPT


class LinkedInAgent:
    """Processes user-supplied LinkedIn URLs and exported summaries."""

    name = "LinkedIn Agent"
    system_prompt = LINKEDIN_AGENT_PROMPT

    def process(self, url: str = "", headline: str = "", imported_summary: str = "") -> dict:
        clean_url = (url or "").strip()
        m = re.search(r"linkedin\.com/in/([^/?#]+)", clean_url, flags=re.I)
        handle = m.group(1) if m else ""
        if not clean_url and not imported_summary.strip():
            raise ValueError("Provide a LinkedIn profile URL or exported summary text.")
        return {
            "source": "imported_export" if imported_summary.strip() else "url_linked",
            "url": clean_url or (f"https://www.linkedin.com/in/{handle}" if handle else ""),
            "handle": handle,
            "headline": headline.strip(),
            "importedSummary": imported_summary.strip(),
            "syncedAt": datetime.now(timezone.utc).isoformat(),
        }


linkedin_agent = LinkedInAgent()
