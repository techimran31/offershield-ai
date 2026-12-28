import json
from typing import Optional

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.agents.career_coach_agent import career_coach_agent
from app.agents.github_agent import github_agent
from app.agents.linkedin_agent import linkedin_agent
from app.agents.profile_agent import profile_agent
from app.agents.supervisor import supervisor
from app.database.connection import get_db
from app.models.entities import (
    AgentLog,
    Application,
    CareerGoal,
    InterviewSession,
    JobListing,
    ScamReport,
    User,
)
from app.services.security import get_current_user, uid
from app.tools.document_tools import extract_text_from_file
from app.tools.serializers import (
    serialize_application,
    serialize_interview,
    serialize_job,
    serialize_profile,
    serialize_scam_report,
    serialize_user,
)
from app.workflows.orchestrator import log_agent_action, sync_profile_analysis

router = APIRouter(prefix="/api/profile", tags=["Profile & Analytics"])


class ProfileUpdate(BaseModel):
    fullName: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    location: Optional[str] = None
    headline: Optional[str] = None
    bio: Optional[str] = None
    portfolioUrl: Optional[str] = None
    preferences: Optional[dict] = None


class GitHubConnectRequest(BaseModel):
    username: str


class LinkedInConnectRequest(BaseModel):
    url: Optional[str] = ""
    headline: Optional[str] = ""
    importedSummary: Optional[str] = ""


class PortfolioRequest(BaseModel):
    url: Optional[str] = ""


class GoalCreateRequest(BaseModel):
    title: str
    category: Optional[str] = "Growth"
    targetValue: int = 1


class GoalUpdateRequest(BaseModel):
    currentValue: Optional[int] = None
    completed: Optional[bool] = None


@router.get("")
def get_profile(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    u_dict = serialize_user(user)
    p_dict = serialize_profile(user.profile) if user.profile else sync_profile_analysis(db, user)
    return {
        "user": u_dict,
        "profile": p_dict,
        "completeness": profile_agent.compute_completeness(u_dict),
    }


@router.put("")
def update_profile(payload: ProfileUpdate, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if payload.fullName is not None and payload.fullName.strip():
        user.full_name = payload.fullName.strip()
        user.avatar_initials = profile_agent.get_initials(user.full_name)
    if payload.email is not None:
        clean_email = payload.email.strip().lower()
        if not clean_email or "@" not in clean_email:
            raise HTTPException(status_code=400, detail="Valid email is required")
        existing = db.query(User).filter(User.email == clean_email, User.id != user.id).first()
        if existing:
            raise HTTPException(status_code=400, detail="Email is already in use by another account")
        user.email = clean_email
    if payload.phone is not None:
        user.phone = payload.phone
    if payload.location is not None:
        user.location = payload.location
    if payload.headline is not None:
        user.headline = payload.headline
    if payload.bio is not None:
        user.bio = payload.bio
    if payload.portfolioUrl is not None:
        clean_p = payload.portfolioUrl.strip()
        if clean_p and not clean_p.startswith(("http://", "https://")):
            clean_p = f"https://{clean_p}"
        user.portfolio_url = clean_p
    if payload.preferences is not None:
        cur_prefs = serialize_user(user)["preferences"]
        user.preferences_json = json.dumps({**cur_prefs, **payload.preferences})

    db.commit()
    db.refresh(user)
    profile_data = sync_profile_analysis(db, user)
    log_agent_action(db, user.id, "Profile Agent", "M1", "Profile updated", "Preferences updated and re-analyzed.")
    return {"user": serialize_user(user), "profile": profile_data, "completeness": profile_agent.compute_completeness(serialize_user(user))}


@router.post("/github")
def connect_github(payload: GitHubConnectRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    try:
        gh_data = github_agent.analyze_profile(payload.username)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))

    user.github_username = gh_data["username"]
    user.github_connected = True
    user.github_data_json = json.dumps(gh_data)
    db.commit()
    db.refresh(user)

    profile_data = sync_profile_analysis(db, user)
    log_agent_action(db, user.id, "GitHub Agent", "M1", "GitHub synchronized", f"@{gh_data['username']} ({gh_data['source']})")
    return {"user": serialize_user(user), "profile": profile_data, "github": gh_data}


@router.post("/linkedin")
def connect_linkedin(payload: LinkedInConnectRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    try:
        li_data = linkedin_agent.process(payload.url or "", payload.headline or user.headline, payload.importedSummary or "")
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))

    user.linkedin_url = li_data["url"]
    user.linkedin_connected = True
    user.linkedin_data_json = json.dumps(li_data)
    db.commit()
    db.refresh(user)

    profile_data = sync_profile_analysis(db, user)
    log_agent_action(db, user.id, "LinkedIn Agent", "M1", "LinkedIn connected", li_data.get("handle") or li_data["url"])
    return {"user": serialize_user(user), "profile": profile_data, "linkedin": li_data}


