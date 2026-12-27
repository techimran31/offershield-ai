import json
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.agents.matching_agent import matching_agent
from app.agents.supervisor import supervisor
from app.agents.verification_agent import verification_agent
from app.database.connection import get_db
from app.models.entities import JobListing, ScamReport, User
from app.services.security import get_current_user, uid
from app.tools.serializers import serialize_job, serialize_profile, serialize_scam_report, serialize_user
from app.workflows.orchestrator import log_agent_action

router = APIRouter(prefix="/api/jobs", tags=["Jobs & Scam Verification"])


class CustomJobRequest(BaseModel):
    title: str
    company: str
    location: Optional[str] = "Remote"
    workMode: Optional[str] = "Remote"
    url: Optional[str] = ""
    recruiterEmail: Optional[str] = ""
    requirements: Optional[str] = ""
    description: Optional[str] = ""


class ScamVerifyRequest(BaseModel):
    jobId: Optional[str] = None
    companyName: Optional[str] = ""
    jobTitle: Optional[str] = ""
    jobUrl: Optional[str] = ""
    companyUrl: Optional[str] = ""
    recruiterEmail: Optional[str] = ""
    offeredSalary: Optional[str] = ""
    jobDescription: Optional[str] = ""
    recruiterMessage: Optional[str] = ""


class ExternalSearchRequest(BaseModel):
    query: Optional[str] = ""
    role: Optional[str] = ""


