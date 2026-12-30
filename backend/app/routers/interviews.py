import json
from datetime import datetime, timezone
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.agents.interview_agent import interview_agent
from app.database.connection import get_db
from app.models.entities import InterviewSession, User
from app.services.security import get_current_user, uid
from app.tools.serializers import serialize_interview, serialize_profile
from app.workflows.orchestrator import log_agent_action

router = APIRouter(prefix="/api/interviews", tags=["Mock Interviews & CRT Exams"])


class StartInterviewRequest(BaseModel):
    track: str = "Technical"
    difficulty: str = "Intermediate"
    jobTitle: Optional[str] = ""
    companyName: Optional[str] = ""
    focusTopic: Optional[str] = ""
    dsaLanguage: Optional[str] = "Python"


class AnswerRequest(BaseModel):
    questionIndex: Optional[int] = None
    answer: str = ""
    code: str = ""


class SubmitCRTRequest(BaseModel):
    answers: dict[str, int] = {}
    codeAnswers: dict[str, str] = {}
    elapsedSeconds: Optional[int] = 0
    warningsCount: Optional[int] = 0
    autoSubmitReason: Optional[str] = ""


class CompleteInterviewRequest(BaseModel):
    questionIndex: Optional[int] = None
    answer: Optional[str] = ""
    code: Optional[str] = ""
    warningsCount: Optional[int] = 0
    autoSubmitReason: Optional[str] = ""


