import json
from datetime import datetime, timedelta, timezone
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.agents.supervisor import supervisor
from app.database.connection import get_db
from app.models.entities import Application, JobListing, User
from app.services.security import get_current_user, uid
from app.tools.serializers import serialize_application, serialize_job, serialize_profile, serialize_user
from app.workflows.orchestrator import log_agent_action

router = APIRouter(prefix="/api/applications", tags=["Applications"])


class PrepareRequest(BaseModel):
    jobId: str
    tone: Optional[str] = "Confident"


class UpdateApplicationRequest(BaseModel):
    tailoredResumeMd: Optional[str] = None
    coverLetterText: Optional[str] = None
    qaResponses: Optional[list] = None
    status: Optional[str] = None
    notes: Optional[str] = None
    followUpDate: Optional[str] = None


class ApproveRequest(BaseModel):
    notes: Optional[str] = ""


@router.get("")
def list_applications(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    rows = db.query(Application).filter(Application.user_id == user.id).order_by(Application.updated_at.desc()).all()
    jobs_map = {j.id: j for j in db.query(JobListing).all()}
    return {"applications": [serialize_application(a, jobs_map.get(a.job_id)) for a in rows]}


@router.post("/prepare")
def prepare_application(payload: PrepareRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    job = db.query(JobListing).filter(JobListing.id == payload.jobId).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job listing not found.")

    workflow = supervisor.run_safe_application_workflow(
        serialize_user(user),
        serialize_profile(user.profile),
        serialize_job(job),
        payload.tone or "Confident",
    )
    pkg = workflow["package"]
    now = datetime.now(timezone.utc)

    existing = db.query(Application).filter(Application.user_id == user.id, Application.job_id == job.id).first()
    if existing:
        existing.match_score = pkg["matchScore"]
        existing.tailored_resume_md = pkg["tailoredResumeMd"]
        existing.cover_letter_text = pkg["coverLetterText"]
        existing.qa_responses_json = json.dumps(pkg["qaResponses"])
        existing.ats_coverage_json = json.dumps(pkg["atsCoverage"])
        existing.updated_at = now
        app_obj = existing
    else:
        app_obj = Application(
            id=uid("app"),
            user_id=user.id,
            job_id=job.id,
            status="drafted",
            match_score=pkg["matchScore"],
            tailored_resume_md=pkg["tailoredResumeMd"],
            cover_letter_text=pkg["coverLetterText"],
            qa_responses_json=json.dumps(pkg["qaResponses"]),
            ats_coverage_json=json.dumps(pkg["atsCoverage"]),
            user_approved=False,
            follow_up_date=(now + timedelta(days=7)).strftime("%Y-%m-%d"),
            created_at=now,
            updated_at=now,
        )
        db.add(app_obj)
    db.commit()
    db.refresh(app_obj)
    log_agent_action(db, user.id, "Application Agent", "M4", "Application package prepared", f"{job.title} @ {job.company} ({pkg['atsCoverage']['coveragePercent']}% keyword match).")
    return {"application": serialize_application(app_obj, job), "verification": workflow["verification"]}


@router.put("/{app_id}")
def update_application(app_id: str, payload: UpdateApplicationRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    app_obj = db.query(Application).filter(Application.id == app_id, Application.user_id == user.id).first()
    if not app_obj:
        raise HTTPException(status_code=404, detail="Application not found.")
    if payload.tailoredResumeMd is not None:
        app_obj.tailored_resume_md = payload.tailoredResumeMd
    if payload.coverLetterText is not None:
        app_obj.cover_letter_text = payload.coverLetterText
    if payload.qaResponses is not None:
        app_obj.qa_responses_json = json.dumps(payload.qaResponses)
    if payload.status is not None:
        app_obj.status = payload.status
    if payload.notes is not None:
        app_obj.notes = payload.notes
    if payload.followUpDate is not None:
        app_obj.follow_up_date = payload.followUpDate
    app_obj.updated_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(app_obj)
    job = db.query(JobListing).filter(JobListing.id == app_obj.job_id).first()
    return {"application": serialize_application(app_obj, job)}


@router.post("/{app_id}/approve")
def approve_application(app_id: str, payload: ApproveRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    app_obj = db.query(Application).filter(Application.id == app_id, Application.user_id == user.id).first()
    if not app_obj:
        raise HTTPException(status_code=404, detail="Application not found.")
    now = datetime.now(timezone.utc)
    app_obj.user_approved = True
    app_obj.approved_at = now
    app_obj.submitted_at = now
    app_obj.status = "submitted"
    if payload.notes:
        app_obj.notes = payload.notes
    app_obj.updated_at = now
    db.commit()
    db.refresh(app_obj)
    job = db.query(JobListing).filter(JobListing.id == app_obj.job_id).first()
    log_agent_action(db, user.id, "Application Agent", "M4", "Application approved & submitted", f"{job.title if job else ''} @ {job.company if job else ''}")
    return {"application": serialize_application(app_obj, job)}


@router.delete("/{app_id}")
def delete_application(app_id: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    app_obj = db.query(Application).filter(Application.id == app_id, Application.user_id == user.id).first()
    if app_obj:
        db.delete(app_obj)
        db.commit()
    return {"ok": True}
