import html
import io
from typing import Any


def extract_text_from_file(filename: str, data: bytes) -> str:
    lower = (filename or "").lower()
    if lower.endswith((".txt", ".md")):
        return data.decode("utf-8", errors="replace")
    if lower.endswith(".pdf"):
        try:
            import fitz

            doc = fitz.open(stream=data, filetype="pdf")
            return "\n".join(page.get_text("text") for page in doc)
        except Exception:
            return data.decode("latin1", errors="ignore")
    if lower.endswith(".docx"):
        try:
            from docx import Document

            doc = Document(io.BytesIO(data))
            return "\n".join(p.text for p in doc.paragraphs if p.text.strip())
        except Exception:
            return data.decode("utf-8", errors="replace")
    return data.decode("utf-8", errors="replace")


def _collect_sections(data: dict[str, Any]) -> list[tuple[str, str]]:
    """Return ordered (title, body) resume sections, skipping empty ones."""
    candidates = [
        ("SKILLS", data.get("skills", "")),
        ("EXPERIENCE", data.get("experience", "")),
        ("PROJECTS", data.get("projects", "")),
        ("EDUCATION", data.get("education", "")),
        ("CERTIFICATIONS", data.get("certifications", "")),
        ("ACHIEVEMENTS", data.get("achievements", "")),
    ]
    return [(title, body.strip()) for title, body in candidates if body and body.strip()]


def _template_palette(template_format: str) -> dict[str, str]:
    fmt = (template_format or "classic").lower()
    if fmt == "modern":
        return {"accent": "#0f766e", "header_bg": "#0f766e", "header_fg": "#ffffff", "font": "sans-serif"}
    if fmt == "minimal":
        return {"accent": "#11181a", "header_bg": "#ffffff", "header_fg": "#11181a", "font": "sans-serif"}
    return {"accent": "#1e3a5f", "header_bg": "#f4f6f8", "header_fg": "#11181a", "font": "serif"}


def generate_resume_docx(data: dict[str, Any], template_format: str = "classic") -> bytes:
    """Generate a styled Word (.docx) resume in the requested template format."""
    from docx import Document
    from docx.shared import Inches, Pt, RGBColor

    doc = Document()
    for section in doc.sections:
        section.top_margin = Inches(0.6)
        section.bottom_margin = Inches(0.6)
        section.left_margin = Inches(0.7)
        section.right_margin = Inches(0.7)

    fmt = (template_format or "classic").lower()
    accent_rgb = (
        RGBColor(0x0F, 0x76, 0x6E) if fmt == "modern"
        else RGBColor(0x11, 0x18, 0x1A) if fmt == "minimal"
        else RGBColor(0x1E, 0x3A, 0x5F)
    )
    font_name = "Georgia" if fmt == "classic" else "Calibri"

    name_p = doc.add_paragraph()
    name_p.paragraph_format.space_after = Pt(2)
    name_run = name_p.add_run(data.get("fullName") or "Candidate Name")
    name_run.bold = True
    name_run.font.size = Pt(20)
    name_run.font.name = font_name
    name_run.font.color.rgb = accent_rgb

    role_p = doc.add_paragraph()
    role_p.paragraph_format.space_after = Pt(4)
    role_run = role_p.add_run(data.get("targetRole") or "Target Role")
    role_run.font.size = Pt(11.5)
    role_run.font.name = font_name
    role_run.font.color.rgb = RGBColor(0x4B, 0x58, 0x5C)

    contact_parts = [p for p in [data.get("email"), data.get("phone"), data.get("location")] if p]
    if contact_parts:
        c_p = doc.add_paragraph()
        c_p.paragraph_format.space_after = Pt(10)
        c_run = c_p.add_run("  ·  ".join(contact_parts))
        c_run.font.size = Pt(9.5)
        c_run.font.name = font_name
        c_run.font.color.rgb = RGBColor(0x5C, 0x6A, 0x6E)

    for title, body in _collect_sections(data):
        h_p = doc.add_paragraph()
        h_p.paragraph_format.space_before = Pt(8)
        h_p.paragraph_format.space_after = Pt(3)
        h_run = h_p.add_run(title)
        h_run.bold = True
        h_run.font.size = Pt(10.5)
        h_run.font.name = font_name
        h_run.font.color.rgb = accent_rgb

        for line in body.splitlines():
            line_clean = line.strip()
            if not line_clean:
                continue
            b_p = doc.add_paragraph()
            b_p.paragraph_format.space_after = Pt(2)
            b_run = b_p.add_run(line_clean)
            b_run.font.size = Pt(10)
            b_run.font.name = font_name
            b_run.font.color.rgb = RGBColor(0x22, 0x29, 0x2B)

    buf = io.BytesIO()
    doc.save(buf)
    return buf.getvalue()


