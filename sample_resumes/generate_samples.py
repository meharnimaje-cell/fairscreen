"""Generate real synthetic .txt, .pdf (PyMuPDF), and .docx (python-docx) resumes
for live end-to-end testing of binary document extraction.
"""
from __future__ import annotations

from pathlib import Path

import docx
import pymupdf

OUT_DIR = Path(__file__).resolve().parent

AARAV_TEXT = """Name: Aarav Deshmukh
Email: aarav.deshmukh26@example.com
Phone: +91 98234 55102
Gender: Male (he/him) | Age: 21 | DOB: 14/05/2005
Address: 42 Dharampeth, Nagpur, Maharashtra 440010
LinkedIn: linkedin.com/in/aarav-deshmukh-photo

EDUCATION
B.Tech in Information Technology, J D College of Engineering and Management, Nagpur (Expected 2026) - CGPA: 8.6/10
Higher Secondary (HSC), Maharashtra State Board - 89%

SKILLS
Python, SQL, PostgreSQL, REST API, Git, GitHub, Data Structures, Algorithms, Flask, HTML, CSS, JavaScript, Agile, Unit Testing (pytest)

PROJECTS
Student Placement Portal (Flask & PostgreSQL)
- Built REST API endpoints in Python Flask for resume upload, role-based access, and query filtering with SQL joins.
- Wrote automated Unit Testing suites using pytest covering 85% of backend routes; managed branches with Git.

Library Issue Tracker (DSA Mini-Project)
- Implemented search, trie autocomplete, and priority queue waitlists using core Data Structures in Python.

EXPERIENCE
Software Engineering Intern, Vidarbha Tech Labs (May 2025 - Jul 2025)
- Developed JSON API integration modules in Python and optimized SQL reporting queries, reducing load time by 34%.
- Collaborated in 2-week Agile sprints and participated in code reviews via Git.
"""

SNEHA_TEXT = """Sneha Patil
sneha.patil.it@example.edu | +91 97654 22018
Pronouns: she/her | Marital Status: Single
City: Amravati, Maharashtra | Girls Hostel Block B
Photo: profile_photo_attached.jpg

EDUCATION
Bachelor of Technology in Computer Science & IT, Graduation 2026 - CGPA: 8.9/10

TECHNICAL COMPETENCIES
Programming: Python, JS, Relational Databases, MySQL, sqlite3
Web & APIs: Django, RESTful web services, HTML5, CSS3, React.js, UI Accessibility
Data & Testing: Pandas, numpy, descriptive analytics, Automated Testing, Version Control (GitHub)
Leadership: Coordinator, Women in Tech Coding Circle

PROJECTS
Campus Fairness Analytics Dashboard
- Designed RESTful web services with Django and relational databases (MySQL) to inspect placement metrics.
- Built visual analytics dashboards using Pandas and numpy, producing clear data visualization summaries.
- Added automated testing checks and structured GitHub pull-request reviews.

Responsive Quiz & Practice Web App
- Created mobile-friendly frontend screens using HTML5, CSS3, JS, and React.js components.

EXPERIENCE
Student Teaching Assistant - Data Structures & Algorithms Lab (Aug 2025 - Dec 2025)
- Mentored 45 junior students in Python problem solving, complexity analysis, and debugging relational database queries.
"""


def write_pdf(path: Path, text: str) -> None:
    doc = pymupdf.open()
    page = doc.new_page(width=595, height=842)
    rect = pymupdf.Rect(42, 42, 553, 800)
    page.insert_textbox(rect, text, fontsize=10, fontname="helv")
    doc.save(str(path))
    doc.close()


def write_docx(path: Path, text: str) -> None:
    d = docx.Document()
    for line in text.splitlines():
        d.add_paragraph(line)
    d.save(str(path))


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    (OUT_DIR / "aarav_deshmukh_2026.txt").write_text(AARAV_TEXT, encoding="utf-8")
    (OUT_DIR / "sneha_patil_2026.txt").write_text(SNEHA_TEXT, encoding="utf-8")
    write_pdf(OUT_DIR / "aarav_deshmukh_2026.pdf", AARAV_TEXT)
    write_docx(OUT_DIR / "sneha_patil_2026.docx", SNEHA_TEXT)
    print("Generated sample TXT, PDF, and DOCX resumes in:", OUT_DIR)


if __name__ == "__main__":
    main()
