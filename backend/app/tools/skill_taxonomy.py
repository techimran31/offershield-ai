SKILL_TAXONOMY: dict[str, list[str]] = {
    "Languages": [
        "JavaScript", "TypeScript", "Python", "Java", "Go", "Rust", "C++", "C#",
        "SQL", "HTML", "CSS", "Ruby", "PHP", "Swift", "Kotlin", "Scala", "R", "Bash",
    ],
    "Frameworks": [
        "React", "Next.js", "Vue.js", "Angular", "Node.js", "Express", "FastAPI", "Django",
        "Flask", "Spring Boot", "GraphQL", "REST API", "Tailwind CSS", "Redux", "NestJS",
        "LangChain", "LangGraph", "PyTorch", "TensorFlow", "Scikit-learn", "Pandas", "NumPy", "Hugging Face",
    ],
    "Cloud & DevOps": [
        "AWS", "Azure", "GCP", "Docker", "Kubernetes", "Terraform", "CI/CD",
        "GitHub Actions", "Jenkins", "Linux", "Nginx", "Serverless", "Lambda",
        "Prometheus", "Grafana", "Datadog", "Helm", "Ansible", "Vercel", "Cloudflare",
    ],
    "Data & AI": [
        "PostgreSQL", "MySQL", "MongoDB", "Redis", "SQLite", "Elasticsearch", "Snowflake",
        "BigQuery", "Apache Kafka", "Airflow", "dbt", "Vector DB", "Pinecone", "pgvector",
        "RAG", "LLM", "NLP", "Computer Vision", "Machine Learning", "Deep Learning",
        "MLOps", "OpenAI API", "Prompt Engineering", "Fine-tuning", "SQL Optimization",
        "Data Modeling", "ETL", "Spark",
    ],
    "Architecture & Practices": [
        "System Design", "Microservices", "Distributed Systems", "Event-Driven Architecture",
        "Testing", "Jest", "Vitest", "Playwright", "Cypress", "Pytest", "TDD", "Agile",
        "Scrum", "Git", "Security", "OAuth", "JWT", "Observability",
        "Performance Optimization", "Accessibility", "WebSockets", "gRPC",
    ],
    "Product & Soft Skills": [
        "Leadership", "Mentoring", "Technical Writing", "Cross-functional Collaboration",
        "Stakeholder Management", "Product Thinking", "Communication", "Problem Solving", "Code Review",
    ],
}

ROLE_BENCHMARKS: dict[str, dict[str, list[str]]] = {
    "Full-Stack Engineer": {
        "critical": ["TypeScript", "React", "Node.js", "SQL", "REST API", "Git", "Testing", "Docker"],
        "recommended": ["Next.js", "PostgreSQL", "Redis", "CI/CD", "AWS", "System Design", "GraphQL", "Tailwind CSS"],
        "bonus": ["Kubernetes", "Terraform", "Observability", "WebSockets", "Playwright", "OAuth"],
    },
    "AI / ML Engineer": {
        "critical": ["Python", "PyTorch", "Machine Learning", "LLM", "RAG", "SQL", "Docker", "Git"],
        "recommended": ["FastAPI", "Vector DB", "LangChain", "Hugging Face", "MLOps", "AWS", "Prompt Engineering"],
        "bonus": ["Kubernetes", "Fine-tuning", "Redis", "TypeScript", "Prometheus", "Terraform"],
    },
    "Backend Engineer": {
        "critical": ["Node.js", "Python", "SQL", "PostgreSQL", "REST API", "Docker", "System Design", "Git"],
        "recommended": ["Redis", "Apache Kafka", "Go", "Microservices", "CI/CD", "AWS", "Testing", "Observability"],
        "bonus": ["Kubernetes", "gRPC", "Terraform", "GraphQL", "Event-Driven Architecture", "Security"],
    },
    "Frontend Engineer": {
        "critical": ["TypeScript", "React", "JavaScript", "HTML", "CSS", "Tailwind CSS", "REST API", "Git"],
        "recommended": ["Next.js", "Testing", "Playwright", "Performance Optimization", "Accessibility", "Redux"],
        "bonus": ["GraphQL", "CI/CD", "WebSockets", "Docker", "System Design"],
    },
    "Data Engineer": {
        "critical": ["Python", "SQL", "PostgreSQL", "ETL", "Data Modeling", "Airflow", "Docker", "Git"],
        "recommended": ["Snowflake", "dbt", "Apache Kafka", "Spark", "AWS", "CI/CD", "BigQuery", "Testing"],
        "bonus": ["Terraform", "Kubernetes", "Redis", "Observability", "Machine Learning"],
    },
    "DevOps / Platform Engineer": {
        "critical": ["Docker", "Kubernetes", "Linux", "CI/CD", "Terraform", "AWS", "Git", "Bash"],
        "recommended": ["GitHub Actions", "Prometheus", "Grafana", "Helm", "Security", "Python", "Observability"],
        "bonus": ["Go", "GCP", "Azure", "Serverless", "Datadog", "Ansible"],
    },
}

SKILL_ALIASES = {
    "ts": "TypeScript", "js": "JavaScript", "nodejs": "Node.js", "reactjs": "React",
    "nextjs": "Next.js", "postgres": "PostgreSQL", "k8s": "Kubernetes", "golang": "Go",
    "rest apis": "REST API", "restful": "REST API", "sklearn": "Scikit-learn",
    "llms": "LLM", "large language models": "LLM", "vector database": "Vector DB",
    "amazon web services": "AWS", "google cloud": "GCP", "tailwind": "Tailwind CSS",
    "unit testing": "Testing", "automated testing": "Testing", "oauth2": "OAuth", "cicd": "CI/CD",
}
