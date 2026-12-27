import re
from datetime import datetime, timezone

from app.prompts.system_prompts import RESUME_AGENT_PROMPT
from app.tools.skill_taxonomy import ROLE_BENCHMARKS, SKILL_ALIASES, SKILL_TAXONOMY


class ResumeAgent:
    """Extracts skills, education, experience, projects, certifications & missing skills."""

    name = "Resume Agent"
    system_prompt = RESUME_AGENT_PROMPT

    def _count(self, text: str, term: str) -> int:
        pat = re.compile(rf"(^|[^a-zA-Z0-9+#.]){re.escape(term)}([^a-zA-Z0-9+#.]|$)", re.IGNORECASE)
        return len(pat.findall(text or ""))

    def extract_skills(self, text: str, github_data: dict | None = None, learned_skills: list[str] | None = None) -> list[dict]:
        gh = github_data or {}
        gh_langs = {l["name"].lower() for l in gh.get("languages", []) if isinstance(l, dict) and l.get("name")}
        gh_text = " ".join(
            f"{r.get('name','')} {r.get('description','')} {r.get('language','')} {' '.join(r.get('topics',[]))}"
            for r in gh.get("topRepos", [])
        )
        combined = f"{text or ''}\n{gh_text}"
        learned_set = {s.lower() for s in (learned_skills or [])}

        skills, seen = [], set()
        for category, items in SKILL_TAXONOMY.items():
            for skill in items:
                count = self._count(combined, skill)
                for alias, canon in SKILL_ALIASES.items():
                    if canon == skill:
                        count += self._count(combined, alias)
                in_gh = skill.lower() in gh_langs or self._count(gh_text, skill) > 0
                is_learned = skill.lower() in learned_set
                if count > 0 or in_gh or is_learned:
                    if skill.lower() in seen:
                        continue
                    seen.add(skill.lower())
                    sources = []
                    if self._count(text or "", skill) > 0:
                        sources.append("Resume")
                    if in_gh:
                        sources.append("GitHub")
                    if is_learned and not sources:
                        sources.append("Growth Plan")
                    prof = "Advanced" if (count >= 4 or (count >= 2 and in_gh)) else ("Intermediate" if (count >= 2 or in_gh) else "Familiar")
                    skills.append({
                        "name": skill, "category": category, "proficiency": prof,
                        "mentions": max(count, 1 if is_learned else 0), "sources": sources or ["Resume"],
                    })
        skills.sort(key=lambda s: (-s["mentions"], s["name"]))
        return skills

    def _split_sections(self, text: str) -> dict[str, list[str]]:
        sections: dict[str, list[str]] = {
            "header": [], "summary": [], "experience": [], "education": [],
            "projects": [], "certifications": [], "skills": [],
        }
        cur = "header"
        matchers = [
            ("summary", r"^(summary|profile|about|objective|executive summary)$"),
            ("experience", r"^(experience|work experience|professional experience|employment|career history)$"),
            ("education", r"^(education|academic|qualifications|degrees?)$"),
            ("projects", r"^(projects|selected projects|key projects|portfolio)$"),
            ("certifications", r"^(certifications?|licenses?|credentials|awards?)$"),
            ("skills", r"^(skills|technical skills|core competencies|tech stack|technologies)$"),
        ]
        for raw in (text or "").splitlines():
            line = raw.strip()
            if not line:
                continue
            cleaned = re.sub(r"^[#*\-\s]+|[#*\s:]+$", "", line)
            hit = next((k for k, rx in matchers if re.match(rx, cleaned, re.I)), None)
            if hit:
                cur = hit
                continue
            sections[cur].append(line)
        return sections

    def extract_education(self, lines: list[str]) -> list[dict]:
        deg_rx = re.compile(r"(b\.?s\.?|b\.?tech|b\.?e\.?|bachelor|m\.?s\.?|m\.?tech|m\.?sc|master|ph\.?d|m\.?b\.?a|associate|diploma)", re.I)
        yr_rx = re.compile(r"(?:19|20)\d{2}")
        gpa_rx = re.compile(r"(gpa[:\s]*[\d.]+(?:\s*/\s*[\d.]+)?|[\d.]+\s*/\s*(?:4\.0|10\.0)|\d{2}\s*%)", re.I)
        out, i = [], 0
        while i < len(lines):
            line = lines[i]
            if deg_rx.search(line):
                nxt = lines[i + 1] if (i + 1 < len(lines) and not deg_rx.search(lines[i + 1])) else ""
                comb = f"{line} {nxt}"
                yrs = yr_rx.findall(comb)
                gpa_m = gpa_rx.search(comb)
                parts = [p.strip() for p in re.split(r"[|—–,]", line) if p.strip()]
                out.append({
                    "degree": parts[0] if parts else line,
                    "institution": parts[1] if len(parts) > 1 else re.sub(r"[|—–]", " ", nxt).strip() or "University",
                    "period": f"{yrs[0]} – {yrs[-1]}" if len(yrs) >= 2 else (yrs[0] if yrs else "Completed"),
                    "gpa": gpa_m.group(0) if gpa_m else "",
                })
                if nxt and len(parts) <= 1:
                    i += 1
            i += 1
        return out

    def extract_experience(self, lines: list[str]) -> list[dict]:
        date_rx = re.compile(
            r"((?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+\d{4}|\d{4})\s*[-–—to]+\s*((?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+\d{4}|\d{4}|present|current)",
            re.I,
        )
        out, cur = [], None
        for line in lines:
            is_bullet = bool(re.match(r"^[-•*▪]\s*", line))
            dm = date_rx.search(line)
            if not is_bullet and (dm or ("|" in line and len(line) < 110)):
                if cur:
                    out.append(cur)
                clean = line.replace(dm.group(0), "").strip() if dm else line
                parts = [p.strip() for p in re.split(r"[|@—–]", clean) if p.strip()]
                cur = {
                    "role": parts[0] if parts else clean,
                    "company": parts[1] if len(parts) > 1 else "Organization",
                    "period": dm.group(0).strip() if dm else "Recent",
                    "highlights": [],
                    "hasMetrics": False,
                }
            elif cur:
                b = re.sub(r"^[-•*▪]\s*", "", line).strip()
                if b:
                    cur["highlights"].append(b)
                    if re.search(r"\d+%|\$\d+|\d+x|\d+\+|\d{2,}\s*(ms|users|requests|engineers|customers|hours)", b, re.I):
                        cur["hasMetrics"] = True
        if cur:
            out.append(cur)
        return out

    def extract_projects(self, lines: list[str], github_data: dict | None = None) -> list[dict]:
        out, cur = [], None
        for line in lines:
            is_bullet = bool(re.match(r"^[-•*▪]\s*", line))
            if not is_bullet and len(line) < 100:
                if cur:
                    out.append(cur)
                parts = [p.strip() for p in re.split(r"[|—–:]", line) if p.strip()]
                cur = {
                    "name": parts[0] if parts else line,
                    "description": " — ".join(parts[1:]) if len(parts) > 1 else "",
                    "techStack": [s["name"] for s in self.extract_skills(line)],
                    "url": "",
                    "source": "Resume",
                }
            elif cur:
                b = re.sub(r"^[-•*▪]\s*", "", line).strip()
                cur["description"] = f"{cur['description']} {b}".strip()
                cur["techStack"] = list(dict.fromkeys(cur["techStack"] + [s["name"] for s in self.extract_skills(b)]))
        if cur:
            out.append(cur)

        for repo in (github_data or {}).get("topRepos", [])[:5]:
            if not any(repo["name"].lower() in p["name"].lower() for p in out):
                tech = list(dict.fromkeys(
                    ([repo["language"]] if repo.get("language") and repo["language"] != "Unknown" else [])
                    + [s["name"] for s in self.extract_skills(f"{repo['name']} {repo.get('description','')} {' '.join(repo.get('topics',[]))}")]
                ))
                out.append({
                    "name": repo["name"],
                    "description": repo.get("description") or f"Open-source {repo.get('language','')} repository.",
                    "techStack": tech, "url": repo.get("url", ""), "stars": repo.get("stars", 0), "source": "GitHub",
                })
        return out

    def extract_certifications(self, lines: list[str]) -> list[dict]:
        certs = []
        for line in lines:
            c = re.sub(r"^[-•*▪]\s*", "", line).strip()
            if len(c) <= 3:
                continue
            ym = re.search(r"(?:19|20)\d{2}", c)
            parts = [p.strip() for p in re.split(r"[|—–,]", c) if p.strip()]
            issuer = re.sub(r"(?:19|20)\d{2}", "", parts[1]).strip() if len(parts) > 1 else "Recognized Provider"
            certs.append({"name": parts[0], "issuer": issuer, "year": ym.group(0) if ym else ""})
        return certs

    def compute_missing_skills(self, skills: list[dict], preferences: dict | None, headline: str, learned: list[str]) -> tuple[str, list[dict]]:
        target = ((preferences or {}).get("targetRoles") or [""])[0] or headline or "Full-Stack Engineer"
        tl = target.lower()
        role = (
            "AI / ML Engineer" if re.search(r"ai|ml|machine learning|llm|nlp|data scien", tl)
            else "Data Engineer" if re.search(r"data eng|etl|analytics", tl)
            else "DevOps / Platform Engineer" if re.search(r"devops|sre|platform|cloud|infra", tl)
            else "Frontend Engineer" if re.search(r"front|ui|react", tl)
            else "Backend Engineer" if re.search(r"back|api|distributed", tl)
            else "Full-Stack Engineer"
        )
        bench = ROLE_BENCHMARKS.get(role, ROLE_BENCHMARKS["Full-Stack Engineer"])
        have = {s["name"].lower() for s in skills} | {s.lower() for s in learned}
        missing = []
        for k, label, impact in [("critical", "Critical", 12), ("recommended", "Recommended", 7), ("bonus", "Bonus", 3)]:
            for sk in bench.get(k, []):
                if sk.lower() not in have:
                    missing.append({
                        "skill": sk, "priority": label, "targetRole": role, "impactPoints": impact,
                        "reason": f"Core expectation for {role} roles." if label == "Critical" else f"Differentiates shortlisted {role} candidates.",
                    })
        return role, missing

    def analyze(self, user_dict: dict, learned_skills: list[str] | None = None) -> dict:
        learned = list(learned_skills or [])
        combined = "\n\n".join(p for p in [
            user_dict.get("resumeText", ""),
            (user_dict.get("linkedinData") or {}).get("importedSummary", ""),
            user_dict.get("bio", ""),
        ] if p)
        sections = self._split_sections(combined)
        skills = self.extract_skills(combined, user_dict.get("githubData"), learned)
        education = self.extract_education(sections["education"] or combined.splitlines())
        experience = self.extract_experience(sections["experience"])
        projects = self.extract_projects(sections["projects"], user_dict.get("githubData"))
        certifications = self.extract_certifications(sections["certifications"])
        role, missing = self.compute_missing_skills(skills, user_dict.get("preferences"), user_dict.get("headline", ""), learned)

        ats = 30
        if user_dict.get("email") and user_dict.get("phone"):
            ats += 6
        if user_dict.get("linkedinConnected") or user_dict.get("linkedinUrl"):
            ats += 5
        if user_dict.get("githubConnected"):
            ats += 6
        ats += min(18, len(skills) * 1.2) + min(12, len(experience) * 4)
        quant = sum(1 for e in experience if e.get("hasMetrics"))
        ats += min(10, quant * 5) + min(6, len(education) * 6) + min(5, len(projects) * 2.5) + min(4, len(certifications) * 2)
        if len(user_dict.get("resumeText", "")) > 250:
            ats += 4
        ats_score = max(0, min(100, round(ats)))

        recs = []
        if experience and quant < len(experience):
            recs.append({"priority": "High", "title": "Quantify more experience bullets", "detail": f"{len(experience)-quant} role(s) lack measurable outcomes (%, latency, users)."})
        crit = [m for m in missing if m["priority"] == "Critical"]
        if crit:
            recs.append({"priority": "High", "title": f"Close {len(crit)} critical {role} gap(s)", "detail": f"Focus first on {', '.join(m['skill'] for m in crit[:3])}."})
        if not user_dict.get("githubConnected"):
            recs.append({"priority": "Medium", "title": "Connect GitHub for code evidence", "detail": "Powers project-based mock interviews and language signals."})
        if not certifications:
            recs.append({"priority": "Low", "title": "Add a recognized certification", "detail": "Boosts recruiter confidence on automated screens."})

        summary = (
            f"Extracted {len(skills)} skills across {len({s['category'] for s in skills})} categories, "
            f"{len(experience)} role(s), {len(education)} education entry/entries, {len(projects)} project(s), "
            f"and {len(certifications)} certification(s). Identified {len(crit)} critical {role} skill gap(s)."
        )
        return {
            "skills": skills, "education": education, "experience": experience, "projects": projects,
            "certifications": certifications, "missingSkills": missing, "learnedSkills": learned,
            "recommendations": recs, "atsScore": ats_score, "summary": summary,
            "targetRole": role, "analyzedAt": datetime.now(timezone.utc).isoformat(),
        }


resume_agent = ResumeAgent()
