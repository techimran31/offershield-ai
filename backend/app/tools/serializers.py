import json
from typing import Any


def safe_json(val: Any, fallback: Any) -> Any:
    if not val:
        return fallback
    if isinstance(val, (dict, list)):
        return val
    try:
        return json.loads(val)
    except Exception:
        return fallback


def serialize_user(u) -> dict:
    return {
        "id": u.id,
        "fullName": u.full_name,
        "email": u.email,
        "phone": u.phone or "",
        "location": u.location or "",
        "headline": u.headline or "",
        "bio": u.bio or "",
        "avatarInitials": u.avatar_initials or "OS",
        "linkedinUrl": u.linkedin_url or "",
        "linkedinConnected": bool(u.linkedin_connected),
        "linkedinData": safe_json(u.linkedin_data_json, {}),
        "githubUsername": u.github_username or "",
        "githubConnected": bool(u.github_connected),
        "githubData": safe_json(u.github_data_json, {}),
        "portfolioUrl": getattr(u, "portfolio_url", "") or "",
        "resumeFilename": u.resume_filename or "",
        "resumeText": u.resume_text or "",
        "resumeUploadedAt": u.resume_uploaded_at.isoformat() if u.resume_uploaded_at else None,
        "preferences": safe_json(
            u.preferences_json,
            {"targetRoles": ["Full-Stack Engineer"], "workModes": ["Remote", "Hybrid"], "salaryMin": 100000, "experienceLevel": "Mid-Level", "workAuthorization": "Authorized"},
        ),
        "createdAt": u.created_at.isoformat() if u.created_at else None,
    }


def serialize_profile(p) -> dict:
    if not p:
        return {
            "skills": [], "education": [], "experience": [], "projects": [], "certifications": [],
            "missingSkills": [], "learnedSkills": [], "recommendations": [], "atsScore": 0, "summary": "", "analyzedAt": None,
        }
    return {
        "userId": p.user_id,
        "skills": safe_json(p.skills_json, []),
        "education": safe_json(p.education_json, []),
        "experience": safe_json(p.experience_json, []),
        "projects": safe_json(p.projects_json, []),
        "certifications": safe_json(p.certifications_json, []),
        "missingSkills": safe_json(p.missing_skills_json, []),
        "learnedSkills": safe_json(p.learned_skills_json, []),
        "recommendations": safe_json(p.recommendations_json, []),
        "atsScore": int(p.ats_score or 0),
        "summary": p.summary or "",
        "analyzedAt": p.analyzed_at.isoformat() if p.analyzed_at else None,
    }


def serialize_job(j) -> dict:
    return {
        "id": j.id,
        "title": j.title,
        "company": j.company,
        "location": j.location or "Remote",
        "workMode": j.work_mode or "Remote",
        "salaryMin": int(j.salary_min or 0),
        "salaryMax": int(j.salary_max or 0),
        "experienceLevel": j.experience_level or "Mid-Level",
        "source": j.source or "Direct",
        "url": j.url or "",
        "companyDomain": j.company_domain or "",
        "recruiterEmail": j.recruiter_email or "",
        "description": j.description or "",
        "requirements": safe_json(j.requirements_json, []),
        "niceToHave": safe_json(j.nice_to_have_json, []),
        "isCustom": bool(j.is_custom),
        "isSaved": bool(j.is_saved),
        "scamStatus": j.scam_status or "unchecked",
        "scamScore": j.scam_score,
        "postedAt": j.posted_at.isoformat() if j.posted_at else None,
    }


def serialize_application(a, job_obj=None) -> dict:
    return {
        "id": a.id,
        "jobId": a.job_id,
        "status": a.status,
        "matchScore": int(a.match_score or 0),
        "tailoredResumeMd": a.tailored_resume_md or "",
        "coverLetterText": a.cover_letter_text or "",
        "qaResponses": safe_json(a.qa_responses_json, []),
        "atsCoverage": safe_json(a.ats_coverage_json, {}),
        "userApproved": bool(a.user_approved),
        "approvedAt": a.approved_at.isoformat() if a.approved_at else None,
        "submittedAt": a.submitted_at.isoformat() if a.submitted_at else None,
        "notes": a.notes or "",
        "followUpDate": a.follow_up_date or "",
        "updatedAt": a.updated_at.isoformat() if a.updated_at else None,
        "job": serialize_job(job_obj) if job_obj else None,
    }


def serialize_interview(iv) -> dict:
    return {
        "id": iv.id,
        "track": iv.track,
        "difficulty": iv.difficulty,
        "focusTopic": iv.focus_topic or "",
        "status": iv.status,
        "questions": safe_json(iv.questions_json, []),
        "currentIndex": int(iv.current_index or 0),
        "overallScore": iv.overall_score,
        "dimensionScores": safe_json(iv.dimension_scores_json, {}),
        "feedbackSummary": iv.feedback_summary or "",
        "startedAt": iv.started_at.isoformat() if iv.started_at else None,
        "completedAt": iv.completed_at.isoformat() if iv.completed_at else None,
    }


def serialize_scam_report(r) -> dict:
    return {
        "id": r.id,
        "jobId": r.job_id,
        "companyName": r.company_name,
        "jobTitle": r.job_title,
        "companyUrl": r.company_url,
        "recruiterEmail": r.recruiter_email,
        "offeredSalary": r.offered_salary,
        "jobDescription": r.job_description,
        "recruiterMessage": r.recruiter_message,
        "riskScore": int(r.risk_score or 0),
        "verdict": r.verdict,
        "checks": safe_json(r.checks_json, []),
        "redFlags": safe_json(r.red_flags_json, []),
        "positiveSignals": safe_json(r.positive_signals_json, []),
        "verificationChecklist": safe_json(r.verification_checklist_json, []),
        "analyzedAt": r.analyzed_at.isoformat() if r.analyzed_at else None,
    }
