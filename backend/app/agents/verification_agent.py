import re
from datetime import datetime, timezone
from urllib.parse import urlparse

from app.prompts.system_prompts import VERIFICATION_AGENT_PROMPT

FREE_DOMAINS = {
    "gmail.com", "yahoo.com", "hotmail.com", "outlook.com", "live.com",
    "aol.com", "protonmail.com", "proton.me", "mail.com", "icloud.com",
}
SUSPICIOUS_TLDS = (".xyz", ".top", ".club", ".buzz", ".click", ".work", ".gq", ".ml", ".tk", ".cf", ".icu", ".vip", ".shop")

RED_FLAG_RULES = [
    ("Financial Trap", "critical", 35, "Upfront payment / equipment / training fee requested",
     r"(training\s+fee|registration\s+fee|onboarding\s+fee|refundable\s+\$?\d+|wire\s+transfer|gift\s+card|zelle|venmo|cash\s*app|crypto|bitcoin|usdt|pay\s+for\s+(equipment|laptop|software))",
     "Legitimate employers never ask candidates to pay fees or send crypto."),
    ("Financial Trap", "critical", 32, "Fake check / approved vendor scam indicator",
     r"(mobile\s+check|email\s+you\s+a\s+check|deposit\s+.*check|approved\s+vendor|home-?office\s+laptop\s+check)",
     "Fake checks bounce after you wire money to a scammer-controlled vendor."),
    ("Identity Theft", "critical", 30, "Requests SSN, bank routing, or ID photo early",
     r"(full\s+ssn|social\s+security|bank\s+routing|routing\s+number|account\s+number|driver.?s?\s+license\s+photo|passport\s+scan)",
     "Never share banking or government ID details before a signed offer in a verified HR portal."),
    ("Recruiting Process", "high", 20, "Off-platform chat app (Telegram / WhatsApp / Signal)",
     r"(telegram|whatsapp|signal\s+app|text\s+our\s+hr|chat\s+interview\s+only)",
     "Scammers move candidates off corporate email onto encrypted chat apps."),
    ("Recruiting Process", "high", 18, "No interview / guaranteed instant offer promise",
     r"(no\s+interview|no\s+experience\s+required|instant\s+offer|guaranteed\s+job|quick\s+offer|hired\s+immediately)",
     "Real salaried roles require a structured screening and interview process."),
    ("Compensation Anomaly", "high", 18, "Unrealistic pay-for-hours ratio",
     r"(only\s+[1-4]\s+hours\s+a?\s+day|earn\s+\$\d{3,}\s*(?:a|per)\s*day|guaranteed\s+\$\d{2,3},?\d{3})",
     "Extraordinary pay for minimal daily hours with no experience is a hallmark scam pattern."),
    ("Social Engineering", "medium", 10, "High-pressure urgency or scarcity language",
     r"(urgent\s+hiring|limited\s+slots|reply\s+today|before\s+friday|act\s+now|immediate\s+start|lock\s+your\s+spot|!!+)",
     "Artificial urgency pressures candidates to skip due diligence."),
    ("Linguistic Signal", "low", 6, "Mass-template phrasing or excessive capitalization",
     r"(kindly\s+revert|dear\s+applicant|dear\s+job\s+seeker|[A-Z]{10,})",
     "Unusual template markers frequently appear in recycled mass-outreach scams."),
]


def _extract_domain(val: str) -> str:
    s = (val or "").strip().lower()
    if not s:
        return ""
    if "@" in s:
        return s.split("@", 1)[1].strip()
    try:
        return urlparse(s if s.startswith("http") else f"https://{s}").netloc.replace("www.", "")
    except Exception:
        return s.replace("www.", "").split("/")[0]


