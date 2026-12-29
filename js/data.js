/* ==========================================================================
   FairScreen — Synthetic Demo Dataset & Academic Project Metadata
   All candidate records are 100% synthetic/anonymized for prototype demos.
   ========================================================================== */
(function (global) {
  "use strict";

  const PROJECT_INFO = {
    title: "Bias-Aware AI Resume Screening and Interview Readiness Platform",
    shortTitle: "FairScreen",
    institute: "Jaidev Education Society's J D College of Engineering and Management",
    location: "Katol Road, Nagpur (An Autonomous Institute, NAAC \"A\" Grade)",
    department: "Department of Information Technology",
    tagline: "Progress Beyond Excellence",
    session: "2026–27 (ODD)",
    modelVersion: "fairscreen-proto-v0.9",
    guide: "Prof. Jeevan Mangulak",
    team: [
      { name: "Piyush Sakhre", roll: "BT250066-IT", initials: "PS" },
      { name: "Princy Kawle", roll: "BT250121-IT", initials: "PK" },
      { name: "Kunal Padole", roll: "BT250117-IT", initials: "KP" },
      { name: "Mehar Nimje", roll: "BT250058-IT", initials: "MN" }
    ],
    architectureLayers: [
      { layer: "USER INTERFACE", items: ["Candidate Portal", "Recruiter Dashboard", "Interview Practice"] },
      { layer: "APPLICATION SERVICES", items: ["Authentication", "Informed Consent", "Role Management", "Secure Upload"] },
      { layer: "RESUME PROCESSING", items: ["Text Extraction", "Cleaning", "Section Detection", "Skill Extraction"] },
      { layer: "MATCHING ENGINE", items: ["Job Criteria Mapping", "Semantic Similarity", "Explainable Score"] },
      { layer: "FAIRNESS & AUDIT", items: ["Sensitive-Data Exclusion", "Aggregate Checks", "Bias Alerts", "Audit Logs"] },
      { layer: "OUTPUT + HUMAN REVIEW", items: ["Candidate Report", "Recruiter Review", "Final Human Decision"] }
    ],
    methodology: [
      { step: "Step 1", title: "Requirement Analysis", desc: "Define user roles, job criteria, privacy needs and fairness goals." },
      { step: "Step 2", title: "Data Preparation", desc: "Use consented, anonymised or synthetic sample resumes; clean and label job-related information." },
      { step: "Step 3", title: "Resume Parsing", desc: "Extract text and identify skills, education, projects and experience." },
      { step: "Step 4", title: "Feature Engineering", desc: "Map candidate evidence to explicit job requirements; exclude irrelevant personal details." },
      { step: "Step 5", title: "Matching", desc: "Calculate a weighted job-fit score and provide evidence for each component." },
      { step: "Step 6", title: "Bias Evaluation", desc: "Compare relevant group-level outcomes only where lawful and ethically justified; document limitations." },
      { step: "Step 7", title: "Interview Readiness", desc: "Generate role-specific practice questions and skill-gap suggestions." }
    ],
    modules: [
      { name: "Module 1 – User & Access Management", activities: "Hashed login, RBAC roles, consent and secure PDF/DOCX upload", week: "Week 1", status: "Completed" },
      { name: "Module 2 – Resume Parsing", activities: "PyMuPDF/python-docx extraction, sections & PII masking", week: "Week 2", status: "Completed" },
      { name: "Module 3 – Job Description Analysis", activities: "Skill extraction, biased-wording check & CRUD", week: "Week 3", status: "Completed" },
      { name: "Module 4 – Matching & Explainability", activities: "TF-IDF cosine + semantic mapping & evidence snippets", week: "Week 4", status: "Completed" },
      { name: "Module 5 – Fairness Audit", activities: "Aggregate DPD, DIR, EOD metrics, alerts & ML baselines", week: "Week 5", status: "Completed" },
      { name: "Module 6 – Interview Readiness", activities: "Skill-gap report, questions & persisted STAR rubric", week: "Week 6", status: "Completed" },
      { name: "Module 7 – Testing & Documentation", activities: "Automated pytest suite, report, ER diagram & Viva guide", week: "Week 7", status: "Completed" }
    ],
    stack: [
      { layer: "Frontend (Dual-Mode SPA)", tech: "HTML5, CSS3, JavaScript (ES6) — auto-connects to Flask API or runs Offline Demo", note: "Implemented" },
      { layer: "Backend REST API", tech: "Python 3.12 with Flask (25+ endpoints, CORS, security headers)", note: "Implemented" },
      { layer: "NLP & Semantic Engine", tech: "TF-IDF + Cosine Similarity + Semantic Synonym Map (spaCy/SBERT upgrade-ready)", note: "Implemented" },
      { layer: "Machine Learning Baselines", tech: "Logistic Regression, SVM & Random Forest (scikit-learn + NumPy fallback)", note: "Implemented" },
      { layer: "Database & Persistence", tech: "SQLite (parameterized queries, audit logs, retention cleanup); PostgreSQL-ready", note: "Implemented" },
      { layer: "Document Processing", tech: "PyMuPDF (pymupdf) & python-docx for real binary PDF/DOCX extraction", note: "Implemented" },
      { layer: "Security & Governance", tech: "Werkzeug password hashing, RBAC tokens, HttpOnly cookies, server-side Blind Mode", note: "Implemented" }
    ],
    references: [
      {
        year: "2025",
        title: "Cracking the AI recruitment code: Striving for transparency in finding the right person–job fit",
        authors: "Chen, A., Han, F., Zhang, X., & Lu, Y.",
        venue: "Information & Management, 62(5), Article 104156",
        doi: "10.1016/j.im.2025.104156",
        finding: "Reports that transparency reduces differences between AI and human perceptions of person–job fit; supports explainable scoring and clear communication."
      },
      {
        year: "2025",
        title: "A multi-stage HR-in-the-loop approach to enhance fairness perceptions of AI selection systems",
        authors: "Yu, S., Xing, L., & Zhao, D.",
        venue: "The International Journal of Human Resource Management, 36(14), 2623–2658",
        doi: "",
        finding: "Emphasises human involvement across stages of AI-supported selection and the importance of fairness perceptions."
      },
      {
        year: "2025",
        title: "ChatGPT is a gender bias echo-chamber in HR recruitment: An NLP analysis and framework to uncover the language roots of bias",
        authors: "Sivakaminathan, S. S., & Musi, E.",
        venue: "AI & SOCIETY",
        doi: "10.1007/s00146-025-02564-8",
        finding: "Studies gendered language and resume screening; warns that AI outputs may echo biased job descriptions and prompts."
      },
      {
        year: "2024",
        title: "Sourcing algorithms: Rethinking fairness in hiring in the era of algorithmic recruitment",
        authors: "International Journal of Selection and Assessment",
        venue: "International Journal of Selection and Assessment",
        doi: "10.1111/ijsa.12499",
        finding: "Examines how sourcing and screening algorithms can reproduce occupational demographic disparities; highlights assessing fairness before applicants enter the pipeline."
      }
    ],
    advantages: [
      "Reduces repetitive manual work by organising resume information.",
      "Uses job-related criteria rather than relying only on exact keyword matches.",
      "Improves transparency through score breakdowns and supporting resume evidence.",
      "Provides fairness checks to help identify possible disparities for review.",
      "Supports candidates with role-specific skill-gap feedback and interview practice.",
      "Maintains human oversight instead of making automatic hiring decisions.",
      "Can be extended for campus placements, internships and entry-level recruitment."
    ],
    limitations: [
      "Resume formats, scanned documents and language differences may affect extraction quality.",
      "Fairness metrics cannot capture every form of discrimination or contextual disadvantage.",
      "Removing names or direct identifiers does not eliminate all proxy bias.",
      "Reliable group-level auditing requires suitable data, lawful processing and careful governance.",
      "Semantic matching may misinterpret unusual career paths or transferable skills.",
      "Interview questions generated by AI may be generic or inaccurate and require review.",
      "The platform is a prototype decision-support tool, not a guarantee of unbiased hiring."
    ],
    ethics: [
      "Collect only information required for the stated recruitment purpose.",
      "Obtain informed consent and explain how resume data will be processed.",
      "Do not rank candidates using protected characteristics or irrelevant personal attributes.",
      "Use anonymised or synthetic data during development wherever possible.",
      "Restrict access by role, protect stored files and define a retention/deletion policy.",
      "Provide a route for human review, correction and appeal of inaccurate extracted information.",
      "Conduct periodic audits; document model versions, criteria and changes."
    ]
  };

  /* Initial Job Descriptions — intentionally include mild biased wording for live JD checker demo */
  const INITIAL_JOBS = [
    {
      id: "jd-sde",
      title: "Junior Software Developer",
      department: "Campus Placement · IT Engineering",
      location: "Nagpur / Hybrid",
      experienceLevel: "0–1 years (Entry-level / Fresher)",
      educationReq: "B.Tech / B.E. in IT, CSE or related field",
      requiredSkills: ["Python", "SQL", "REST API", "Git", "Data Structures", "Unit Testing"],
      preferredSkills: ["Flask", "JavaScript", "Docker", "Agile"],
      description:
        "We are seeking a young energetic rockstar Junior Software Developer to join our engineering team. He will maintain backend services, build REST API endpoints in Python, and write clean SQL queries.\n\nRequired Skills:\n- Strong fundamentals in Python, Data Structures, and SQL\n- Experience building or consuming REST API services\n- Version control using Git and familiarity with Unit Testing\n- Education: B.Tech / B.E. in IT, CSE or related discipline\n\nPreferred Skills:\n- Exposure to Flask or Django, JavaScript, Docker, and Agile workflows\n- Hands-on academic project experience demonstrating problem solving."
    },
    {
      id: "jd-data",
      title: "Data Analyst Intern",
      department: "Analytics & BI Cohort",
      location: "Pune / Remote",
      experienceLevel: "Internship / Final Year Student",
      educationReq: "B.Tech / B.Sc in IT, Data Science or Statistics",
      requiredSkills: ["Python", "SQL", "Pandas", "Statistics", "Data Visualization", "Excel"],
      preferredSkills: ["Power BI", "Machine Learning", "Data Cleaning", "Communication"],
      description:
        "Looking for a detail-oriented Data Analyst Intern and native English speaker who thrives under aggressive deadlines. The candidate will clean datasets, compute descriptive Statistics, and build dashboards.\n\nRequired Skills:\n- Proficiency in Python, Pandas, SQL, and Excel\n- Solid grasp of Statistics and Data Visualization principles\n- Degree track: B.Tech / B.Sc in IT, Data Science or Statistics\n\nPreferred Skills:\n- Hands-on projects using Power BI or Tableau, Data Cleaning pipelines, and introductory Machine Learning\n- Clear stakeholder Communication."
    },
    {
      id: "jd-fullstack",
      title: "Full Stack Trainee",
      department: "Web Platform Engineering",
      location: "Nagpur / On-site",
      experienceLevel: "0–1 years (Graduate Trainee)",
      educationReq: "B.Tech / MCA / BCA in Computer Science or IT",
      requiredSkills: ["HTML", "CSS", "JavaScript", "React", "REST API", "SQL"],
      preferredSkills: ["Node.js", "Python", "Git", "Responsive Design"],
      description:
        "We need a coding ninja and digital native to help design and deliver responsive web portals. Work with senior mentors on frontend components and backend API integrations.\n\nRequired Skills:\n- Strong foundation in HTML, CSS, JavaScript, and React\n- Understanding of REST API integration and relational SQL databases\n- Education: B.Tech / MCA / BCA in IT or Computer Science\n\nPreferred Skills:\n- Familiarity with Node.js or Python (Flask), Git collaboration, and Responsive Design accessibility."
    }
  ];

  /* Realistic sample resumes for candidate portal upload/demo */
  const SAMPLE_RESUMES = [
    {
      id: "sample-strong",
      label: "Sample 1: Backend Project Profile (Contains Direct Identifiers)",
      fileName: "aarav_deshmukh_resume_2026.txt",
      text: `Name: Aarav Deshmukh
Email: aarav.deshmukh26@example.com
Phone: +91 98234 55102
Gender: Male (he/him) | Age: 21 | DOB: 14/05/2005
Address: 42 Dharampeth, Nagpur, Maharashtra 440010
LinkedIn: linkedin.com/in/aarav-deshmukh-photo

EDUCATION
B.Tech in Information Technology, J D College of Engineering and Management, Nagpur (Expected 2026) — CGPA: 8.6/10
Higher Secondary (HSC), Maharashtra State Board — 89%

SKILLS
Python, SQL, PostgreSQL, REST API, Git, GitHub, Data Structures, Algorithms, Flask, HTML, CSS, JavaScript, Agile, Unit Testing (pytest)

PROJECTS
Student Placement Portal (Flask & PostgreSQL)
- Built REST API endpoints in Python Flask for resume upload, role-based access, and query filtering with SQL joins.
- Wrote automated Unit Testing suites using pytest covering 85% of backend routes; managed branches with Git.

Library Issue Tracker (DSA Mini-Project)
- Implemented search, trie autocomplete, and priority queue waitlists using core Data Structures in Python.

EXPERIENCE
Software Engineering Intern, Vidarbha Tech Labs (May 2025 – Jul 2025)
- Developed JSON API integration modules in Python and optimized SQL reporting queries, reducing load time by 34%.
- Collaborated in 2-week Agile sprints and participated in code reviews via Git.`
    },
    {
      id: "sample-transferable",
      label: "Sample 2: Semantic / Transferable Skills Profile (Non-exact wording)",
      fileName: "sneha_patil_cv_2026.txt",
      text: `Sneha Patil
sneha.patil.it@example.edu | +91 97654 22018
Pronouns: she/her | Marital Status: Single
City: Amravati, Maharashtra | Girls Hostel Block B
Photo: profile_photo_attached.jpg

EDUCATION
Bachelor of Technology in Computer Science & IT, Graduation 2026 — CGPA: 8.9/10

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
Student Teaching Assistant — Data Structures & Algorithms Lab (Aug 2025 – Dec 2025)
- Mentored 45 junior students in Python problem solving, complexity analysis, and debugging relational database queries.`
    },
    {
      id: "sample-data",
      label: "Sample 3: Data Analytics & Gap Demo Profile",
      fileName: "rohan_kulkarni_data_2026.txt",
      text: `Rohan Kulkarni
Email: rohan.k@example.com | Mobile: 9123456780
DOB: 02-11-2004 (Age 22) | Male

EDUCATION
B.Tech in Information Technology (2026) — CGPA: 7.8/10

SKILLS
Python, SQL, Excel, Power BI, Data Cleaning, Descriptive Statistics, Data Visualization, Communication

PROJECTS
Retail Sales Exploratory Analysis
- Cleaned 40,000 transaction rows using Python and Excel; designed interactive Power BI dashboards showing monthly trends.
- Applied descriptive Statistics (mean, variance, correlation) to highlight seasonal stockout patterns.

Campus Attendance Tracker
- Built a simple SQL query report for faculty attendance summaries and presented findings clearly.

EXPERIENCE
Data Intern (Virtual Program), Analytics Hub (Jan 2026 – Feb 2026)
- Performed Data Cleaning on CSV datasets and produced weekly KPI charts for mentor review.`
    }
  ];

  /* Synthetic cohort of 6 anonymized candidates for the Recruiter Dashboard & Fairness Audit.
     Audit groups (Group A / Group B / Group C) are purely synthetic labels for demoing
     aggregate Demographic Parity Difference, Disparate Impact Ratio, and Equal Opportunity Difference. */
  const INITIAL_CANDIDATES = [
    {
      id: "CAND-1041",
      maskedDisplayName: "Candidate A-1041",
      realName: "Aarav Deshmukh (Synthetic)",
      realEmail: "aarav.d@synthetic.demo",
      auditGroup: "Group A",
      qualifiedBenchmark: true,
      consentGranted: true,
      consentTimestamp: "2026-12-20T09:14:00Z",
      proxyFlags: ["Graduation year (2026) may imply age", "City/college tier mention masked"],
      rawText: SAMPLE_RESUMES[0].text,
      humanDecision: "Pending Review",
      overrideNote: "",
      reviewedAt: null,
      identityRevealed: false,
      appeals: []
    },
    {
      id: "CAND-1042",
      maskedDisplayName: "Candidate B-1042",
      realName: "Sneha Patil (Synthetic)",
      realEmail: "sneha.p@synthetic.demo",
      auditGroup: "Group B",
      qualifiedBenchmark: true,
      consentGranted: true,
      consentTimestamp: "2026-12-20T11:02:00Z",
      proxyFlags: ["Society name 'Women in Tech' may proxy gender", "Hostel wording masked"],
      rawText: SAMPLE_RESUMES[1].text,
      humanDecision: "Pending Review",
      overrideNote: "",
      reviewedAt: null,
      identityRevealed: false,
      appeals: [
        {
          id: "APL-301",
          section: "Skills",
          message: "My resume lists 'RESTful web services' and 'automated testing' which were equivalent to REST API and Unit Testing.",
          status: "Open",
          submittedAt: "2026-12-21T14:22:00Z"
        }
      ]
    },
    {
      id: "CAND-1043",
      maskedDisplayName: "Candidate C-1043",
      realName: "Karan Verma (Synthetic)",
      realEmail: "karan.v@synthetic.demo",
      auditGroup: "Group A",
      qualifiedBenchmark: true,
      consentGranted: true,
      consentTimestamp: "2026-12-21T08:45:00Z",
      proxyFlags: ["Explicit pronoun (he/him) stripped"],
      rawText: `Karan Verma
karan.verma@synthetic.demo | +91 90111 22334
Pronouns: he/him | Age: 22

EDUCATION
B.E. in Computer Engineering (2026) — CGPA: 8.1/10

SKILLS
Python, SQL, REST API, Git, Data Structures, Unit Testing, Docker, JavaScript, Agile

PROJECTS
API Health Monitor
- Engineered a Python REST API monitor using SQL logging and Docker containerization with Git CI checks.
- Implemented Unit Testing and basic alerting scripts.

EXPERIENCE
Backend Trainee, CloudCore Solutions (Jun 2025 – Aug 2025)
- Contributed to Python backend endpoints and refactored slow SQL queries inside an Agile squad.`,
      humanDecision: "Shortlisted",
      overrideNote: "Strong alignment with core backend & testing requirements.",
      reviewedAt: "2026-12-22T10:12:00Z",
      identityRevealed: false,
      appeals: []
    },
    {
      id: "CAND-1044",
      maskedDisplayName: "Candidate B-1044",
      realName: "Meera Joshi (Synthetic)",
      realEmail: "meera.j@synthetic.demo",
      auditGroup: "Group B",
      qualifiedBenchmark: true,
      consentGranted: true,
      consentTimestamp: "2026-12-21T15:30:00Z",
      proxyFlags: ["Career break phrasing requires human context", "Pronoun (she/her) stripped"],
      rawText: `Meera Joshi
meera.joshi@synthetic.demo | +91 98888 44112
Gender: Female (she/her) | DOB: 09/03/2003

EDUCATION
B.Tech in Information Technology (2025) — CGPA: 8.4/10

SKILLS
Python programming, relational databases, MySQL, Django, RESTful web services, GitHub, Algorithms, Automated Testing, JS, Responsive UI

PROJECTS
Clinic Appointment Backend
- Created RESTful web services using Python programming and Django connected to relational databases (MySQL).
- Applied Automated Testing workflows and documented Algorithms used for slot scheduling.

EXPERIENCE
Freelance Web Developer (2025 – Present, 6 months part-time following family care break)
- Delivered JS frontend screens and backend APIs for two local small businesses; tracked issues on GitHub.`,
      humanDecision: "Pending Review",
      overrideNote: "",
      reviewedAt: null,
      identityRevealed: false,
      appeals: []
    },
    {
      id: "CAND-1045",
      maskedDisplayName: "Candidate C-1045",
      realName: "Rohan Kulkarni (Synthetic)",
      realEmail: "rohan.k@synthetic.demo",
      auditGroup: "Group C",
      qualifiedBenchmark: false,
      consentGranted: true,
      consentTimestamp: "2026-12-22T09:05:00Z",
      proxyFlags: ["Age & DOB stripped"],
      rawText: SAMPLE_RESUMES[2].text,
      humanDecision: "Pending Review",
      overrideNote: "",
      reviewedAt: null,
      identityRevealed: false,
      appeals: []
    },
    {
      id: "CAND-1046",
      maskedDisplayName: "Candidate C-1046",
      realName: "Neha Sawant (Synthetic)",
      realEmail: "neha.s@synthetic.demo",
      auditGroup: "Group C",
      qualifiedBenchmark: true,
      consentGranted: true,
      consentTimestamp: "2026-12-22T12:18:00Z",
      proxyFlags: ["Disability accommodation note stripped from scoring input", "Graduation year (2026)"],
      rawText: `Neha Sawant
neha.sawant@synthetic.demo | +91 97777 65432
Note: Prefers screen-reader accessible interview link (disability accommodation).

EDUCATION
B.Tech in Computer Science & Engineering (2026) — CGPA: 8.7/10

SKILLS
Python, SQL, PostgreSQL, REST API, Git, Data Structures, React, HTML, CSS, JavaScript, Accessibility

PROJECTS
Accessible Notes & Study API
- Designed REST API backend in Python connected to PostgreSQL SQL schemas with clean Git commit history.
- Built keyboard-accessible React, HTML, CSS, and JavaScript frontend views.

EXPERIENCE
Web Engineering Intern, CivicApps Studio (Jun 2025 – Aug 2025)
- Built Data Structures utilities and automated API smoke checks; collaborated across accessibility reviews.`,
      humanDecision: "Pending Review",
      overrideNote: "",
      reviewedAt: null,
      identityRevealed: false,
      appeals: []
    }
  ];

  /* Interview Question Bank keyed by skill & category */
  const QUESTION_BANK = [
    {
      id: "q-py-1",
      category: "Technical",
      difficulty: "Foundational",
      skills: ["Python"],
      prompt: "Explain the difference between a list, tuple, and dictionary in Python. When would you pick one over another in a backend API?",
      keyPoints: ["mutable", "immutable", "hash", "lookup", "O(1)", "json", "key", "value"],
      rubricHint: "Mention mutability, time complexity (O(1) dict lookup), memory/hashability, and a real API payload/cache use case."
    },
    {
      id: "q-sql-1",
      category: "Technical",
      difficulty: "Intermediate",
      skills: ["SQL"],
      prompt: "How would you design tables and write a query to list candidates who applied to a job role and have matching skills without duplicates?",
      keyPoints: ["join", "distinct", "primary key", "foreign key", "index", "normalize", "group by"],
      rubricHint: "Cover table normalization (PK/FK), INNER/LEFT JOIN, DISTINCT or GROUP BY to prevent duplicates, and indexing for scale."
    },
    {
      id: "q-api-1",
      category: "Skill-Gap",
      difficulty: "Foundational",
      skills: ["REST API", "Flask"],
      prompt: "What makes an API RESTful? Walk through designing GET, POST, and PATCH endpoints for a resume screening resource with proper status codes.",
      keyPoints: ["stateless", "http", "200", "201", "400", "404", "json", "resource", "auth", "idempotent"],
      rubricHint: "Include statelessness, resource-based URLs, HTTP verbs & status codes (200/201/400/404), validation, and auth."
    },
    {
      id: "q-test-1",
      category: "Skill-Gap",
      difficulty: "Intermediate",
      skills: ["Unit Testing"],
      prompt: "How would you write unit tests for a resume identifier-masking function to ensure emails, phone numbers, and edge cases are reliably redacted?",
      keyPoints: ["pytest", "unittest", "edge case", "assert", "mock", "regex", "regression", "coverage"],
      rubricHint: "Discuss positive/negative cases, boundary/edge formats (international phones, missing fields), assertions, and regression tests."
    },
    {
      id: "q-dsa-1",
      category: "Technical",
      difficulty: "Intermediate",
      skills: ["Data Structures"],
      prompt: "Suppose you must match 5,000 resumes against 50 required skills quickly. Which data structure gives faster lookups than nested loops, and why?",
      keyPoints: ["set", "hash", "O(1)", "O(n)", "time complexity", "dictionary", "index"],
      rubricHint: "Contrast nested O(n*m) loops with hash sets / inverted indices achieving near O(1) lookup per skill term."
    },
    {
      id: "q-git-1",
      category: "Skill-Gap",
      difficulty: "Foundational",
      skills: ["Git"],
      prompt: "Explain your branching and pull-request workflow when two team members edit the same file on Git and hit a merge conflict.",
      keyPoints: ["branch", "pull request", "conflict", "commit", "review", "merge", "test", "main"],
      rubricHint: "Describe feature branches, pull requests, code reviews, resolving conflict markers locally, and re-running tests before merging."
    },
    {
      id: "q-docker-1",
      category: "Skill-Gap",
      difficulty: "Foundational",
      skills: ["Docker"],
      prompt: "Why do engineering teams package a Python backend inside a Docker container instead of saying 'it works on my machine'?",
      keyPoints: ["image", "container", "reproducible", "dependency", "environment", "dockerfile", "isolation", "deploy"],
      rubricHint: "Cover consistent runtime/dependencies, Dockerfile, isolation, lightweight images vs VMs, and smooth deployment."
    },
    {
      id: "q-stats-1",
      category: "Skill-Gap",
      difficulty: "Intermediate",
      skills: ["Statistics", "Pandas", "Data Visualization"],
      prompt: "How do you identify skewed distributions, missing values, and misleading averages when presenting hiring or placement metrics?",
      keyPoints: ["median", "mean", "outlier", "missing", "null", "histogram", "boxplot", "variance", "sample"],
      rubricHint: "Contrast mean vs median under outliers, check sample sizes, explain missing-value handling, and pick appropriate charts."
    },
    {
      id: "q-react-1",
      category: "Technical",
      difficulty: "Intermediate",
      skills: ["React", "JavaScript", "HTML", "CSS"],
      prompt: "How do you structure state, loading states, and accessible form controls (labels, keyboard focus) in a React upload interface?",
      keyPoints: ["state", "props", "aria", "label", "keyboard", "error", "loading", "component", "effect"],
      rubricHint: "Talk about controlled components, clear validation/loading feedback, semantic HTML labels, and keyboard navigation."
    },
    {
      id: "q-proj-1",
      category: "Project",
      difficulty: "Intermediate",
      skills: ["Python", "SQL", "REST API", "Flask", "React"],
      prompt: "Pick one technical project from your resume: what problem did it solve, what architectural trade-off did you make, and what was the measurable result?",
      keyPoints: ["problem", "built", "designed", "trade-off", "result", "improved", "tested", "reduced", "%"],
      rubricHint: "Use STAR: concise Situation/Task, specific Actions & tech choices, trade-offs weighed, and measurable outcome."
    },
    {
      id: "q-beh-1",
      category: "Behavioral",
      difficulty: "Foundational",
      skills: ["Communication", "Agile"],
      prompt: "Tell me about a time an automated tool or teammate's assumption looked unfair or incorrect. How did you verify it and communicate the fix respectfully?",
      keyPoints: ["situation", "task", "action", "result", "data", "verified", "discussed", "team", "learned"],
      rubricHint: "Frame objectively using STAR: focus on evidence, constructive collaboration, and concrete process improvement."
    }
  ];

  const INITIAL_AUDIT_LOGS = [
    {
      id: "LOG-9001",
      timestamp: "2026-12-20T09:15:00Z",
      actor: "System",
      role: "Consent Engine",
      action: "Model Initialized",
      target: "fairscreen-proto-v0.9",
      details: "Loaded synthetic campus placement demo dataset (6 anonymized profiles, 3 job descriptions). Protected traits excluded from ranking."
    },
    {
      id: "LOG-9002",
      timestamp: "2026-12-21T14:22:00Z",
      actor: "CAND-1042",
      role: "Candidate",
      action: "Appeal Submitted",
      target: "CAND-1042 · Skills",
      details: "Candidate requested review of semantic mapping for 'RESTful web services' and 'automated testing'."
    },
    {
      id: "LOG-9003",
      timestamp: "2026-12-22T10:12:00Z",
      actor: "HR Reviewer",
      role: "Recruiter",
      action: "Human Decision Recorded",
      target: "CAND-1043",
      details: "Marked Shortlisted. Note: Strong alignment with core backend & testing requirements."
    }
  ];

  global.FairScreenData = {
    PROJECT_INFO,
    INITIAL_JOBS,
    SAMPLE_RESUMES,
    INITIAL_CANDIDATES,
    QUESTION_BANK,
    INITIAL_AUDIT_LOGS
  };
})(window);
