import logging
import re
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import quote

from fastapi import (
    APIRouter,
    Depends,
    File,
    HTTPException,
    UploadFile,
    Response,
    status,
)
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.core.cloudinary_storage import (
    delete_authenticated_document,
    download_authenticated_document,
    is_cloudinary_reference,
    upload_authenticated_document,
)
from app.core.security import get_current_admin
from app.core.storage import get_stored_media_path
from app.database import get_db
from app.models.resume import Resume


logger = logging.getLogger(__name__)

router = APIRouter(prefix="/resume", tags=["Resume"])

MAX_FILE_SIZE = 10 * 1024 * 1024
PDF_SIGNATURE = b"%PDF-"


def get_stored_file_path(relative_path: str | None):
    return get_stored_media_path(relative_path)


def remove_stored_file(file_path: str | None) -> None:
    if not file_path:
        return

    if is_cloudinary_reference(file_path):
        delete_authenticated_document(file_path)
        return

    target = get_stored_file_path(file_path)

    if target and target.is_file():
        target.unlink(missing_ok=True)


def cleanup_stored_file_safely(file_path: str | None) -> None:
    if not file_path:
        return

    try:
        remove_stored_file(file_path)
    except Exception:
        logger.exception(
            "Resume file cleanup failed after database commit."
        )


def get_resume_file_response(resume: Resume, download: bool):
    headers = {
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "no-store",
    }

    if download:
        encoded_filename = quote(resume.file_name, safe="")
        headers["Content-Disposition"] = (
            f"attachment; filename*=UTF-8''{encoded_filename}"
        )
    else:
        headers["Content-Disposition"] = "inline"

    if is_cloudinary_reference(resume.file_path):
        content = download_authenticated_document(resume.file_path)

        return Response(
            content=content,
            media_type=resume.content_type or "application/pdf",
            headers=headers,
        )

    file_path = get_stored_file_path(resume.file_path)

    if not file_path or not file_path.is_file():
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Resume file not found.",
        )

    return FileResponse(
        path=file_path,
        media_type=resume.content_type or "application/pdf",
        filename=resume.file_name if download else None,
        headers=headers,
    )


def get_current_resume(db: Session):
    return db.get(Resume, 1)


# PUBLIC: Resume availability metadata.
@router.get("")
def get_public_resume_metadata(db: Session = Depends(get_db)):
    resume = get_current_resume(db)

    if resume is None:
        return {"available": False}

    return {
        "available": True,
        "file_name": resume.file_name,
        "download_url": "/api/v1/resume/download",
        "updated_at": resume.updated_at.isoformat() if resume.updated_at else None,
    }


# ADMIN: Current resume metadata.
@router.get(
    "/admin",
    dependencies=[Depends(get_current_admin)],
)
def get_admin_resume_metadata(db: Session = Depends(get_db)):
    resume = get_current_resume(db)

    if resume is None:
        return {"available": False}

    return {
        "available": True,
        "file_name": resume.file_name,
        "file_size": resume.file_size,
        "content_type": resume.content_type,
        "updated_at": resume.updated_at.isoformat() if resume.updated_at else None,
    }


# ADMIN: Upload or replace the current resume.
@router.post(
    "/admin/upload",
    dependencies=[Depends(get_current_admin)],
)
async def upload_resume(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
):
    original_name = Path(file.filename or "resume.pdf").name
    original_name = re.sub(
        r"[\x00-\x1f\x7f\"\\]",
        "_",
        original_name,
    )[:255]

    if not original_name.lower().endswith(".pdf"):
        raise HTTPException(
            status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
            detail="Only PDF files are supported.",
        )

    content = await file.read(MAX_FILE_SIZE + 1)

    if not content:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="The uploaded file is empty.",
        )

    if len(content) > MAX_FILE_SIZE:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail="Resume size must not exceed 10 MB.",
        )

    if not content.startswith(PDF_SIGNATURE):
        raise HTTPException(
            status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
            detail="The uploaded file is not a valid PDF.",
        )

    resume = get_current_resume(db)
    old_path = resume.file_path if resume else None
    new_reference = None

    try:
        new_reference = upload_authenticated_document(
            data=content,
            category="resume",
            filename=original_name,
        )

        if resume is None:
            resume = Resume(
                id=1,
                file_path=new_reference,
                file_name=original_name,
                file_size=len(content),
                content_type="application/pdf",
            )
            db.add(resume)
        else:
            resume.file_path = new_reference
            resume.file_name = original_name
            resume.file_size = len(content)
            resume.content_type = "application/pdf"
            resume.updated_at = datetime.now(timezone.utc)

        db.commit()
        db.refresh(resume)

    except Exception:
        db.rollback()

        if new_reference:
            try:
                delete_authenticated_document(new_reference)
            except Exception:
                logger.exception(
                    "New resume Cloudinary upload cleanup failed."
                )

        raise

    if old_path and old_path != new_reference:
        cleanup_stored_file_safely(old_path)

    return {
        "available": True,
        "file_name": resume.file_name,
        "file_size": resume.file_size,
        "content_type": resume.content_type,
        "updated_at": resume.updated_at.isoformat() if resume.updated_at else None,
    }


# ADMIN: Preview the current resume.
@router.get(
    "/admin/file",
    dependencies=[Depends(get_current_admin)],
)
def preview_admin_resume(db: Session = Depends(get_db)):
    resume = get_current_resume(db)

    if resume is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No resume has been uploaded.",
        )

    return get_resume_file_response(resume, download=False)


# ADMIN: Remove the current resume.
@router.delete(
    "/admin/file",
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Depends(get_current_admin)],
)
def delete_resume(db: Session = Depends(get_db)):
    resume = get_current_resume(db)

    if resume is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No resume has been uploaded.",
        )

    old_path = resume.file_path
    db.delete(resume)
    db.commit()

    cleanup_stored_file_safely(old_path)

    return Response(status_code=status.HTTP_204_NO_CONTENT)


# PUBLIC: Download current resume.
@router.get("/download")
def download_public_resume(db: Session = Depends(get_db)):
    resume = get_current_resume(db)

    if resume is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Resume is not available.",
        )

    return get_resume_file_response(resume, download=True)
