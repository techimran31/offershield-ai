from app.prompts.system_prompts import JOB_DISCOVERY_AGENT_PROMPT

CATALOG_JOBS = [
    {
        "id": "job_anthropic_ai", "title": "Full-Stack AI Engineer, Product Interfaces", "company": "Anthropic",
        "location": "New York, NY", "work_mode": "Hybrid", "salary_min": 180000, "salary_max": 245000,
        "experience_level": "Senior", "source": "LinkedIn", "url": "https://anthropic.com/careers",
        "company_domain": "anthropic.com", "recruiter_email": "recruiting@anthropic.com",
        "description": "Ship fast, trustworthy AI workflows used by developers and enterprises. Integrate LLM streaming, RAG evaluation tools, and reliable full-stack product surfaces.",
        "requirements": ["TypeScript", "React", "Python", "LLM", "RAG", "REST API", "Docker"],
        "nice_to_have": ["Next.js", "PostgreSQL", "FastAPI", "Vector DB", "Prompt Engineering"], "days_ago": 1,
    },
    {
        "id": "job_stripe_fs", "title": "Senior Full-Stack Engineer, Billing Platform", "company": "Stripe",
        "location": "San Francisco, CA", "work_mode": "Hybrid", "salary_min": 165000, "salary_max": 215000,
        "experience_level": "Senior", "source": "Company Careers", "url": "https://stripe.com/jobs",
        "company_domain": "stripe.com", "recruiter_email": "talent@stripe.com",
        "description": "Build resilient billing workflows and developer dashboards serving millions of businesses globally with TypeScript, React, Node.js, and PostgreSQL.",
        "requirements": ["TypeScript", "React", "Node.js", "PostgreSQL", "REST API", "System Design", "Testing"],
        "nice_to_have": ["Go", "Redis", "Observability", "GraphQL"], "days_ago": 2,
    },
    {
        "id": "job_vercel_dx", "title": "Software Engineer, Developer Experience", "company": "Vercel",
        "location": "Remote (Global)", "work_mode": "Remote", "salary_min": 145000, "salary_max": 190000,
        "experience_level": "Mid-Level", "source": "Company Careers", "url": "https://vercel.com/careers",
        "company_domain": "vercel.com", "recruiter_email": "hiring@vercel.com",
        "description": "Build Next.js tooling, edge observability dashboards, and low-latency build pipelines with React, TypeScript, and Node.js.",
        "requirements": ["TypeScript", "React", "Next.js", "Node.js", "Tailwind CSS", "CI/CD", "Git"],
        "nice_to_have": ["Go", "WebSockets", "Performance Optimization", "Cloudflare"], "days_ago": 3,
    },
    {
        "id": "job_supabase_ai", "title": "Full-Stack Engineer, AI & Vector Studio", "company": "Supabase",
        "location": "Remote", "work_mode": "Remote", "salary_min": 135000, "salary_max": 175000,
        "experience_level": "Mid-Level", "source": "GitHub Jobs", "url": "https://supabase.com/careers",
        "company_domain": "supabase.com", "recruiter_email": "jobs@supabase.com",
        "description": "Build SQL Studio, pgvector search workflows, edge functions, and intuitive documentation for global developers.",
        "requirements": ["TypeScript", "React", "Next.js", "PostgreSQL", "SQL", "Docker", "Git"],
        "nice_to_have": ["pgvector", "RAG", "Tailwind CSS", "OpenAI API"], "days_ago": 1,
    },
    {
        "id": "job_linear_prod", "title": "Product Engineer", "company": "Linear",
        "location": "Remote", "work_mode": "Remote", "salary_min": 150000, "salary_max": 195000,
        "experience_level": "Mid-Level", "source": "Wellfound", "url": "https://linear.app/careers",
        "company_domain": "linear.app", "recruiter_email": "people@linear.app",
        "description": "Craft fast, local-first software across database schemas, GraphQL sync engines, and keyboard-driven React interactions.",
        "requirements": ["TypeScript", "React", "Node.js", "GraphQL", "PostgreSQL", "Performance Optimization"],
        "nice_to_have": ["System Design", "WebSockets", "Testing", "Accessibility"], "days_ago": 4,
    },
    {
        "id": "job_scalelabs_ai", "title": "Applied AI Engineer, Enterprise Solutions", "company": "Scale Labs",
        "location": "Remote (US)", "work_mode": "Remote", "salary_min": 150000, "salary_max": 195000,
        "experience_level": "Mid-Level", "source": "LinkedIn", "url": "https://scalelabs.ai/careers",
        "company_domain": "scalelabs.ai", "recruiter_email": "careers@scalelabs.ai",
        "description": "Build production RAG copilots, evaluation harnesses, and FastAPI/React customer portals for enterprise AI teams.",
        "requirements": ["Python", "FastAPI", "LLM", "RAG", "Docker", "AWS", "TypeScript"],
        "nice_to_have": ["Vector DB", "LangChain", "Redis", "PostgreSQL", "Kubernetes"], "days_ago": 2,
    },
    {
        "id": "job_datadog_be", "title": "Backend Engineer, Telemetry Pipeline", "company": "Datadog",
        "location": "New York, NY", "work_mode": "Hybrid", "salary_min": 140000, "salary_max": 185000,
        "experience_level": "Mid-Level", "source": "Indeed", "url": "https://careers.datadoghq.com",
        "company_domain": "datadoghq.com", "recruiter_email": "careers@datadoghq.com",
        "description": "Design high-throughput ingestion services handling trillions of observability events daily.",
        "requirements": ["Go", "Python", "Docker", "Kubernetes", "Apache Kafka", "Distributed Systems", "AWS"],
        "nice_to_have": ["PostgreSQL", "Prometheus", "Grafana", "Terraform"], "days_ago": 5,
    },
    {
        "id": "job_cloudflare_sre", "title": "Platform / DevOps Engineer", "company": "Cloudflare",
        "location": "Austin, TX", "work_mode": "Hybrid", "salary_min": 138000, "salary_max": 178000,
        "experience_level": "Mid-Level", "source": "Company Careers", "url": "https://cloudflare.com/careers",
        "company_domain": "cloudflare.com", "recruiter_email": "hiring@cloudflare.com",
        "description": "Automate global edge deployments, Kubernetes clusters, Terraform modules, and CI/CD pipelines.",
        "requirements": ["Kubernetes", "Docker", "Terraform", "Linux", "CI/CD", "Prometheus", "AWS"],
        "nice_to_have": ["Go", "Python", "Helm", "Grafana", "Security"], "days_ago": 3,
    },
    {
        "id": "job_postman_jr", "title": "Junior Full-Stack Developer", "company": "Postman",
        "location": "Bengaluru / Remote", "work_mode": "Remote", "salary_min": 75000, "salary_max": 105000,
        "experience_level": "Entry-Level", "source": "LinkedIn", "url": "https://postman.com/company/careers",
        "company_domain": "postman.com", "recruiter_email": "earlycareers@postman.com",
        "description": "Build API testing workflows, React interfaces, and Node.js microservices with strong TypeScript & Git fundamentals.",
        "requirements": ["JavaScript", "React", "Node.js", "REST API", "Git", "HTML", "CSS"],
        "nice_to_have": ["TypeScript", "Testing", "Docker", "SQL"], "days_ago": 2,
    },
    # Suspicious postings demonstrating OfferShield Verification Agent (M6)
    {
        "id": "job_scam_apex", "title": "Remote Data & AI Associate (Immediate Start - No Experience)",
        "company": "Apex Global Tech Holdings", "location": "Remote (Worldwide)", "work_mode": "Remote",
        "salary_min": 145000, "salary_max": 185000, "experience_level": "Entry-Level",
        "source": "Telegram Forward", "url": "http://apex-careers-fasttrack.xyz/apply",
        "company_domain": "apex-careers-fasttrack.xyz", "recruiter_email": "hr.apexglobal.hiring2026@gmail.com",
        "description": (
            "URGENT HIRING!! Guaranteed $145,000-$185,000/yr working only 2 hours a day from home! "
            "No interview or experience required! Send a refundable $299 training registration fee via Zelle or crypto "
            "to receive your home-office laptop check. Message our HR immediately on Telegram @apex_hr_instant with bank routing details."
        ),
        "requirements": ["Communication", "Python"], "nice_to_have": ["Remote"], "days_ago": 1,
    },
    {
        "id": "job_scam_vertex", "title": "Junior Software Developer - Quick Offer",
        "company": "Vertex Solutions Intl", "location": "Remote", "work_mode": "Remote",
        "salary_min": 120000, "salary_max": 150000, "experience_level": "Entry-Level",
        "source": "Unverified Job Board", "url": "http://vertex-hr-portal.top/onboarding",
        "company_domain": "vertex-hr-portal.top", "recruiter_email": "vertex.recruiter99@yahoo.com",
        "description": (
            "Fast-track hiring completed via WhatsApp chat interview only! We will email you a mobile check to deposit "
            "for purchasing software licenses from our approved vendor. Limited slots left — reply today with full SSN and driver license photo."
        ),
        "requirements": ["JavaScript", "HTML", "CSS"], "nice_to_have": ["Git"], "days_ago": 0,
    },
]


class JobDiscoveryAgent:
    """Discovers and filters suitable job listings."""

    name = "Job Discovery Agent"
    system_prompt = JOB_DISCOVERY_AGENT_PROMPT

    def filter_jobs(self, jobs: list[dict], q: str = "", work_mode: str = "All", min_match: int = 0, saved_only: bool = False, hide_flagged: bool = False) -> list[dict]:
        out = jobs
        if q.strip():
            ql = q.lower()
            out = [
                j for j in out
                if ql in j["title"].lower() or ql in j["company"].lower() or ql in j["description"].lower()
                or any(ql in r.lower() for r in j.get("requirements", []))
            ]
        if work_mode and work_mode != "All":
            out = [j for j in out if j["workMode"].lower() == work_mode.lower()]
        if min_match > 0:
            out = [j for j in out if (j.get("match") or {}).get("overallScore", 0) >= min_match]
        if saved_only:
            out = [j for j in out if j.get("isSaved")]
        if hide_flagged:
            out = [j for j in out if j.get("scamStatus") not in ("high_risk", "critical")]
        return sorted(out, key=lambda j: (j.get("match") or {}).get("overallScore", 0), reverse=True)


job_discovery_agent = JobDiscoveryAgent()
