# OfferShield AI – Autonomous Career Intelligence & Job Security Platform

Full-stack multi-agent platform with **7 integrated modules** orchestrated by **11 specialized AI agents**, built with **React + Vite + Tailwind CSS** (`frontend/`) and **FastAPI + SQLAlchemy + SQLite** (`backend/`).

## Quick Start

### 1. Start the Backend (FastAPI)
```powershell
cd OfferShield-AI\backend
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```
API docs: `http://localhost:8000/docs`

### 2. Start the Frontend (React + Vite)
```powershell
cd OfferShield-AI\frontend
npm install
npm run dev
```
Open `http://localhost:5173`.

### Demo Login
- **Email:** `alex@offershield.ai`
- **Password:** `demo1234`

You can also register a brand-new candidate account from the **Register** page.

## 11-Agent Architecture (`backend/app/agents/`)

| Agent | File | Responsibility |
|---|---|---|
| Master Orchestrator | `supervisor.py` | Assigns tasks and manages workflows |
| Profile Agent | `profile_agent.py` | Builds candidate profile & completeness |
| Resume Agent | `resume_agent.py` | Extracts skills, experience, edu, projects, certs & missing gaps |
| GitHub Agent | `github_agent.py` | Analyzes public repositories, languages, stars & projects |
| LinkedIn Agent | `linkedin_agent.py` | Processes supplied LinkedIn URL & exported summaries |
| Job Discovery Agent | `job_discovery_agent.py` | Finds and filters suitable job opportunities |
| Job Matching Agent | `matching_agent.py` | Calculates weighted match percentages |
| Verification Agent | `verification_agent.py` | Checks company/domain legitimacy & scam risk (0–100) |
| Application Agent | `application_agent.py` | Prepares tailored packages & submits only after user approval |
| Interview Agent | `interview_agent.py` | Conducts Technical, HR, Coding & Project mock interviews |
| Career Coach Agent | `career_coach_agent.py` | Tracks readiness, trends, skill gaps & weekly goals |

## Project Structure

```text
OfferShield-AI/
├── frontend/
│   └── src/
│       ├── pages/
│       │   ├── Register.jsx
│       │   ├── Login.jsx
│       │   ├── Dashboard.jsx
│       │   ├── Profile.jsx
│       │   ├── Jobs.jsx
│       │   ├── Applications.jsx
│       │   ├── Interviews.jsx
│       │   └── CareerAnalytics.jsx
│       └── components/
├── backend/
│   ├── app/
│   │   ├── main.py
│   │   ├── database/
│   │   ├── models/
│   │   ├── routers/
│   │   │   ├── auth.py
│   │   │   ├── profile.py
│   │   │   ├── resume.py
│   │   │   ├── jobs.py
│   │   │   ├── applications.py
│   │   │   └── interviews.py
│   │   ├── agents/ (11 agents)
│   │   ├── workflows/
│   │   ├── tools/
│   │   ├── prompts/
│   │   └── services/
│   ├── uploads/
│   └── requirements.txt
├── README.md
└── .env
```

All 11 agents operate **100% locally** without external keys. Optionally add `GEMINI_API_KEY` or `OPENAI_API_KEY` in `OfferShield-AI/.env` to enable cloud LLM enhancement.