def generate_resume_pdf(data: dict[str, Any], template_format: str = "classic") -> bytes:
    """Generate a styled PDF resume using PyMuPDF."""
    import fitz

    palette = _template_palette(template_format)
    fmt = (template_format or "classic").lower()
    full_name = html.escape(data.get("fullName") or "Candidate Name")
    target_role = html.escape(data.get("targetRole") or "Target Role")
    contact_parts = [html.escape(p) for p in [data.get("email"), data.get("phone"), data.get("location")] if p]
    contact_line = " &middot; ".join(contact_parts)

    sections_html = []
    for title, body in _collect_sections(data):
        body_html = "<br/>".join(html.escape(ln) for ln in body.splitlines() if ln.strip())
        border_css = f"border-bottom: 1.5px solid {palette['accent']};" if fmt != "minimal" else "border-bottom: 1px solid #d4dad0;"
        sections_html.append(
            f"<div style='margin-top:11px;'>"
            f"<div style='font-size:10.5px;font-weight:bold;color:{palette['accent']};{border_css}padding-bottom:2px;margin-bottom:4px;letter-spacing:0.6px;'>{html.escape(title)}</div>"
            f"<div style='font-size:9.8px;line-height:1.45;color:#22292b;'>{body_html}</div>"
            f"</div>"
        )

    header_pad = "12px 14px" if fmt == "modern" else "0 0 8px 0"
    header_border = "" if fmt == "modern" else f"border-bottom: 2px solid {palette['accent']};"
    role_color = "#e6f4f2" if fmt == "modern" else "#4b585c"
    contact_color = "#d5efec" if fmt == "modern" else "#5c6a6e"

    html_doc = (
        f"<div style='font-family:{palette['font']};color:#11181a;'>"
        f"<div style='background:{palette['header_bg']};color:{palette['header_fg']};padding:{header_pad};{header_border}border-radius:6px;'>"
        f"<div style='font-size:20px;font-weight:bold;'>{full_name}</div>"
        f"<div style='font-size:11.5px;color:{role_color};margin-top:2px;'>{target_role}</div>"
        + (f"<div style='font-size:9.2px;color:{contact_color};margin-top:4px;'>{contact_line}</div>" if contact_line else "")
        + "</div>"
        + "".join(sections_html)
        + "</div>"
    )

    doc = fitz.open()
    page = doc.new_page(width=595, height=842)
    rect = fitz.Rect(38, 36, 557, 806)
    try:
        page.insert_htmlbox(rect, html_doc)
    except Exception:
        plain_lines = [data.get("fullName") or "Candidate Name", data.get("targetRole") or "Target Role"]
        if contact_parts:
            plain_lines.append(" · ".join([p for p in [data.get("email"), data.get("phone"), data.get("location")] if p]))
        plain_lines.append("")
        for title, body in _collect_sections(data):
            plain_lines.append(title)
            plain_lines.append(body)
            plain_lines.append("")
        page.insert_textbox(rect, "\n".join(plain_lines), fontsize=10, fontname="helv")

    return doc.tobytes()


def generate_resume_jpg(data: dict[str, Any], template_format: str = "classic") -> bytes:
    """Render the styled resume PDF page to a high-resolution JPEG image."""
    import fitz

    pdf_bytes = generate_resume_pdf(data, template_format)
    doc = fitz.open(stream=pdf_bytes, filetype="pdf")
    page = doc[0]
    pix = page.get_pixmap(dpi=200, alpha=False)
    return pix.tobytes("jpeg")
