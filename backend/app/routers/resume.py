import json
from datetime import datetime, timezone
from pathlib import Path
from typing import Optional

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from fastapi.responses import Response
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.agents.resume_agent import resume_agent
from app.database.connection import get_db
from app.models.entities import CandidateProfile, User
from app.services.security import get_current_user
from app.tools.document_tools import (
    extract_text_from_file,
    generate_resume_docx,
    generate_resume_jpg,
    generate_resume_pdf,
)
from app.tools.serializers import serialize_profile, serialize_user
from app.workflows.orchestrator import log_agent_action, sync_profile_analysis

router = APIRouter(prefix="/api/resume", tags=["Resume & Intelligence"])
UPLOADS_DIR = Path(__file__).resolve().parent.parent.parent / "uploads"
UPLOADS_DIR.mkdir(parents=True, exist_ok=True)


class ResumeTextRequest(BaseModel):
    resumeText: str
    filename: Optional[str] = "Pasted_Resume.txt"


class ManualSkillRequest(BaseModel):
    name: str
    category: str = "Skills"
    proficiency: str = "Intermediate"


class LearnedSkillRequest(BaseModel):
    skill: str
    learned: bool = True


class ResumeBuilderATSRequest(BaseModel):
    targetRole: str = ""
    fullName: str = ""
    education: str = ""
    skills: str = ""
    projects: str = ""
    certifications: str = ""
    experience: str = ""
    achievements: str = ""


class ResumeDownloadRequest(ResumeBuilderATSRequest):
    email: str = ""
    phone: str = ""
    location: str = ""
    templateFormat: str = "classic"
    fileFormat: str = "pdf"