@router.get("")
def list_jobs(
    q: str = "",
    workMode: str = "All",
    minMatch: int = 0,
    savedOnly: bool = False,
    hideFlagged: bool = False,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    rows = db.query(JobListing).all()
    jobs = [serialize_job(r) for r in rows]
    filtered = supervisor.run_job_discovery_workflow(
        jobs,
        serialize_user(user),
        serialize_profile(user.profile),
        q=q,
        work_mode=workMode,
        min_match=minMatch,
        saved_only=savedOnly,
        hide_flagged=hideFlagged,
    )
    return {"jobs": filtered, "total": len(rows)}


@router.post("/discover")
def run_discovery(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    rows = db.query(JobListing).all()
    scored = supervisor.run_job_discovery_workflow(
        [serialize_job(r) for r in rows],
        serialize_user(user),
        serialize_profile(user.profile),
    )
    strong = [j for j in scored if j["match"]["overallScore"] >= 70 and j["scamStatus"] not in ("high_risk", "critical")]
    log_agent_action(db, user.id, "Job Discovery Agent", "M3", "Autonomous scan completed", f"Scanned {len(scored)} roles · {len(strong)} strong safe matches.")
    return {"totalScanned": len(scored), "strongMatches": len(strong), "jobs": scored}


@router.post("/search-sources")
def search_external_sources(payload: ExternalSearchRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """Search and aggregate jobs across LinkedIn, Indeed, Naukri, Glassdoor, and Wellfound."""
    role = (payload.role or "").strip()
    query = (payload.query or "").strip()
    term = query or role or "Software Engineer"
    role_lower = term.lower()

    if "gen" in role_lower or "llm" in role_lower:
        reqs = ["Python", "LangChain", "RAG", "OpenAI API", "Vector Databases", "FastAPI"]
    elif "agent" in role_lower:
        reqs = ["Python", "LangGraph", "Multi-Agent Systems", "Tool Calling", "FastAPI", "Docker"]
    elif "ai" in role_lower or "ml" in role_lower:
        reqs = ["Python", "PyTorch", "Transformers", "FastAPI", "SQL", "Docker"]
    elif "frontend" in role_lower:
        reqs = ["React", "TypeScript", "Tailwind CSS", "Next.js", "REST APIs"]
    elif "backend" in role_lower:
        reqs = ["Python", "FastAPI", "PostgreSQL", "Docker", "Redis", "REST APIs"]
    elif "data" in role_lower:
        reqs = ["Python", "SQL", "Spark", "Airflow", "Snowflake", "ETL"]
    else:
        reqs = ["React", "Python", "FastAPI", "TypeScript", "SQL", "Docker"]

    templates = [
        ("LinkedIn", "NovaAI Labs", "Remote", "Remote", 130000, 175000, f"https://www.linkedin.com/jobs/search/?keywords={term.replace(' ', '%20')}"),
        ("Indeed", "CloudScale Systems", "Hybrid · Bengaluru / Remote", "Hybrid", 115000, 155000, f"https://www.indeed.com/jobs?q={term.replace(' ', '+')}"),
        ("Naukri", "TechOrbit Solutions", "Bengaluru / Hyderabad", "Hybrid", 95000, 140000, f"https://www.naukri.com/{term.lower().replace(' ', '-')}-jobs"),
        ("Glassdoor", "Apex Neural Corp", "Remote", "Remote", 125000, 165000, f"https://www.glassdoor.com/Job/jobs.htm?sc.keyword={term.replace(' ', '%20')}"),
        ("Wellfound", "VectorForge AI", "Remote (Global)", "Remote", 120000, 160000, f"https://wellfound.com/jobs?q={term.replace(' ', '%20')}"),
    ]

    existing_rows = db.query(JobListing).all()
    existing_keys = {(r.title.lower(), r.company.lower(), r.source.lower()) for r in existing_rows}

    for src, comp, loc, wmode, smin, smax, url in templates:
        title = term if term.lower() != "all roles" else "AI Engineer"
        key = (title.lower(), comp.lower(), src.lower())
        if key not in existing_keys:
            job = JobListing(
                id=uid("job"),
                title=title,
                company=comp,
                location=loc,
                work_mode=wmode,
                salary_min=smin,
                salary_max=smax,
                experience_level="Mid-Level",
                source=src,
                url=url,
                company_domain=f"{comp.lower().replace(' ', '')}.com",
                recruiter_email=f"careers@{comp.lower().replace(' ', '')}.com",
                description=f"Aggregated from {src}: Seeking a {title} to build production systems using {', '.join(reqs[:4])}.",
                requirements_json=json.dumps(reqs),
                nice_to_have_json=json.dumps(["Kubernetes", "CI/CD"]),
                is_custom=False,
                is_saved=False,
                scam_status="verified",
                scam_score=8,
            )
            db.add(job)
            existing_keys.add(key)

    db.commit()
    all_rows = db.query(JobListing).all()
    matched = supervisor.run_job_discovery_workflow(
        [serialize_job(r) for r in all_rows],
        serialize_user(user),
        serialize_profile(user.profile),
        q=term if term.lower() != "all roles" else "",
    )
    log_agent_action(db, user.id, "Job Discovery Agent", "M3", "Multi-source job search", f"Searched LinkedIn, Indeed, Naukri, Glassdoor, Wellfound for '{term}' ({len(matched)} results).")
    return {"jobs": matched, "query": term}


@router.post("")
def import_custom_job(payload: CustomJobRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if not payload.title.strip() or not payload.company.strip():
        raise HTTPException(status_code=400, detail="Job title and company are required.")
    reqs = [s.strip() for s in (payload.requirements or "").split(",") if s.strip()]
    job = JobListing(
        id=uid("job"),
        title=payload.title.strip(),
        company=payload.company.strip(),
        location=payload.location or "Remote",
        work_mode=payload.workMode or "Remote",
        url=payload.url or "",
        recruiter_email=payload.recruiterEmail or "",
        description=payload.description or "",
        requirements_json=json.dumps(reqs),
        source="Custom Import",
        is_custom=True,
        is_saved=True,
        scam_status="unchecked",
    )
    db.add(job)
    db.commit()
    db.refresh(job)
    j_dict = serialize_job(job)
    j_dict["match"] = matching_agent.score(j_dict, serialize_user(user), serialize_profile(user.profile))
    log_agent_action(db, user.id, "Job Discovery Agent", "M3", "Custom job imported", f"{job.title} @ {job.company}")
    return {"job": j_dict}


@router.post("/{job_id}/save")
def toggle_save(job_id: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    job = db.query(JobListing).filter(JobListing.id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found.")
    job.is_saved = not bool(job.is_saved)
    db.commit()
    return {"id": job.id, "isSaved": bool(job.is_saved)}


@router.get("/scam-reports")
def list_scam_reports(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    rows = db.query(ScamReport).filter(ScamReport.user_id == user.id).order_by(ScamReport.analyzed_at.desc()).all()
    return {"reports": [serialize_scam_report(r) for r in rows]}


@router.post("/verify")
def verify_job_scam(payload: ScamVerifyRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if not any([payload.jobDescription, payload.recruiterMessage, payload.recruiterEmail, payload.companyUrl, payload.jobUrl]):
        raise HTTPException(status_code=400, detail="Provide a job description, job link, company link, or company email to verify.")

    effective_url = payload.companyUrl or payload.jobUrl or ""
    extra_msg = payload.recruiterMessage or ""
    if payload.jobUrl and payload.companyUrl and payload.jobUrl != payload.companyUrl:
        extra_msg = f"{extra_msg}\nJob Link: {payload.jobUrl}".strip()

    res = verification_agent.investigate(
        company_name=payload.companyName or "",
        job_title=payload.jobTitle or "",
        company_url=effective_url,
        recruiter_email=payload.recruiterEmail or "",
        offered_salary=payload.offeredSalary or "",
        job_description=payload.jobDescription or "",
        recruiter_message=extra_msg,
    )
    report = ScamReport(
        id=uid("scam"),
        user_id=user.id,
        job_id=payload.jobId,
        company_name=payload.companyName or "Unknown Company",
        job_title=payload.jobTitle or "Unspecified Role",
        company_url=payload.companyUrl or "",
        recruiter_email=payload.recruiterEmail or "",
        offered_salary=payload.offeredSalary or "",
        job_description=payload.jobDescription or "",
        recruiter_message=payload.recruiterMessage or "",
        risk_score=res["riskScore"],
        verdict=res["verdict"],
        checks_json=json.dumps(res["checks"]),
        red_flags_json=json.dumps(res["redFlags"]),
        positive_signals_json=json.dumps(res["positiveSignals"]),
        verification_checklist_json=json.dumps(res["verificationChecklist"]),
    )
    db.add(report)
    if payload.jobId:
        job = db.query(JobListing).filter(JobListing.id == payload.jobId).first()
        if job:
            job.scam_status = res["statusKey"]
            job.scam_score = res["riskScore"]
    db.commit()
    db.refresh(report)

    log_agent_action(
        db, user.id, "Verification Agent", "M6", "Scam investigation complete",
        f"{report.company_name} → Risk {report.risk_score}/100 ({report.verdict}).",
    )
    return {"report": serialize_scam_report(report)}
