from app.agents.application_agent import application_agent
from app.agents.career_coach_agent import career_coach_agent
from app.agents.github_agent import github_agent
from app.agents.interview_agent import interview_agent
from app.agents.job_discovery_agent import job_discovery_agent
from app.agents.linkedin_agent import linkedin_agent
from app.agents.matching_agent import matching_agent
from app.agents.profile_agent import profile_agent
from app.agents.resume_agent import resume_agent
from app.agents.verification_agent import verification_agent
from app.prompts.system_prompts import MASTER_ORCHESTRATOR_PROMPT


class MasterOrchestrator:
    """Coordinates all 10 specialized OfferShield AI agents across end-to-end workflows."""

    name = "Master Orchestrator"
    system_prompt = MASTER_ORCHESTRATOR_PROMPT

    def __init__(self):
        self.registry = {
            "profile": profile_agent,
            "resume": resume_agent,
            "github": github_agent,
            "linkedin": linkedin_agent,
            "discovery": job_discovery_agent,
            "matching": matching_agent,
            "verification": verification_agent,
            "application": application_agent,
            "interview": interview_agent,
            "coach": career_coach_agent,
        }

    def describe_agents(self) -> list[dict]:
        return [
            {"agent": "Master Orchestrator", "file": "supervisor.py", "responsibility": "Assigns tasks and manages workflows"},
            {"agent": "Profile Agent", "file": "profile_agent.py", "responsibility": "Builds candidate profile"},
            {"agent": "Resume Agent", "file": "resume_agent.py", "responsibility": "Extracts and improves resume information"},
            {"agent": "GitHub Agent", "file": "github_agent.py", "responsibility": "Analyzes repositories, languages, and projects"},
            {"agent": "LinkedIn Agent", "file": "linkedin_agent.py", "responsibility": "Processes supplied profile information"},
            {"agent": "Job Discovery Agent", "file": "job_discovery_agent.py", "responsibility": "Finds suitable jobs"},
            {"agent": "Job Matching Agent", "file": "matching_agent.py", "responsibility": "Calculates match percentage"},
            {"agent": "Verification Agent", "file": "verification_agent.py", "responsibility": "Checks company and job legitimacy"},
            {"agent": "Application Agent", "file": "application_agent.py", "responsibility": "Prepares and submits approved applications"},
            {"agent": "Interview Agent", "file": "interview_agent.py", "responsibility": "Conducts mock interviews"},
            {"agent": "Career Coach Agent", "file": "career_coach_agent.py", "responsibility": "Recommends career improvements"},
        ]

    def run_profile_intelligence_workflow(self, user_dict: dict, learned_skills: list[str] | None = None) -> dict:
        completeness = profile_agent.compute_completeness(user_dict)
        analysis = resume_agent.analyze(user_dict, learned_skills)
        return {"completeness": completeness, "analysis": analysis}

    def run_job_discovery_workflow(self, jobs: list[dict], user_dict: dict, profile_dict: dict, **filters) -> list[dict]:
        scored = [{**j, "match": matching_agent.score(j, user_dict, profile_dict)} for j in jobs]
        return job_discovery_agent.filter_jobs(scored, **filters)

    def run_safe_application_workflow(self, user_dict: dict, profile_dict: dict, job_dict: dict, tone: str = "Confident") -> dict:
        scam_check = verification_agent.investigate(
            company_name=job_dict.get("company", ""),
            job_title=job_dict.get("title", ""),
            company_url=job_dict.get("url", ""),
            recruiter_email=job_dict.get("recruiterEmail", ""),
            job_description=job_dict.get("description", ""),
        )
        pkg = application_agent.prepare_package(user_dict, profile_dict, job_dict, tone)
        return {"package": pkg, "verification": scam_check}


supervisor = MasterOrchestrator()
