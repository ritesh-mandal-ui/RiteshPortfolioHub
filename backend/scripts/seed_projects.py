from sqlalchemy import select

from app.database import SessionLocal
from app.models.project import Project


PROJECTS = [
    {
        "slug": "snappresence",
        "title": "SnapPresence AI",
        "category": "AI / ML",
        "status": "In Progress",
        "tagline": "AI-powered face and voice attendance system",
        "description": "An intelligent attendance application combining facial recognition and voice verification for a faster attendance workflow.",
        "overview": "SnapPresence AI is an attendance management application designed to simplify attendance using computer vision and voice-based verification. It combines face embeddings, recognition and attendance records in one workflow.",
        "problem": "Traditional attendance processes can be time-consuming and difficult to manage. Manual verification also creates opportunities for inaccurate or duplicate attendance records.",
        "solution": "The application uses facial recognition and voice verification to support identity verification, with attendance records managed through a connected backend.",
        "features": [
            "AI-based facial recognition",
            "Voice-based verification",
            "Face embedding generation",
            "Attendance record management",
            "Duplicate attendance prevention",
            "Supabase integration",
        ],
        "workflow": [
            "User enrollment",
            "Face and voice data processing",
            "Identity verification",
            "Attendance validation",
            "Attendance record storage",
        ],
        "technologies": [
            "Python",
            "Streamlit",
            "OpenCV",
            "Deep Learning",
            "Face Embeddings",
            "Faster-Whisper",
            "Supabase",
        ],
        "github_url": "https://github.com/ritesh-mandal-ui/SnapPresence",
        "featured": True,
        "is_published": True,
        "display_order": 1,
    },
    {
        "slug": "campuspulse",
        "title": "CampusPulse",
        "category": "Full Stack",
        "status": "In Progress",
        "tagline": "Placement management and analytics platform",
        "description": "A centralized platform for managing student placement activities, company information, applications and placement insights.",
        "overview": "CampusPulse is a placement management platform designed to organize placement-related information and provide useful insights into student placement activities.",
        "problem": "Placement information can become scattered across spreadsheets, documents and disconnected records, making it difficult to track applications and understand placement progress.",
        "solution": "CampusPulse brings student, company, job application and interview information into a centralized management platform with analytics capabilities.",
        "features": [
            "Student information management",
            "Company and recruitment records",
            "Job application tracking",
            "Interview management",
            "Placement analytics",
            "Database-backed information management",
        ],
        "workflow": [
            "Student and company data management",
            "Job and opportunity records",
            "Application tracking",
            "Interview progress management",
            "Placement insights and analytics",
        ],
        "technologies": [
            "Python",
            "Flask",
            "PostgreSQL",
            "SQL",
            "Power BI",
            "JavaScript",
        ],
        "github_url": "https://github.com/ritesh-mandal-ui/CampusPulse",
        "featured": True,
        "is_published": True,
        "display_order": 2,
    },
    {
        "slug": "railsage",
        "title": "RailSageAI",
        "category": "AI / ML",
        "status": "In Progress",
        "tagline": "Intelligent railway maintenance and predictive analytics",
        "description": "An AI-driven railway maintenance platform combining predictive analytics, machine learning and document intelligence.",
        "overview": "RailSageAI explores how machine learning, predictive analytics and retrieval-augmented generation can support railway maintenance workflows and technical document understanding.",
        "problem": "Railway maintenance involves technical documentation and operational information that can be difficult to search, interpret and connect with maintenance decisions.",
        "solution": "The platform combines document processing, semantic retrieval and AI-assisted question answering with a foundation for predictive maintenance analytics.",
        "features": [
            "Technical document processing",
            "PDF and DOCX ingestion",
            "Semantic document search",
            "Retrieval-augmented generation",
            "Source-grounded AI answers",
            "Predictive maintenance analytics foundation",
        ],
        "workflow": [
            "Technical document upload",
            "Document text extraction",
            "Text chunking and embedding generation",
            "Vector database indexing",
            "Semantic retrieval",
            "Context-grounded AI response",
        ],
        "technologies": [
            "Python",
            "FastAPI",
            "PyTorch",
            "PostgreSQL",
            "Qdrant",
            "FastEmbed",
            "RAG",
        ],
        "github_url": "https://github.com/ritesh-mandal-ui/RailSageAI",
        "featured": True,
        "is_published": True,
        "display_order": 3,
    },
]


def seed_projects():
    db = SessionLocal()
    inserted = 0
    skipped = 0

    try:
        for project_data in PROJECTS:
            existing = db.scalar(
                select(Project).where(Project.slug == project_data["slug"])
            )

            if existing:
                print(f"SKIPPED (already exists): {project_data['title']}")
                skipped += 1
                continue

            db.add(Project(**project_data))
            print(f"QUEUED: {project_data['title']}")
            inserted += 1

        db.commit()

        print("\nMigration completed.")
        print(f"Inserted: {inserted}")
        print(f"Skipped: {skipped}")

    except Exception:
        db.rollback()
        raise
    finally:
        db.close()


if __name__ == "__main__":
    seed_projects()
