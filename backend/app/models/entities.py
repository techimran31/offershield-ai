from datetime import datetime, timezone

from sqlalchemy import Boolean, Column, DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.orm import relationship

from app.database.connection import Base


def utcnow():
    return datetime.now(timezone.utc)


class User(Base):
    __tablename__ = "users"

    id = Column(String(64), primary_key=True)
    full_name = Column(String(200), nullable=False)
    email = Column(String(255), unique=True, index=True, nullable=False)
    password_hash = Column(String(255), nullable=False)
    phone = Column(String(50), default="")
    location = Column(String(200), default="")
    headline = Column(String(255), default="")
    bio = Column(Text, default="")
    avatar_initials = Column(String(8), default="OS")

    linkedin_url = Column(String(500), default="")
    linkedin_connected = Column(Boolean, default=False)
    linkedin_data_json = Column(Text, default="{}")

    github_username = Column(String(200), default="")
    github_connected = Column(Boolean, default=False)
    github_data_json = Column(Text, default="{}")

    portfolio_url = Column(String(500), default="")

    resume_filename = Column(String(255), default="")
    resume_text = Column(Text, default="")
    resume_uploaded_at = Column(DateTime, nullable=True)

    preferences_json = Column(Text, default="{}")
    created_at = Column(DateTime, default=utcnow)
    updated_at = Column(DateTime, default=utcnow, onupdate=utcnow)

    profile = relationship("CandidateProfile", back_populates="user", uselist=False, cascade="all, delete-orphan")


class CandidateProfile(Base):
    __tablename__ = "candidate_profiles"

    user_id = Column(String(64), ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)
    skills_json = Column(Text, default="[]")
    education_json = Column(Text, default="[]")
    experience_json = Column(Text, default="[]")
    projects_json = Column(Text, default="[]")
    certifications_json = Column(Text, default="[]")
    missing_skills_json = Column(Text, default="[]")
    learned_skills_json = Column(Text, default="[]")
    recommendations_json = Column(Text, default="[]")
    ats_score = Column(Integer, default=0)
    summary = Column(Text, default="")
    analyzed_at = Column(DateTime, default=utcnow)

    user = relationship("User", back_populates="profile")


class JobListing(Base):
    __tablename__ = "jobs"

    id = Column(String(64), primary_key=True)
    title = Column(String(255), nullable=False)
    company = Column(String(255), nullable=False)
    location = Column(String(255), default="Remote")
    work_mode = Column(String(50), default="Remote")
    salary_min = Column(Integer, default=0)
    salary_max = Column(Integer, default=0)
    experience_level = Column(String(64), default="Mid-Level")
    source = Column(String(120), default="Direct")
    url = Column(String(500), default="")
    company_domain = Column(String(255), default="")
    recruiter_email = Column(String(255), default="")
    description = Column(Text, default="")
    requirements_json = Column(Text, default="[]")
    nice_to_have_json = Column(Text, default="[]")
    is_custom = Column(Boolean, default=False)
    is_saved = Column(Boolean, default=False)
    scam_status = Column(String(40), default="unchecked")
    scam_score = Column(Integer, nullable=True)
    posted_at = Column(DateTime, default=utcnow)


class Application(Base):
    __tablename__ = "applications"

    id = Column(String(64), primary_key=True)
    user_id = Column(String(64), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    job_id = Column(String(64), ForeignKey("jobs.id", ondelete="CASCADE"), nullable=False)
    status = Column(String(40), default="drafted")
    match_score = Column(Integer, default=0)
    tailored_resume_md = Column(Text, default="")
    cover_letter_text = Column(Text, default="")
    qa_responses_json = Column(Text, default="[]")
    ats_coverage_json = Column(Text, default="{}")
    user_approved = Column(Boolean, default=False)
    approved_at = Column(DateTime, nullable=True)
    submitted_at = Column(DateTime, nullable=True)
    notes = Column(Text, default="")
    follow_up_date = Column(String(32), default="")
    created_at = Column(DateTime, default=utcnow)
    updated_at = Column(DateTime, default=utcnow, onupdate=utcnow)


class InterviewSession(Base):
    __tablename__ = "interviews"

    id = Column(String(64), primary_key=True)
    user_id = Column(String(64), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    track = Column(String(64), nullable=False)
    difficulty = Column(String(64), default="Intermediate")
    focus_topic = Column(String(255), default="")
    status = Column(String(40), default="in_progress")
    questions_json = Column(Text, default="[]")
    current_index = Column(Integer, default=0)
    overall_score = Column(Integer, nullable=True)
    dimension_scores_json = Column(Text, default="{}")
    feedback_summary = Column(Text, default="")
    started_at = Column(DateTime, default=utcnow)
    completed_at = Column(DateTime, nullable=True)


class ScamReport(Base):
    __tablename__ = "scam_reports"

    id = Column(String(64), primary_key=True)
    user_id = Column(String(64), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    job_id = Column(String(64), nullable=True)
    company_name = Column(String(255), default="")
    job_title = Column(String(255), default="")
    company_url = Column(String(500), default="")
    recruiter_email = Column(String(255), default="")
    offered_salary = Column(String(120), default="")
    job_description = Column(Text, default="")
    recruiter_message = Column(Text, default="")
    risk_score = Column(Integer, default=0)
    verdict = Column(String(120), default="Low Risk")
    checks_json = Column(Text, default="[]")
    red_flags_json = Column(Text, default="[]")
    positive_signals_json = Column(Text, default="[]")
    verification_checklist_json = Column(Text, default="[]")
    analyzed_at = Column(DateTime, default=utcnow)


class CareerGoal(Base):
    __tablename__ = "goals"

    id = Column(String(64), primary_key=True)
    user_id = Column(String(64), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    title = Column(String(255), nullable=False)
    category = Column(String(64), default="Growth")
    target_value = Column(Integer, default=1)
    current_value = Column(Integer, default=0)
    completed = Column(Boolean, default=False)
    created_at = Column(DateTime, default=utcnow)


class AgentLog(Base):
    __tablename__ = "agent_logs"

    id = Column(String(64), primary_key=True)
    user_id = Column(String(64), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    agent_name = Column(String(100), nullable=False)
    module = Column(String(16), nullable=False)
    action = Column(String(255), nullable=False)
    detail = Column(Text, default="")
    created_at = Column(DateTime, default=utcnow)
