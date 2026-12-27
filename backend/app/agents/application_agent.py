from app.agents.matching_agent import matching_agent
from app.prompts.system_prompts import APPLICATION_AGENT_PROMPT
from app.services.llm_service import call_llm


class ApplicationAgent:
    """Prepares tailored resumes, cover letters, and Q&A; waits for human approval."""

    name = "Application Agent"
    system_prompt = APPLICATION_AGENT_PROMPT

    def prepare_package(self, user_dict: dict, profile_dict: dict, job_dict: dict, tone: str = "Confident") -> dict:
        match = matching_agent.score(job_dict, user_dict, profile_dict)
        all_skills = [s["name"] for s in (profile_dict or {}).get("skills", [])]
        ordered = list(dict.fromkeys(match["matchedSkills"] + match["matchedBonus"] + all_skills))[:18]
        exp = (profile_dict or {}).get("experience", [])[:4]
        projs = (profile_dict or {}).get("projects", [])[:3]
        edu = (profile_dict or {}).get("education", [])[:2]
        certs = (profile_dict or {}).get("certifications", [])[:3]

        matched_str = ", ".join((match["matchedSkills"] + all_skills)[:5]) or "modern software engineering"
        lines = [
            f"# {user_dict.get('fullName', 'Candidate')}",
            f"{user_dict.get('headline') or job_dict['title']} | {user_dict.get('location') or 'Remote'}",
            " | ".join(p for p in [user_dict.get("email", ""), user_dict.get("phone", ""), user_dict.get("linkedinUrl", ""),
                                   f"github.com/{user_dict['githubUsername']}" if user_dict.get("githubUsername") else "",
                                   user_dict.get("portfolioUrl", "")] if p),
            "", "## Tailored Summary",
            f"Impact-driven engineer targeting **{job_dict['title']}** at **{job_dict['company']}**, bringing hands-on expertise in {matched_str}.",
            "", "## Core Skills (ATS-Prioritized)", " · ".join(ordered),
            "", "## Experience",
        ]
        for e in exp:
            lines.append(f"### {e['role']} — {e['company']} ({e['period']})")
            for h in e.get("highlights", [])[:4]:
                lines.append(f"- {h}")
            lines.append("")
        if projs:
            lines.append("## Selected Projects")
            for p in projs:
                lines.append(f"### {p['name']} ({', '.join(p.get('techStack', [])[:4])})")
                lines.append(f"- {p.get('description','')}")
                lines.append("")
        if edu:
            lines.append("## Education")
            for ed in edu:
                lines.append(f"- **{ed['degree']}**, {ed['institution']} ({ed['period']})")
        if certs:
            lines.append("\n## Certifications")
            for c in certs:
                lines.append(f"- {c['name']} — {c['issuer']}")

        tailored_resume = "\n".join(lines)

        openings = {
            "Confident": f"I am excited to apply for {job_dict['title']} at {job_dict['company']}. With deep experience in {matched_str}, I turn complex requirements into reliable, high-impact software.",
            "Technical": f"As an engineer focused on {matched_str}, I was drawn to the technical scope of {job_dict['title']} at {job_dict['company']}.",
            "Concise": f"I am applying for {job_dict['title']} at {job_dict['company']}. My stack ({matched_str}) maps directly to your core requirements.",
            "Story-driven": f"Great developer tools shaped how I build software, which is why {job_dict['title']} at {job_dict['company']} immediately stood out.",
        }
        lead_exp = exp[0] if exp else None
        lead_proj = projs[0] if projs else None
        cover_letter = "\n\n".join([
            f"Dear {job_dict['company']} Hiring Team,",
            openings.get(tone, openings["Confident"]),
            (f"Most recently, as {lead_exp['role']} at {lead_exp['company']}, {(lead_exp.get('highlights') or ['I shipped resilient production systems'])[0].rstrip('.')}." if lead_exp else "I focus on clean architecture, automated testing, and measurable outcomes.")
            + (f" On {lead_proj['name']}, I applied {', '.join(lead_proj.get('techStack', [])[:3]) or matched_str} end-to-end." if lead_proj else ""),
            f"Thank you for your consideration — I look forward to discussing how I can contribute to {job_dict['company']}.",
            f"Best regards,\n{user_dict.get('fullName', 'Candidate')}\n{user_dict.get('email', '')}",
        ])
        llm_cl = call_llm(self.system_prompt, f"Write a {tone} cover letter (<240 words) for {user_dict.get('fullName')} applying to {job_dict['title']} at {job_dict['company']}.\nSkills: {', '.join(all_skills)}\nJD: {job_dict.get('description','')}")
        if llm_cl and len(llm_cl) > 80:
            cover_letter = llm_cl

        mid_sal = round((job_dict["salaryMin"] + job_dict["salaryMax"]) / 2) if job_dict.get("salaryMin") else 130000
        qa = [
            {"question": f"Why {job_dict['company']}?", "answer": f"{job_dict['company']}'s product quality and stack ({matched_str}) match how I deliver highest impact."},
            {"question": "Highlight a relevant project.", "answer": f"{lead_proj['name']}: {lead_proj.get('description','')}" if lead_proj else f"Shipped full-stack production workflows using {matched_str}."},
            {"question": "Compensation & availability?", "answer": f"Targeting ~${mid_sal:,} USD base (flexible). Available within 2–3 weeks."},
        ]
        req_total = max(1, len(job_dict.get("requirements") or []))
        return {
            "matchScore": match["overallScore"],
            "tailoredResumeMd": tailored_resume,
            "coverLetterText": cover_letter,
            "qaResponses": qa,
            "atsCoverage": {
                "matchedKeywords": match["matchedSkills"],
                "missingKeywords": match["missingSkills"],
                "coveragePercent": round(len(match["matchedSkills"]) / req_total * 100),
            },
        }


application_agent = ApplicationAgent()
