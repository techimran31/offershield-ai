import io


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