@router.get("")
def get_resume_intelligence(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    p = serialize_profile(user.profile) if user.profile else sync_profile_analysis(db, user)
    return {"user": serialize_user(user), "profile": p}


@router.post("/upload")
async def upload_resume(file: UploadFile = File(...), user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    raw = await file.read()
    if not raw:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")
    safe_name = Path(file.filename or "resume.txt").name
    save_path = UPLOADS_DIR / f"{user.id}_{safe_name}"
    save_path.write_bytes(raw)

    text = extract_text_from_file(safe_name, raw).strip()
    if len(text) < 20:
        raise HTTPException(status_code=400, detail="Could not extract enough text from this file. Try PDF, DOCX, TXT, or paste text directly.")

    user.resume_filename = safe_name
    user.resume_text = text
    user.resume_uploaded_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(user)

    p = sync_profile_analysis(db, user)
    log_agent_action(db, user.id, "Resume Agent", "M2", "Resume uploaded & parsed", f"{safe_name} → ATS {p['atsScore']}/100 ({len(p['skills'])} skills).")
    return {"user": serialize_user(user), "profile": p}


@router.post("/text")
def save_resume_text(payload: ResumeTextRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if len(payload.resumeText.strip()) < 20:
        raise HTTPException(status_code=400, detail="Please enter at least 20 characters of resume text.")
    user.resume_filename = payload.filename or user.resume_filename or "Pasted_Resume.txt"
    user.resume_text = payload.resumeText.strip()
    user.resume_uploaded_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(user)

    p = sync_profile_analysis(db, user)
    log_agent_action(db, user.id, "Resume Agent", "M2", "Resume text analyzed", f"ATS {p['atsScore']}/100 · {len(p['skills'])} skills.")
    return {"user": serialize_user(user), "profile": p}


@router.post("/analyze")
def reanalyze(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    p = sync_profile_analysis(db, user)
    log_agent_action(db, user.id, "Resume Agent", "M2", "Intelligence re-analyzed", f"ATS {p['atsScore']}/100 · {len(p['missingSkills'])} gaps.")
    return {"profile": p}


@router.post("/skills")
def add_skill(payload: ManualSkillRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    clean = payload.name.strip()
    if not clean:
        raise HTTPException(status_code=400, detail="Skill name is required.")
    prof = db.query(CandidateProfile).filter(CandidateProfile.user_id == user.id).first()
    p_dict = serialize_profile(prof)
    skills = list(p_dict.get("skills", []))
    if any(s["name"].lower() == clean.lower() for s in skills):
        raise HTTPException(status_code=409, detail=f"{clean} is already in your skill matrix.")
    skills.append({"name": clean, "category": payload.category, "proficiency": payload.proficiency, "mentions": 1, "sources": ["Manual"]})
    _, missing = resume_agent.compute_missing_skills(skills, serialize_user(user)["preferences"], user.headline, p_dict.get("learnedSkills", []))
    prof.skills_json = json.dumps(skills)
    prof.missing_skills_json = json.dumps(missing)
    db.commit()
    return {"profile": serialize_profile(prof)}


@router.post("/skill-learned")
def toggle_skill_learned(payload: LearnedSkillRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    prof = db.query(CandidateProfile).filter(CandidateProfile.user_id == user.id).first()
    learned = list(serialize_profile(prof).get("learnedSkills", []))
    if payload.learned and not any(s.lower() == payload.skill.lower() for s in learned):
        learned.append(payload.skill)
    elif not payload.learned:
        learned = [s for s in learned if s.lower() != payload.skill.lower()]
    p = sync_profile_analysis(db, user, learned)
    log_agent_action(db, user.id, "Career Coach Agent", "M7", "Skill gap closed" if payload.learned else "Skill reopened", payload.skill)
    return {"profile": p}


ROLE_KEYWORDS = {
    "ai engineer": ["Python", "PyTorch", "Transformers", "LLM", "RAG", "FastAPI", "Docker", "Vector Database", "Evaluation"],
    "gen ai engineer": ["Python", "LLM", "RAG", "LangChain", "Prompt Engineering", "OpenAI", "Fine-Tuning", "Vector Database", "FastAPI"],
    "agentic ai engineer": ["Python", "Multi-Agent", "LangGraph", "Tool Calling", "RAG", "Orchestration", "Memory", "FastAPI", "Docker"],
    "full-stack engineer": ["React", "TypeScript", "Node.js", "Python", "FastAPI", "PostgreSQL", "REST API", "Docker", "Tailwind"],
    "backend engineer": ["Python", "FastAPI", "PostgreSQL", "Redis", "Docker", "Kubernetes", "REST API", "CI/CD", "Microservices"],
    "frontend engineer": ["React", "TypeScript", "JavaScript", "Tailwind", "Next.js", "HTML", "CSS", "Testing", "Accessibility"],
    "data engineer": ["Python", "SQL", "Spark", "Airflow", "ETL", "Snowflake", "Data Modeling", "Kafka", "Docker"],
}


def _get_expected_keywords(role_key: str) -> list[str]:
    """Return expected ATS keywords for the given lowercased target role."""
    for k, v in ROLE_KEYWORDS.items():
        if k in role_key or role_key in k:
            return v
    return ["Python", "SQL", "Git", "API", "Docker", "Cloud", "Testing", "System Design"]


@router.post("/ats-check")
def check_resume_builder_ats(payload: ResumeBuilderATSRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """Evaluate Resume Builder fields for ATS compatibility and return targeted update suggestions."""
    combined = "\n".join(
        [
            payload.fullName,
            payload.targetRole,
            payload.education,
            payload.skills,
            payload.projects,
            payload.certifications,
            payload.experience,
            payload.achievements,
        ]
    ).strip()

    expected_kws = _get_expected_keywords(payload.targetRole.strip().lower())

    lower_text = combined.lower()
    matched = [kw for kw in expected_kws if kw.lower() in lower_text]
    missing = [kw for kw in expected_kws if kw.lower() not in lower_text]

    score = 20
    if payload.fullName.strip():
        score += 8
    if payload.targetRole.strip():
        score += 8
    if len(payload.education.strip()) >= 10:
        score += 10
    if len(payload.skills.strip()) >= 10:
        score += 14
    if len(payload.projects.strip()) >= 25:
        score += 14
    if len(payload.certifications.strip()) >= 5:
        score += 6
    if payload.experience.strip() and payload.experience.strip().upper() != "NA":
        score += 6
    if payload.achievements.strip() and payload.achievements.strip().upper() != "NA":
        score += 4

    kw_ratio = len(matched) / max(1, len(expected_kws))
    score += round(kw_ratio * 10)
    ats_score = min(100, score)

    suggestions = []
    if not payload.targetRole.strip():
        suggestions.append("Add a clear Target Role headline so ATS parsers match you to the right job family.")
    if len(payload.skills.strip()) < 15:
        suggestions.append("Expand your Skills section with specific languages, frameworks, and tools.")
    if len(payload.projects.strip()) < 40:
        suggestions.append("Add 2-3 detailed Projects describing your architecture, tech stack, and measurable results.")
    if "%" not in combined and not any(ch.isdigit() for ch in payload.projects + payload.experience + payload.achievements):
        suggestions.append("Include quantified impact metrics (e.g., 'reduced latency by 35%', '98% accuracy', '10k+ users').")
    if missing:
        suggestions.append(f"Add missing {payload.targetRole or 'role'} keywords where applicable: {', '.join(missing[:5])}.")
    if not payload.certifications.strip():
        suggestions.append("List relevant certifications or coursework to strengthen recruiter credibility.")
    if not suggestions:
        suggestions.append("Your resume covers all core sections and target-role keywords. Tailor project bullets to each job description.")

    log_agent_action(db, user.id, "Resume Agent", "M2", "Resume Builder ATS check", f"{payload.targetRole or 'General'} → ATS {ats_score}/100.")
    return {
        "atsScore": ats_score,
        "matchedKeywords": matched,
        "missingKeywords": missing,
        "suggestions": suggestions,
    }


@router.post("/ats-check-upload")
async def check_uploaded_resume_ats(
    file: UploadFile = File(...),
    targetRole: str = Form(""),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Extract text from an uploaded resume file and evaluate its ATS score and keyword match."""
    raw = await file.read()
    if not raw:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")
    safe_name = Path(file.filename or "resume.txt").name
    text = extract_text_from_file(safe_name, raw).strip()
    if len(text) < 20:
        raise HTTPException(status_code=400, detail="Could not extract enough text from this file. Try PDF, DOCX, TXT, or MD.")

    expected_kws = _get_expected_keywords(targetRole.strip().lower())
    lower_text = text.lower()
    matched = [kw for kw in expected_kws if kw.lower() in lower_text]
    missing = [kw for kw in expected_kws if kw.lower() not in lower_text]

    score = 20
    if len(text) >= 150:
        score += 12
    if len(text) >= 400:
        score += 10
    if any(sec in lower_text for sec in ("skill", "technolog", "stack")):
        score += 12
    if any(sec in lower_text for sec in ("project", "experience", "work history", "employment")):
        score += 14
    if any(sec in lower_text for sec in ("education", "b.tech", "b.s", "bachelor", "master", "university", "college")):
        score += 10
    if any(sec in lower_text for sec in ("certif", "award", "achievement")):
        score += 6
    if "%" in text or any(ch.isdigit() for ch in text):
        score += 6

    kw_ratio = len(matched) / max(1, len(expected_kws))
    score += round(kw_ratio * 10)
    ats_score = min(100, score)

    suggestions = []
    if not targetRole.strip():
        suggestions.append("Specify a Target Role so ATS keyword matching is tailored to your desired position.")
    if not any(sec in lower_text for sec in ("skill", "technolog", "stack")):
        suggestions.append("Add a dedicated Skills section with relevant languages, frameworks, and tools.")
    if not any(sec in lower_text for sec in ("project", "experience")):
        suggestions.append("Include a Projects or Experience section detailing architecture, stack, and outcomes.")
    if "%" not in text and not any(ch.isdigit() for ch in text):
        suggestions.append("Include quantified impact metrics (e.g., 'reduced latency by 35%', '98% accuracy', '10k+ users').")
    if missing:
        suggestions.append(f"Add missing {targetRole or 'role'} keywords where applicable: {', '.join(missing[:5])}.")
    if not any(sec in lower_text for sec in ("certif", "award", "achievement")):
        suggestions.append("List relevant certifications or achievements to strengthen recruiter credibility.")
    if not suggestions:
        suggestions.append("Your uploaded resume covers all core sections and target-role keywords. Tailor project bullets to each job description.")

    log_agent_action(db, user.id, "Resume Agent", "M2", "Uploaded Resume ATS check", f"{safe_name} ({targetRole or 'General'}) → ATS {ats_score}/100.")
    return {
        "filename": safe_name,
        "atsScore": ats_score,
        "matchedKeywords": matched,
        "missingKeywords": missing,
        "suggestions": suggestions,
    }


@router.post("/download")
def download_formatted_resume(payload: ResumeDownloadRequest, user: User = Depends(get_current_user)):
    """Generate and return the resume in the requested template and file format (docx, pdf, jpg)."""
    fmt = (payload.fileFormat or "pdf").lower().strip()
    tmpl = (payload.templateFormat or "classic").lower().strip()
    data = {
        "fullName": payload.fullName or user.full_name or "Candidate",
        "targetRole": payload.targetRole,
        "email": payload.email or user.email or "",
        "phone": payload.phone or user.phone or "",
        "location": payload.location or user.location or "",
        "education": payload.education,
        "skills": payload.skills,
        "projects": payload.projects,
        "certifications": payload.certifications,
        "experience": payload.experience,
        "achievements": payload.achievements,
    }
    safe_base = "_".join((data["fullName"] or "Resume").split()) or "Resume"

    if fmt in ("word", "docx"):
        content = generate_resume_docx(data, tmpl)
        media_type = "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        ext = "docx"
    elif fmt == "pdf":
        content = generate_resume_pdf(data, tmpl)
        media_type = "application/pdf"
        ext = "pdf"
    elif fmt in ("jpg", "jpeg"):
        content = generate_resume_jpg(data, tmpl)
        media_type = "image/jpeg"
        ext = "jpg"
    else:
        raise HTTPException(status_code=400, detail="Unsupported format. Choose docx, pdf, or jpg.")

    return Response(
        content=content,
        media_type=media_type,
        headers={"Content-Disposition": f'attachment; filename="{safe_base}_Resume.{ext}"'},
    )
