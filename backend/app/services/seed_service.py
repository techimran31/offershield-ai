import json
from datetime import datetime, timedelta, timezone

from sqlalchemy.orm import Session

from app.agents.job_discovery_agent import CATALOG_JOBS
from app.agents.verification_agent import verification_agent
from app.models.entities import (
    Application,
    CareerGoal,
    InterviewSession,
    JobListing,
    ScamReport,
    User,
)
from app.services.security import hash_password, uid
from app.workflows.orchestrator import log_agent_action, sync_profile_analysis

DEMO_RESUME = """Alex Mercer
Full-Stack & AI Engineer | San Francisco, CA | Open to Remote
alex@offershield.ai | +1 (415) 555-0194 | linkedin.com/in/alex-mercer-dev | github.com/alexmercer

SUMMARY
Full-Stack & AI Engineer with 4+ years building resilient TypeScript, React, Python, FastAPI, and LLM-powered products serving 120k+ active users.

EXPERIENCE
Senior Software Engineer | Northstar Cloud | Jan 2024 - Present
- Architected multi-tenant analytics platform using TypeScript, React, Node.js, and PostgreSQL serving 120,000+ monthly users with 99.95% uptime.
- Reduced p95 API latency by 48% through SQL Optimization and Redis caching.
- Led internal RAG documentation assistant using Python, FastAPI, OpenAI API, and pgvector, cutting support tickets by 31%.

Software Engineer | Pulse Labs | Jun 2021 - Dec 2023
- Built real-time collaborative features using React, Next.js, Tailwind CSS, and WebSockets.
- Deployed REST API microservices in Node.js and Docker on AWS ECS.
- Raised automated test coverage from 42% to 84% with Jest and Playwright.

PROJECTS
OfferShield AI Copilot | Python, FastAPI, React, LangGraph, LLM
- Multi-agent career intelligence and job scam verification platform orchestrated by 11 specialized agents.

StreamWatch Telemetry | Python, FastAPI, PostgreSQL, Docker, Prometheus
- Telemetry ingestion pipeline handling 12,000 events/sec with real-time anomaly alerts.

EDUCATION
B.S. in Computer Science | University of California, Davis | 2017 - 2021 | GPA: 3.82/4.0

CERTIFICATIONS
AWS Certified Developer - Associate | Amazon Web Services | 2024
DeepLearning.AI Generative AI with LLMs | Coursera | 2024

SKILLS
TypeScript, JavaScript, Python, SQL, React, Next.js, Node.js, FastAPI, Tailwind CSS, PostgreSQL, Redis, Docker, AWS, CI/CD, GitHub Actions, Git, REST API, RAG, LLM, LangGraph, OpenAI API, Jest, Playwright, System Design"""


