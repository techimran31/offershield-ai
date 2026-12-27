import re
from datetime import datetime, timezone

import requests

from app.prompts.system_prompts import GITHUB_AGENT_PROMPT


class GitHubAgent:
    """Analyzes public GitHub repositories, languages, stars, and project signals."""

    name = "GitHub Agent"
    system_prompt = GITHUB_AGENT_PROMPT

    def analyze_profile(self, raw_username: str) -> dict:
        username = re.sub(r"^https?://(www\.)?github\.com/", "", (raw_username or "").strip(), flags=re.I)
        username = username.lstrip("@").split("/")[0].strip()
        if not username:
            raise ValueError("Please provide a valid GitHub username or URL.")

        headers = {"User-Agent": "OfferShield-AI/2.0", "Accept": "application/vnd.github+json"}
        try:
            u_res = requests.get(f"https://api.github.com/users/{username}", headers=headers, timeout=8)
            if u_res.status_code == 404:
                raise ValueError(f'GitHub user "{username}" not found.')
            u_res.raise_for_status()
            user = u_res.json()

            r_res = requests.get(f"https://api.github.com/users/{username}/repos?sort=updated&per_page=12", headers=headers, timeout=8)
            repos = r_res.json() if r_res.ok else []
            non_forks = sorted([r for r in repos if not r.get("fork")], key=lambda r: r.get("stargazers_count", 0), reverse=True)

            langs: dict[str, int] = {}
            top_repos = []
            for r in non_forks[:8]:
                lg = r.get("language")
                if lg:
                    langs[lg] = langs.get(lg, 0) + 1
                top_repos.append({
                    "name": r.get("name", ""), "description": r.get("description") or "",
                    "language": lg or "Unknown", "stars": r.get("stargazers_count", 0),
                    "forks": r.get("forks_count", 0), "url": r.get("html_url", ""),
                    "topics": r.get("topics") or [],
                })

            return {
                "source": "live", "username": user.get("login", username),
                "name": user.get("name") or username, "bio": user.get("bio") or "",
                "profileUrl": user.get("html_url") or f"https://github.com/{username}",
                "publicRepos": user.get("public_repos", len(top_repos)),
                "followers": user.get("followers", 0),
                "totalStars": sum(r["stars"] for r in top_repos),
                "languages": [{"name": k, "repos": v} for k, v in sorted(langs.items(), key=lambda i: i[1], reverse=True)],
                "topRepos": top_repos,
                "syncedAt": datetime.now(timezone.utc).isoformat(),
            }
        except ValueError:
            raise
        except Exception as exc:
            return {
                "source": "offline_preview", "username": username, "name": username,
                "bio": "GitHub linked in offline preview mode.", "profileUrl": f"https://github.com/{username}",
                "publicRepos": 0, "followers": 0, "totalStars": 0, "languages": [], "topRepos": [],
                "note": str(exc), "syncedAt": datetime.now(timezone.utc).isoformat(),
            }


github_agent = GitHubAgent()
