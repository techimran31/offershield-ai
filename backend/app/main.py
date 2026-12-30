import os
from contextlib import asynccontextmanager
from pathlib import Path

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from app.agents.supervisor import supervisor
from app.database.connection import SessionLocal, init_db
from app.routers import applications, auth, interviews, jobs, profile, resume
from app.services.llm_service import get_ai_status
from app.services.seed_service import seed_initial_data

load_dotenv(Path(__file__).resolve().parent.parent.parent.parent / ".env")


@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_db()
    with SessionLocal() as db:
        seed_initial_data(db)
    yield


app = FastAPI(
    title="OfferShield AI API",
    description="Autonomous Career Intelligence & Job Security Platform — 7 Modules, 11 Specialized Agents",
    version="2.0.0",
    lifespan=lifespan,
)

raw_origins = os.getenv("FRONTEND_ORIGIN", "http://localhost:5173")
origins = [o.strip() for o in raw_origins.split(",") if o.strip()] + [
    "http://127.0.0.1:5173",
    "http://localhost:3000",
]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_origin_regex=r"https://.*\.onrender\.com",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(profile.router)
app.include_router(resume.router)
app.include_router(jobs.router)
app.include_router(applications.router)
app.include_router(interviews.router)


@app.get("/api/health")
def health():
    return {
        "ok": True,
        "app": "OfferShield AI",
        "ai": get_ai_status(),
        "agentsCount": len(supervisor.describe_agents()),
    }


FRONTEND_DIST = Path(__file__).resolve().parent.parent.parent / "frontend" / "dist"
dist_root = FRONTEND_DIST.resolve()
assets_dir = FRONTEND_DIST / "assets"
if assets_dir.is_dir():
    app.mount("/assets", StaticFiles(directory=assets_dir), name="frontend-assets")


@app.get("/", include_in_schema=False)
@app.get("/{full_path:path}", include_in_schema=False)
def serve_spa(full_path: str = ""):
    if full_path == "api" or full_path.startswith("api/"):
        raise HTTPException(status_code=404, detail="Not found")
    index_file = FRONTEND_DIST / "index.html"
    if not index_file.is_file():
        raise HTTPException(
            status_code=404,
            detail="Frontend build not found (frontend/dist/index.html). Ensure Render Root Directory is blank and Build Command runs: pip install -r backend/requirements.txt && cd frontend && npm ci && npm run build",
        )
    if full_path:
        candidate = (FRONTEND_DIST / full_path).resolve()
        if candidate.is_relative_to(dist_root) and candidate.is_file():
            return FileResponse(candidate)
    return FileResponse(index_file)
