import json
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.agents.profile_agent import profile_agent
from app.database.connection import get_db
from app.models.entities import CareerGoal, User
from app.services.security import create_access_token, get_current_user, hash_password, uid, verify_password
from app.tools.serializers import serialize_profile, serialize_user
from app.workflows.orchestrator import log_agent_action, sync_profile_analysis

router = APIRouter(prefix="/api/auth", tags=["Auth & Registration"])


class RegisterRequest(BaseModel):
    fullName: str
    email: str
    password: str
    phone: Optional[str] = ""
    location: Optional[str] = ""
    headline: Optional[str] = "Full-Stack Engineer"
    targetRole: Optional[str] = "Full-Stack Engineer"


class LoginRequest(BaseModel):
    email: str
    password: str


@router.post("/register")
def register(payload: RegisterRequest, db: Session = Depends(get_db)):
    email = payload.email.strip().lower()
    if not payload.fullName.strip() or not email or len(payload.password) < 4:
        raise HTTPException(status_code=400, detail="Full name, valid email, and password (4+ chars) are required.")
    if db.query(User).filter(User.email == email).first():
        raise HTTPException(status_code=409, detail="An account with this email already exists.")

    user = User(
        id=uid("user"),
        full_name=payload.fullName.strip(),
        email=email,
        password_hash=hash_password(payload.password),
        phone=payload.phone or "",
        location=payload.location or "",
        headline=payload.headline or payload.targetRole or "Full-Stack Engineer",
        avatar_initials=profile_agent.get_initials(payload.fullName),
        preferences_json=json.dumps({
            "targetRoles": [payload.targetRole or "Full-Stack Engineer"],
            "workModes": ["Remote", "Hybrid"],
            "salaryMin": 95000,
            "experienceLevel": "Mid-Level",
            "workAuthorization": "Authorized",
        }),
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    # Starter goals
    for title, cat, target in [
        ("Upload resume & connect GitHub", "Profile", 2),
        ("Approve 3 tailored applications", "Applications", 3),
        ("Complete 2 mock interviews", "Interviews", 2),
    ]:
        db.add(CareerGoal(id=uid("goal"), user_id=user.id, title=title, category=cat, target_value=target, current_value=0))
    db.commit()

    profile_data = sync_profile_analysis(db, user, [])
    log_agent_action(db, user.id, "Profile Agent", "M1", "Candidate registered", f"{user.full_name} created an OfferShield AI account.")
    token = create_access_token(user.id, user.email)
    return {"token": token, "user": serialize_user(user), "profile": profile_data}


@router.post("/login")
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    email = payload.email.strip().lower()
    user = db.query(User).filter(User.email == email).first()
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid email or password.")
    token = create_access_token(user.id, user.email)
    profile_data = sync_profile_analysis(db, user) if not user.profile else serialize_profile(user.profile)
    return {"token": token, "user": serialize_user(user), "profile": profile_data}


@router.get("/me")
def me(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    user_dict = serialize_user(user)
    profile_dict = serialize_profile(user.profile) if user.profile else sync_profile_analysis(db, user)
    completeness = profile_agent.compute_completeness(user_dict)
    return {"user": user_dict, "profile": profile_dict, "completeness": completeness}
