import re

from app.prompts.system_prompts import MATCHING_AGENT_PROMPT


class MatchingAgent:
    """Calculates transparent weighted match percentages between candidates and jobs."""

    name = "Job Matching Agent"
    system_prompt = MATCHING_AGENT_PROMPT

    def score(self, job: dict, user_dict: dict | None, profile_dict: dict | None) -> dict:
        user_skills = {s["name"].lower() for s in (profile_dict or {}).get("skills", [])} | {
            s.lower() for s in (profile_dict or {}).get("learnedSkills", [])
        }
        prefs = (user_dict or {}).get("preferences") or {}
        reqs = job.get("requirements") or []
        nice = job.get("niceToHave") or []

        matched = [r for r in reqs if r.lower() in user_skills]
        missing = [r for r in reqs if r.lower() not in user_skills]
        bonus = [n for n in nice if n.lower() in user_skills]

        req_ratio = len(matched) / len(reqs) if reqs else 0.5
        bonus_ratio = len(bonus) / len(nice) if nice else 0.0
        skill_score = round(min(100, req_ratio * 82 + bonus_ratio * 18))

        pref_score = 50
        targets = [r.lower() for r in prefs.get("targetRoles", [])]
        title_l = job.get("title", "").lower()
        if targets:
            hit = any(any(len(w) > 2 and w in title_l for w in t.split()) for t in targets)
            pref_score += 28 if hit else 5
        else:
            pref_score += 15
        modes = [m.lower() for m in prefs.get("workModes", [])]
        if not modes or job.get("workMode", "").lower() in modes:
            pref_score += 12
        min_sal = int(prefs.get("salaryMin") or 0)
        if not min_sal or int(job.get("salaryMax") or 0) >= min_sal:
            pref_score += 10
        pref_score = min(100, pref_score)

        def _exp_lvl(v: str) -> int:
            lv = (v or "").lower()
            if re.search(r"entry|intern|junior", lv):
                return 0
            if "mid" in lv:
                return 2
            if re.search(r"senior|sr", lv):
                return 3
            return 4

        diff = abs(_exp_lvl(job.get("experienceLevel", "")) - _exp_lvl(prefs.get("experienceLevel", "Mid-Level")))
        exp_score = {0: 100, 1: 82, 2: 60}.get(diff, 40)

        overall = round(skill_score * 0.6 + pref_score * 0.25 + exp_score * 0.15)
        if job.get("scamStatus") in ("high_risk", "critical"):
            overall = max(15, overall - 25)

        parts = []
        if matched:
            parts.append(f"Matches {len(matched)}/{len(reqs)} core skills ({', '.join(matched[:4])})")
        if missing:
            parts.append(f"Gap in {', '.join(missing[:2])}")
        if job.get("workMode", "").lower() in modes:
            parts.append(f"Fits {job['workMode']} preference")

        return {
            "overallScore": overall, "skillScore": skill_score,
            "preferenceScore": pref_score, "experienceScore": exp_score,
            "matchedSkills": matched, "missingSkills": missing, "matchedBonus": bonus,
            "rationale": " • ".join(parts) + "." if parts else "Limited overlap with listed requirements.",
        }


matching_agent = MatchingAgent()