def seed_initial_data(db: Session) -> None:
    now = datetime.now(timezone.utc)

    # Seed jobs once
    if db.query(JobListing).count() == 0:
        for j in CATALOG_JOBS:
            db.add(
                JobListing(
                    id=j["id"], title=j["title"], company=j["company"], location=j["location"],
                    work_mode=j["work_mode"], salary_min=j["salary_min"], salary_max=j["salary_max"],
                    experience_level=j["experience_level"], source=j["source"], url=j["url"],
                    company_domain=j["company_domain"], recruiter_email=j["recruiter_email"],
                    description=j["description"], requirements_json=json.dumps(j["requirements"]),
                    nice_to_have_json=json.dumps(j["nice_to_have"]), is_custom=False,
                    is_saved=j["id"] in ("job_anthropic_ai", "job_vercel_dx", "job_stripe_fs"),
                    scam_status="unchecked", posted_at=now - timedelta(days=j.get("days_ago", 1)),
                )
            )
        db.commit()

    # Seed demo candidate (alex@offershield.ai / demo1234) once
    if db.query(User).filter(User.email == "alex@offershield.ai").first():
        return

    user = User(
        id="user_demo_alex",
        full_name="Alex Mercer",
        email="alex@offershield.ai",
        password_hash=hash_password("demo1234"),
        phone="+1 (415) 555-0194",
        location="San Francisco, CA",
        headline="Full-Stack & AI Engineer",
        bio="Building secure, high-craft TypeScript, React, FastAPI, and multi-agent AI platforms.",
        avatar_initials="AM",
        linkedin_url="https://www.linkedin.com/in/alex-mercer-dev",
        linkedin_connected=True,
        linkedin_data_json=json.dumps({"source": "url_linked", "handle": "alex-mercer-dev", "url": "https://www.linkedin.com/in/alex-mercer-dev"}),
        github_username="alexmercer",
        github_connected=True,
        github_data_json=json.dumps({
            "source": "seed_preview", "username": "alexmercer", "publicRepos": 18, "totalStars": 389,
            "languages": [{"name": "TypeScript", "repos": 9}, {"name": "Python", "repos": 6}],
            "topRepos": [
                {"name": "offershield-copilot", "description": "Multi-agent job security & career platform.", "language": "Python", "stars": 214, "url": "https://github.com/alexmercer/offershield-copilot", "topics": ["fastapi", "react", "langgraph"]},
                {"name": "streamwatch-telemetry", "description": "High-throughput telemetry pipeline.", "language": "Python", "stars": 112, "url": "https://github.com/alexmercer/streamwatch-telemetry", "topics": ["fastapi", "docker", "prometheus"]},
            ],
        }),
        resume_filename="Alex_Mercer_Resume_2026.txt",
        resume_text=DEMO_RESUME,
        resume_uploaded_at=now,
        preferences_json=json.dumps({
            "targetRoles": ["Full-Stack Engineer", "AI Engineer", "Product Engineer"],
            "workModes": ["Remote", "Hybrid"], "salaryMin": 135000, "experienceLevel": "Mid-Level",
            "workAuthorization": "US Authorized",
        }),
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    sync_profile_analysis(db, user, [])

    # Seed 2 scam investigations
    for rep_id, jid in [("scam_seed_1", "job_scam_apex"), ("scam_seed_2", "job_anthropic_ai")]:
        job = db.query(JobListing).filter(JobListing.id == jid).first()
        if not job:
            continue
        res = verification_agent.investigate(
            company_name=job.company, job_title=job.title, company_url=job.url,
            recruiter_email=job.recruiter_email, job_description=job.description,
            offered_salary=f"${job.salary_min:,} - ${job.salary_max:,}",
        )
        db.add(ScamReport(
            id=rep_id, user_id=user.id, job_id=jid, company_name=job.company, job_title=job.title,
            company_url=job.url, recruiter_email=job.recruiter_email, job_description=job.description,
            offered_salary=f"${job.salary_min:,} - ${job.salary_max:,}", risk_score=res["riskScore"],
            verdict=res["verdict"], checks_json=json.dumps(res["checks"]), red_flags_json=json.dumps(res["redFlags"]),
            positive_signals_json=json.dumps(res["positiveSignals"]),
            verification_checklist_json=json.dumps(res["verificationChecklist"]),
        ))
        job.scam_status = res["statusKey"]
        job.scam_score = res["riskScore"]

    # Seed 3 applications
    for aid, jid, st, sc, app_flag, days, note in [
        ("app_seed_1", "job_anthropic_ai", "interview", 92, True, 7, "Technical screen passed! System design panel next."),
        ("app_seed_2", "job_vercel_dx", "submitted", 89, True, 3, "Tailored package approved & submitted."),
        ("app_seed_3", "job_stripe_fs", "drafted", 85, False, 1, "Ready for human review & approval."),
    ]:
        ts = now - timedelta(days=days)
        db.add(Application(
            id=aid, user_id=user.id, job_id=jid, status=st, match_score=sc,
            tailored_resume_md=f"# Alex Mercer\nTailored draft for `{jid}`. Click **Regenerate** in Applications for latest profile sync.",
            cover_letter_text="Dear Hiring Team,\n\nI am excited to bring my full-stack TypeScript, React, Python, and AI engineering experience to your team.\n\nBest regards,\nAlex Mercer",
            qa_responses_json=json.dumps([{"question": "Why this role?", "answer": "Direct overlap with TypeScript, React, FastAPI, and AI systems."}]),
            ats_coverage_json=json.dumps({"matchedKeywords": ["TypeScript", "React", "Python"], "missingKeywords": ["Go"], "coveragePercent": 86}),
            user_approved=app_flag, approved_at=ts if app_flag else None, submitted_at=ts if st != "drafted" else None,
            notes=note, follow_up_date=(now + timedelta(days=5)).strftime("%Y-%m-%d"), created_at=ts, updated_at=ts,
        ))

    # Seed 3 mock interviews
    for iv_id, trk, score, days, summary in [
        ("iv_seed_1", "HR", 72, 10, "Clear STAR flow; add stronger quantified outcomes."),
        ("iv_seed_2", "Technical", 80, 6, "Strong Redis caching & latency trade-off reasoning."),
        ("iv_seed_3", "Project", 87, 2, "Crisp multi-agent architecture defense on OfferShield AI."),
    ]:
        ts = now - timedelta(days=days)
        db.add(InterviewSession(
            id=iv_id, user_id=user.id, track=trk, difficulty="Intermediate",
            focus_topic=f"{trk} Readiness", status="completed", questions_json="[]", current_index=3,
            overall_score=score, dimension_scores_json=json.dumps({"clarity": score+2, "technicalDepth": score-1, "structure": score, "completeness": score-2}),
            feedback_summary=summary, started_at=ts, completed_at=ts,
        ))

    # Seed goals
    for title, cat, tgt, cur in [
        ("Submit 5 approved tailored applications", "Applications", 5, 2),
        ("Complete all 4 mock interview tracks", "Interviews", 4, 3),
        ("Close 2 critical/recommended skill gaps", "Skills", 2, 0),
        ("Verify all shortlisted listings for scams", "Safety", 3, 2),
    ]:
        db.add(CareerGoal(id=uid("goal"), user_id=user.id, title=title, category=cat, target_value=tgt, current_value=cur, completed=False))

    db.commit()
    log_agent_action(db, user.id, "Master Orchestrator", "M1", "Demo workspace seeded", "Initialized 11 agents with Alex Mercer profile.")
    log_agent_action(db, user.id, "Verification Agent", "M6", "Scam threat intercepted", "Flagged Apex Global Tech Holdings as Critical Risk.")
    log_agent_action(db, user.id, "Interview Agent", "M5", "Project interview graded", "Scored 87/100 (+7 pts improvement).")