@router.get("")
def list_interviews(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    rows = db.query(InterviewSession).filter(InterviewSession.user_id == user.id).order_by(InterviewSession.started_at.desc()).all()
    return {"interviews": [serialize_interview(r) for r in rows]}


@router.post("/start")
def start_interview(payload: StartInterviewRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    role = (payload.jobTitle or "").strip() or (user.headline or "")
    company = (payload.companyName or "").strip()
    qs = interview_agent.build_questions(
        payload.track,
        payload.difficulty,
        serialize_profile(user.profile),
        job_title=role,
        dsa_language=payload.dsaLanguage or "Python",
        company_name=company,
    )
    is_crt = payload.track.upper() == "CRT"
    role_company = " @ ".join(p for p in [role, company] if p)
    topic = (
        f"CRT Mock Exam{f' — {role_company}' if role_company else ''}"
        if is_crt
        else (f"{role_company} — {payload.track}" if role_company else (payload.focusTopic or f"{payload.track} Mock Interview"))
    )
    session = InterviewSession(
        id=uid("iv"),
        user_id=user.id,
        track="CRT" if is_crt else payload.track,
        difficulty=payload.difficulty,
        focus_topic=topic,
        status="in_progress",
        questions_json=json.dumps(qs),
        current_index=0,
    )
    db.add(session)
    db.commit()
    db.refresh(session)
    log_agent_action(
        db, user.id, "Interview Agent", "M5",
        "CRT mock exam started" if is_crt else "Mock interview started",
        f"{topic} ({payload.difficulty})",
    )
    return {"interview": serialize_interview(session)}


@router.post("/{session_id}/answer")
def submit_answer(session_id: str, payload: AnswerRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    session = db.query(InterviewSession).filter(InterviewSession.id == session_id, InterviewSession.user_id == user.id).first()
    if not session:
        raise HTTPException(status_code=404, detail="Interview session not found.")
    data = serialize_interview(session)
    qs = data["questions"]
    idx = payload.questionIndex if payload.questionIndex is not None else data["currentIndex"]
    if idx < 0 or idx >= len(qs):
        raise HTTPException(status_code=400, detail="Invalid question index.")

    job_title = qs[idx].get("jobTitle") or data.get("focusTopic", "").split(" — ")[0]
    company_name = qs[idx].get("companyName") or ""
    ev = interview_agent.evaluate(data["track"], qs[idx], payload.answer, payload.code, job_title=job_title, company_name=company_name)
    now = datetime.now(timezone.utc)
    qs[idx] = {**qs[idx], "answer": payload.answer, "code": payload.code, "evaluation": ev, "answeredAt": now.isoformat()}

    answered = [q for q in qs if q.get("evaluation")]
    all_done = len(answered) >= len(qs)
    overall = round(sum(q["evaluation"]["score"] for q in answered) / len(answered))
    dims = {
        k: round(sum((q["evaluation"].get("dimensions") or {}).get(k, 0) for q in answered) / len(answered))
        for k in ("clarity", "technicalDepth", "structure", "completeness")
    }

    session.questions_json = json.dumps(qs)
    session.current_index = len(qs) if all_done else min(len(qs) - 1, idx + 1)
    session.status = "completed" if all_done else "in_progress"
    session.overall_score = overall
    session.dimension_scores_json = json.dumps(dims)
    if all_done:
        session.feedback_summary = f"Completed {data['focusTopic'] or data['track']} ({data['difficulty']}) with {overall}/100 average."
        session.completed_at = now
        log_agent_action(db, user.id, "Interview Agent", "M5", "Mock interview completed", f"{data['focusTopic'] or data['track']} → {overall}/100.")

    db.commit()
    db.refresh(session)
    return {"evaluation": ev, "interview": serialize_interview(session)}


@router.post("/{session_id}/submit-crt")
def submit_crt_exam(session_id: str, payload: SubmitCRTRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    session = db.query(InterviewSession).filter(InterviewSession.id == session_id, InterviewSession.user_id == user.id).first()
    if not session:
        raise HTTPException(status_code=404, detail="CRT exam session not found.")
    data = serialize_interview(session)
    qs = data["questions"]
    graded = interview_agent.evaluate_crt_exam(qs, payload.answers, payload.codeAnswers)
    now = datetime.now(timezone.utc)

    # Save selected answers and program code back into questions for full review history
    result_by_id = {r["id"]: r for r in graded["results"]}
    updated_qs = []
    for q in qs:
        res_item = result_by_id.get(q["id"], {})
        updated_qs.append({
            **q,
            "selectedIndex": res_item.get("selectedIndex"),
            "submittedCode": res_item.get("submittedCode"),
            "earnedMarks": res_item.get("earnedMarks", 0),
            "isCorrect": res_item.get("isCorrect", False),
        })

    session.questions_json = json.dumps(updated_qs)
    session.current_index = len(qs)
    session.status = "completed"
    session.overall_score = graded["score"]
    session.dimension_scores_json = json.dumps(graded["sectionScores"])
    reason_note = f" [{payload.autoSubmitReason}]" if payload.autoSubmitReason else ""
    warn_note = f" (Warnings: {payload.warningsCount}/3)" if payload.warningsCount else ""
    session.feedback_summary = f"{graded['summary']}{warn_note}{reason_note}"
    session.completed_at = now
    db.commit()
    db.refresh(session)

    log_agent_action(
        db, user.id, "Interview Agent", "M5", "CRT mock exam graded",
        f"{graded['earnedMarks']}/{graded['totalMarks']} marks ({graded['score']}%) in {payload.elapsedSeconds or 0}s{warn_note}{reason_note}.",
    )
    return {"result": graded, "interview": serialize_interview(session)}


@router.post("/{session_id}/complete")
def complete_interview(session_id: str, payload: CompleteInterviewRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    session = db.query(InterviewSession).filter(InterviewSession.id == session_id, InterviewSession.user_id == user.id).first()
    if not session:
        raise HTTPException(status_code=404, detail="Interview session not found.")
    data = serialize_interview(session)
    qs = data["questions"]
    now = datetime.now(timezone.utc)

    idx = payload.questionIndex if payload.questionIndex is not None else data["currentIndex"]
    if 0 <= idx < len(qs) and not qs[idx].get("evaluation") and ((payload.answer or "").strip() or (payload.code or "").strip()):
        job_title = qs[idx].get("jobTitle") or data.get("focusTopic", "").split(" — ")[0]
        ev = interview_agent.evaluate(data["track"], qs[idx], payload.answer or "", payload.code or "", job_title=job_title)
        qs[idx] = {**qs[idx], "answer": payload.answer or "", "code": payload.code or "", "evaluation": ev, "answeredAt": now.isoformat()}

    answered = [q for q in qs if q.get("evaluation")]
    overall = round(sum(q["evaluation"]["score"] for q in answered) / len(answered)) if answered else 0
    dims = (
        {
            k: round(sum((q["evaluation"].get("dimensions") or {}).get(k, 0) for q in answered) / len(answered))
            for k in ("clarity", "technicalDepth", "structure", "completeness")
        }
        if answered
        else {"clarity": 0, "technicalDepth": 0, "structure": 0, "completeness": 0}
    )

    reason_note = f" [{payload.autoSubmitReason}]" if payload.autoSubmitReason else ""
    warn_note = f" (Warnings: {payload.warningsCount}/3)" if payload.warningsCount else ""
    session.questions_json = json.dumps(qs)
    session.current_index = len(qs)
    session.status = "completed"
    session.overall_score = overall
    session.dimension_scores_json = json.dumps(dims)
    session.feedback_summary = f"Completed {data['focusTopic'] or data['track']} ({data['difficulty']}) with {overall}/100 average.{warn_note}{reason_note}"
    session.completed_at = now
    db.commit()
    db.refresh(session)

    log_agent_action(
        db, user.id, "Interview Agent", "M5", "Mock interview completed",
        f"{data['focusTopic'] or data['track']} → {overall}/100{warn_note}{reason_note}.",
    )
    return {"interview": serialize_interview(session)}
