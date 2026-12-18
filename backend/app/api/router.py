from fastapi import APIRouter

from app.api.routes.auth import router as auth_router
from app.api.routes.inquiries import router as inquiries_router
from app.api.routes.currency import router as currency_router
from app.api.routes.projects import router as projects_router
from app.api.routes.certificates import router as certificates_router

api_router = APIRouter()
api_router.include_router(auth_router)
api_router.include_router(inquiries_router)
api_router.include_router(currency_router)
api_router.include_router(projects_router)
api_router.include_router(certificates_router)

from app.api.routes.resume import router as resume_router
api_router.include_router(resume_router)


from app.api.routes.media import router as media_router
api_router.include_router(media_router)

from app.api.routes.internships import router as internships_router
api_router.include_router(internships_router)