@router.post("/portfolio")
def save_portfolio(payload: PortfolioRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    clean_url = (payload.url or "").strip()
    if clean_url and not clean_url.startswith(("http://", "https://")):
        clean_url = f"https://{clean_url}"
    user.portfolio_url = clean_url
    db.commit()
    db.refresh(user)
    log_agent_action(
        db,
        user.id,
        "Profile Agent",
        "M1",
        "Portfolio link updated" if clean_url else "Portfolio link cleared",
        clean_url or "Removed optional portfolio URL.",
    )
    return {"user": serialize_user(user), "portfolioUrl": clean_url}


@router.get("/agents")
def list_agents():
    return {"agents": supervisor.describe_agents()}


@router.get("/logs")
def get_logs(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    rows = db.query(AgentLog).filter(AgentLog.user_id == user.id).order_by(AgentLog.created_at.desc()).limit(25).all()
    return {
        "logs": [
            {
                "id": r.id, "agentName": r.agent_name, "module": r.module,
                "action": r.action, "detail": r.detail,
                "createdAt": r.created_at.isoformat() if r.created_at else None,
            }
            for r in rows
        ]
    }


@router.get("/analytics")
def get_analytics(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    u_dict = serialize_user(user)
    p_dict = serialize_profile(user.profile) if user.profile else sync_profile_analysis(db, user)
    jobs = [serialize_job(j) for j in db.query(JobListing).all()]
    jobs_map = {j.id: j for j in db.query(JobListing).all()}
    apps = [serialize_application(a, jobs_map.get(a.job_id)) for a in db.query(Application).filter(Application.user_id == user.id).all()]
    ivs = [serialize_interview(i) for i in db.query(InterviewSession).filter(InterviewSession.user_id == user.id).all()]
    reports = [serialize_scam_report(r) for r in db.query(ScamReport).filter(ScamReport.user_id == user.id).all()]
    goal_rows = db.query(CareerGoal).filter(CareerGoal.user_id == user.id).order_by(CareerGoal.created_at.desc()).all()
    goals = [
        {
            "id": g.id, "title": g.title, "category": g.category,
            "targetValue": g.target_value, "currentValue": g.current_value, "completed": bool(g.completed),
        }
        for g in goal_rows
    ]
    analytics = career_coach_agent.compute_analytics(u_dict, p_dict, jobs, apps, ivs, reports, goals)
    logs = db.query(AgentLog).filter(AgentLog.user_id == user.id).order_by(AgentLog.created_at.desc()).limit(20).all()
    return {
        "analytics": analytics,
        "user": u_dict,
        "profile": p_dict,
        "logs": [
            {"id": l.id, "agentName": l.agent_name, "module": l.module, "action": l.action, "detail": l.detail,
             "createdAt": l.created_at.isoformat() if l.created_at else None}
            for l in logs
        ],
    }


@router.post("/goals")
def create_goal(payload: GoalCreateRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if not payload.title.strip():
        raise HTTPException(status_code=400, detail="Goal title is required.")
    g = CareerGoal(
        id=uid("goal"), user_id=user.id, title=payload.title.strip(),
        category=payload.category or "Growth", target_value=max(1, payload.targetValue),
        current_value=0, completed=False,
    )
    db.add(g)
    db.commit()
    return {"ok": True, "id": g.id}


@router.put("/goals/{goal_id}")
def update_goal(goal_id: str, payload: GoalUpdateRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    g = db.query(CareerGoal).filter(CareerGoal.id == goal_id, CareerGoal.user_id == user.id).first()
    if not g:
        raise HTTPException(status_code=404, detail="Goal not found.")
    if payload.currentValue is not None:
        g.current_value = min(g.target_value, max(0, payload.currentValue))
    g.completed = payload.completed if payload.completed is not None else (g.current_value >= g.target_value)
    db.commit()
    return {"ok": True}


@router.delete("/goals/{goal_id}")
def delete_goal(goal_id: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    g = db.query(CareerGoal).filter(CareerGoal.id == goal_id, CareerGoal.user_id == user.id).first()
    if g:
        db.delete(g)
        db.commit()
    return {"ok": True}


@router.post("/linkedin-analyze")
async def analyze_linkedin_profile(
    targetRole: str = Form(""),
    linkedinUrl: str = Form(""),
    file: Optional[UploadFile] = File(None),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Analyze a LinkedIn profile (URL + optional exported LinkedIn PDF) against a target role."""
    import re

    role = targetRole.strip() or (user.headline or "AI Engineer")
    url = linkedinUrl.strip() or (user.linkedin_url or "")
    pdf_text = ""
    filename = ""
    if file is not None:
        raw = await file.read()
        if raw:
            filename = file.filename or "linkedin.pdf"
            pdf_text = extract_text_from_file(filename, raw).strip()

    stored_summary = serialize_user(user).get("linkedinData", {}).get("importedSummary", "")
    combined = "\n".join([pdf_text, stored_summary, user.headline or "", user.bio or ""]).strip()
    lower = combined.lower()

    role_lower = role.lower()
    if "agent" in role_lower:
        role_kws = ["Python", "Multi-Agent", "LangGraph", "Tool Calling", "RAG", "LLM", "FastAPI", "Docker"]
    elif "gen" in role_lower or "llm" in role_lower:
        role_kws = ["Python", "LLM", "RAG", "LangChain", "Prompt Engineering", "Fine-Tuning", "Vector", "FastAPI"]
    elif "ai" in role_lower or "ml" in role_lower:
        role_kws = ["Python", "PyTorch", "Transformers", "Machine Learning", "LLM", "FastAPI", "Docker", "SQL"]
    elif "full" in role_lower:
        role_kws = ["React", "TypeScript", "Python", "FastAPI", "PostgreSQL", "Docker", "REST", "CI/CD"]
    elif "backend" in role_lower:
        role_kws = ["Python", "FastAPI", "PostgreSQL", "Redis", "Docker", "Kubernetes", "Microservices"]
    elif "frontend" in role_lower:
        role_kws = ["React", "TypeScript", "JavaScript", "Tailwind", "Next.js", "Testing"]
    else:
        role_kws = ["Python", "SQL", "API", "Cloud", "Docker", "Git", "System Design"]

    matched = [k for k in role_kws if k.lower() in lower]
    missing = [k for k in role_kws if k.lower() not in lower]

    has_valid_url = bool(re.search(r"linkedin\.com/in/[^/?#]+", url, flags=re.I))
    has_pdf = len(pdf_text) > 50
    has_role_in_text = role_lower in lower or any(w in lower for w in role_lower.split() if len(w) > 2)
    has_metrics = "%" in combined or any(ch.isdigit() for ch in pdf_text)

    score = 20
    if has_valid_url:
        score += 15
    if has_pdf:
        score += 20
    if has_role_in_text:
        score += 15
    if has_metrics:
        score += 10
    score += round((len(matched) / max(1, len(role_kws))) * 20)
    score = min(100, score)

    sections = [
        {"name": "LinkedIn URL / Handle", "status": "pass" if has_valid_url else "warn", "detail": url if has_valid_url else "Provide a custom linkedin.com/in/handle URL."},
        {"name": "Profile PDF / Content", "status": "pass" if has_pdf else "warn", "detail": f"Parsed {filename} ({len(pdf_text)} chars)" if has_pdf else "Upload your LinkedIn Profile PDF (More → Save to PDF) for deeper analysis."},
        {"name": "Target Role Alignment", "status": "pass" if has_role_in_text else "warn", "detail": f"Aligned with {role}" if has_role_in_text else f"'{role}' keywords not prominent in headline/summary."},
        {"name": "Quantified Impact", "status": "pass" if has_metrics else "warn", "detail": "Metrics detected in profile." if has_metrics else "Add measurable results (%, latency, users, revenue)."},
    ]

    suggestions = []
    if not has_valid_url:
        suggestions.append("Claim a clean custom LinkedIn URL (linkedin.com/in/your-name) and add it to your profile.")
    if not has_role_in_text:
        suggestions.append(f"Update your LinkedIn Headline to feature '{role}' + top 3 core skills (e.g., '{role} | Python · RAG · FastAPI').")
    if missing:
        suggestions.append(f"Add these high-impact {role} keywords to your About, Experience, and Skills sections: {', '.join(missing[:5])}.")
    if not has_metrics:
        suggestions.append("Rewrite Experience/Project bullets with numbers and outcomes (e.g., 'Built RAG pipeline cutting query latency by 40%').")
    if not has_pdf:
        suggestions.append("Export your LinkedIn profile as PDF (Profile → Resources/More → Save to PDF) and upload it here for full-section auditing.")
    if not suggestions:
        suggestions.append(f"Strong LinkedIn alignment for {role}! Keep posting project demos and pinning featured repositories.")

    log_agent_action(db, user.id, "LinkedIn Agent", "M1", "LinkedIn profile analyzed", f"{role} → Score {score}/100.")
    return {
        "score": score,
        "targetRole": role,
        "linkedinUrl": url,
        "filename": filename,
        "sections": sections,
        "matchedKeywords": matched,
        "missingKeywords": missing,
        "suggestions": suggestions,
    }