class VerificationAgent:
    """Checks company legitimacy, analyzes JDs, detects red flags, and calculates 0-100 risk score."""

    name = "Verification Agent"
    system_prompt = VERIFICATION_AGENT_PROMPT

    def investigate(
        self,
        company_name: str = "",
        job_title: str = "",
        company_url: str = "",
        recruiter_email: str = "",
        offered_salary: str = "",
        job_description: str = "",
        recruiter_message: str = "",
    ) -> dict:
        full_text = "\n".join(p for p in [job_title, job_description, recruiter_message, offered_salary] if p)
        checks, red_flags, positives, points = [], [], [], 0
        c_dom, e_dom = _extract_domain(company_url), _extract_domain(recruiter_email)

        if e_dom:
            if e_dom in FREE_DOMAINS:
                points += 22
                red_flags.append({"severity": "high", "category": "Domain & Identity", "title": f"Consumer email provider used (@{e_dom})",
                                  "evidence": recruiter_email, "explanation": f'Recruiter claims to represent "{company_name}" from a free mailbox.'})
                checks.append({"name": "Recruiter Email Authenticity", "status": "fail", "detail": f"Consumer mailbox @{e_dom}"})
            elif c_dom and not e_dom.endswith(c_dom) and not c_dom.endswith(e_dom):
                points += 16
                red_flags.append({"severity": "medium", "category": "Domain & Identity", "title": "Email mismatches company domain",
                                  "evidence": f"@{e_dom} vs {c_dom}", "explanation": "Verify whether this recruiter is genuinely authorized."})
                checks.append({"name": "Recruiter Email Authenticity", "status": "warn", "detail": f"Mismatch: @{e_dom} vs {c_dom}"})
            else:
                positives.append(f"Recruiter email (@{e_dom}) matches corporate domain standards.")
                checks.append({"name": "Recruiter Email Authenticity", "status": "pass", "detail": f"Aligned (@{e_dom})"})
        else:
            checks.append({"name": "Recruiter Email Authenticity", "status": "warn", "detail": "No recruiter email supplied."})

        if c_dom:
            bad_tld = next((t for t in SUSPICIOUS_TLDS if c_dom.endswith(t)), None)
            spoof = bool(re.search(r"(careers-|hiring-|fasttrack|onboarding|hr-portal|jobs-verify)", c_dom))
            if bad_tld or spoof:
                points += 18
                red_flags.append({"severity": "high", "category": "Domain & Identity", "title": "Suspicious domain or high-risk TLD",
                                  "evidence": c_dom, "explanation": f'Domain uses high-risk signature ({bad_tld or "spoof pattern"}).'})
                checks.append({"name": "Company Website Risk", "status": "fail", "detail": f"High-risk domain: {c_dom}"})
            elif company_url.strip().lower().startswith("http://") or c_dom.count("-") >= 2:
                points += 9
                checks.append({"name": "Company Website Risk", "status": "warn", "detail": "Insecure HTTP or heavily hyphenated domain."})
            else:
                positives.append(f'Domain "{c_dom}" uses a clean name and standard TLD.')
                checks.append({"name": "Company Website Risk", "status": "pass", "detail": f"Clean domain: {c_dom}"})
        else:
            checks.append({"name": "Company Website Risk", "status": "warn", "detail": "No company URL supplied."})

        hits = 0
        for cat, sev, pts, title, pat, expl in RED_FLAG_RULES:
            m = re.search(pat, full_text, re.I if cat != "Linguistic Signal" else 0)
            if m:
                hits += 1
                points += pts
                red_flags.append({"severity": sev, "category": cat, "title": title, "evidence": m.group(0), "explanation": expl})

        checks.append({
            "name": "Job Description Forensics",
            "status": "pass" if hits == 0 else ("warn" if hits == 1 else "fail"),
            "detail": "No scam phrasing detected." if hits == 0 else f"Triggered {hits} linguistic red flag(s).",
        })

        nums = [int(x.replace(",", "")) for x in re.findall(r"\$\s*([\d,]{5,7})", full_text)]
        nums = [n for n in nums if 20000 <= n <= 1000000]
        max_sal = max(nums) if nums else 0
        is_entry = bool(re.search(r"entry|junior|no experience|intern|associate", f"{job_title} {job_description}", re.I))
        if is_entry and max_sal >= 135000:
            points += 14
            red_flags.append({"severity": "medium", "category": "Compensation Anomaly", "title": "Entry-level role lists unusually high pay",
                              "evidence": f"${max_sal:,}/yr", "explanation": "Cross-check market benchmarks independently."})
            checks.append({"name": "Compensation Realism", "status": "warn", "detail": f"${max_sal:,} is unusually high for entry/no-experience."})
        else:
            checks.append({"name": "Compensation Realism", "status": "pass", "detail": f"Pay (~${max_sal:,}) appears plausible." if max_sal else "No pay anomaly detected."})

        if len(job_description) > 160 and hits == 0:
            positives.append("Detailed job description with realistic technical scope.")

        risk_score = max(0, min(100, round(points)))
        if risk_score >= 70:
            verdict, status_key = "Critical Risk — Likely Scam", "critical"
        elif risk_score >= 45:
            verdict, status_key = "High Risk — Do Not Proceed", "high_risk"
        elif risk_score >= 20:
            verdict, status_key = "Moderate Risk — Verify Carefully", "moderate"
        else:
            verdict, status_key = "Low Risk", "safe"

        sev_order = {"critical": 0, "high": 1, "medium": 2, "low": 3}
        red_flags.sort(key=lambda r: sev_order.get(r["severity"], 4))
        checklist = [
            f'Verify "{company_name or "this company"}" on LinkedIn, Glassdoor, and Crunchbase.',
            "Navigate independently to the company's official careers page.",
            "Confirm the recruiter's email domain matches the official website.",
            "Never send fees, deposit checks, or share SSN/bank info prior to a signed offer.",
        ]
        if risk_score >= 45:
            checklist.append("Report this posting to the platform and block the sender immediately.")

        return {
            "riskScore": risk_score, "verdict": verdict, "statusKey": status_key,
            "checks": checks, "redFlags": red_flags, "positiveSignals": positives,
            "verificationChecklist": checklist, "analyzedAt": datetime.now(timezone.utc).isoformat(),
        }


verification_agent = VerificationAgent()
