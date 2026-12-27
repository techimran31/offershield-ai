from app.prompts.system_prompts import CAREER_COACH_AGENT_PROMPT

RESOURCE_HINTS = {
    "Kubernetes": "Deploy a 2-service stack locally with kind/minikube and health probes.",
    "Terraform": "Provision a small VPC + service module with remote state.",
    "Redis": "Build a token-bucket rate limiter and TTL cache layer.",
    "System Design": "Practice URL shortener, webhook ingestion, and multi-tenant RAG.",
    "Docker": "Write a multi-stage Dockerfile and docker-compose setup.",
    "AWS": "Deploy a containerized API on ECS/Lambda with least-privilege IAM.",
    "Testing": "Add unit tests plus 2 critical Playwright E2E flows.",
    "GraphQL": "Build a typed schema with batched resolvers to prevent N+1 queries.",
}


class CareerCoachAgent:
    """Computes Career Readiness, interview trends, skill-gap roadmap, and weekly recommendations."""

    name = "Career Coach Agent"
    system_prompt = CAREER_COACH_AGENT_PROMPT

    def compute_analytics(self, user: dict, profile: dict, jobs: list[dict], applications: list[dict], interviews: list[dict], scam_reports: list[dict], goals: list[dict]) -> dict:
        prof_score = 0
        if user.get("fullName") and user.get("email"):
            prof_score += 20
        if len(user.get("resumeText", "")) > 200:
            prof_score += 25
        if user.get("linkedinConnected"):
            prof_score += 15
        if user.get("githubConnected"):
            prof_score += 15
        prof_score += round((profile.get("atsScore", 0)) * 0.25)
        prof_score = min(100, prof_score)

        learned = profile.get("learnedSkills", [])
        learned_set = {s.lower() for s in learned}
        unresolved = [m for m in profile.get("missingSkills", []) if m["skill"].lower() not in learned_set]
        crit_left = sum(1 for m in unresolved if m["priority"] == "Critical")
        skill_score = max(15, min(100, round(100 - crit_left * 12 - (len(unresolved) - crit_left) * 3)))

        submitted = [a for a in applications if a["status"] in ("submitted", "screening", "interview", "offer")]
        offers = [a for a in applications if a["status"] == "offer"]
        iv_stage = [a for a in applications if a["status"] in ("interview", "offer")]
        app_score = min(100, len(submitted) * 18 + len(iv_stage) * 16 + len(offers) * 25 + min(20, len(applications) * 5))

        completed = [i for i in interviews if i["status"] == "completed" and i.get("overallScore") is not None]
        avg_iv = round(sum(i["overallScore"] for i in completed) / len(completed)) if completed else 0
        iv_score = min(100, round(avg_iv * 0.8 + min(20, len(completed) * 5))) if completed else 0

        readiness = round((prof_score + skill_score + app_score + iv_score) / 4)
        stages = {"drafted": 0, "submitted": 0, "screening": 0, "interview": 0, "offer": 0, "rejected": 0}
        for a in applications:
            if a["status"] in stages:
                stages[a["status"]] += 1

        trend = [
            {"label": f"#{idx+1} {iv['track']}", "score": int(iv["overallScore"]), "track": iv["track"]}
            for idx, iv in enumerate(sorted(completed, key=lambda x: x.get("completedAt") or x.get("startedAt") or ""))
        ]

        roadmap = [
            {"skill": s, "priority": "Completed", "learned": True, "resourceHint": "Closed milestone"}
            for s in learned
        ] + [
            {"skill": m["skill"], "priority": m["priority"], "learned": False,
             "resourceHint": RESOURCE_HINTS.get(m["skill"], f"Build a focused mini-project applying {m['skill']}.")}
            for m in unresolved[:10]
        ]

        actions = []
        if crit_left:
            actions.append({"module": "Profile", "agent": "Career Coach Agent", "title": f"Close critical skill gap: {next(m['skill'] for m in unresolved if m['priority']=='Critical')}", "detail": "Practice with a mini-project and mark learned."})
        if stages["drafted"]:
            actions.append({"module": "Applications", "agent": "Application Agent", "title": f"Approve {stages['drafted']} drafted application(s)", "detail": "Human approval gate prevents silent auto-submission."})
        if len(completed) < 4:
            actions.append({"module": "Interviews", "agent": "Interview Agent", "title": "Complete another mock interview track", "detail": "Boost interview readiness across Technical, HR, Coding, and Project tracks."})
        if any(j.get("scamStatus") == "unchecked" for j in jobs):
            actions.append({"module": "Jobs", "agent": "Verification Agent", "title": "Run scam check on unverified jobs", "detail": "Check recruiter emails and domains before applying."})

        return {
            "careerReadiness": readiness,
            "pillars": [
                {"key": "profile", "label": "Profile & ATS", "score": prof_score, "note": f"ATS {profile.get('atsScore',0)}/100"},
                {"key": "skills", "label": "Skill Alignment", "score": skill_score, "note": f"{crit_left} critical gap(s) left"},
                {"key": "applications", "label": "Application Pipeline", "score": app_score, "note": f"{len(submitted)} submitted · {len(offers)} offer(s)"},
                {"key": "interviews", "label": "Interview Readiness", "score": iv_score, "note": f"Avg {avg_iv}/100 ({len(completed)} sessions)" if completed else "No sessions yet"},
            ],
            "pipeline": {
                "total": len(applications), "stageCounts": stages,
                "responseRate": round((stages["screening"] + stages["interview"] + stages["offer"]) / len(submitted) * 100) if submitted else 0,
            },
            "interviews": {"totalCompleted": len(completed), "averageScore": avg_iv, "trend": trend},
            "skills": {"totalDetected": len(profile.get("skills", [])), "learnedCount": len(learned), "criticalGaps": crit_left, "roadmap": roadmap},
            "safety": {"investigationsCount": len(scam_reports), "highRiskFlagged": sum(1 for r in scam_reports if r["riskScore"] >= 45)},
            "nextActions": actions,
            "goals": goals,
        }


career_coach_agent = CareerCoachAgent()
