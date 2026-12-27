import json
from datetime import datetime, timezone

from sqlalchemy.orm import Session

from app.agents.supervisor import supervisor
from app.models.entities import AgentLog, CandidateProfile, User
from app.services.security import uid
from app.tools.serializers import serialize_profile, serialize_user


def log_agent_action(db: Session, user_id: str, agent_name: str, module: str, action: str, detail: str = "") -> None:
    db.add(AgentLog(id=uid("log"), user_id=user_id, agent_name=agent_name, module=module, action=action, detail=detail))
    db.commit()


def sync_profile_analysis(db: Session, user: User, learned_override: list[str] | None = None) -> dict:
    existing = db.query(CandidateProfile).filter(CandidateProfile.user_id == user.id).first()
    existing_dict = serialize_profile(existing)
    learned = learned_override if learned_override is not None else existing_dict.get("learnedSkills", [])

    result = supervisor.run_profile_intelligence_workflow(serialize_user(user), learned)
    a = result["analysis"]
    now = datetime.now(timezone.utc)

    if not existing:
        existing = CandidateProfile(user_id=user.id)
        db.add(existing)
    existing.skills_json = json.dumps(a["skills"])
    existing.education_json = json.dumps(a["education"])
    existing.experience_json = json.dumps(a["experience"])
    existing.projects_json = json.dumps(a["projects"])
    existing.certifications_json = json.dumps(a["certifications"])
    existing.missing_skills_json = json.dumps(a["missingSkills"])
    existing.learned_skills_json = json.dumps(a["learnedSkills"])
    existing.recommendations_json = json.dumps(a["recommendations"])
    existing.ats_score = a["atsScore"]
    existing.summary = a["summary"]
    existing.analyzed_at = now
    db.commit()
    db.refresh(existing)
    return {**serialize_profile(existing), "completeness": result["completeness"]}
