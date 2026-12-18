from datetime import datetime, timezone
import logging
from pathlib import Path
from uuid import uuid4

from fastapi import APIRouter, Depends, File, HTTPException, Response, UploadFile, status
from fastapi.responses import FileResponse
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.security import get_current_admin
from app.core.storage import get_media_directory, get_stored_media_path
from app.core.cloudinary_storage import (
    is_cloudinary_reference,
    upload_authenticated_document,
    download_authenticated_document,
    delete_authenticated_document,
)
from app.database import get_db
from app.models.internship import Internship
from app.schemas.internship import (
    InternshipCreate,
    InternshipResponse,
    InternshipUpdate,
)


logger = logging.getLogger(__name__)


router = APIRouter(prefix="/internships", tags=["Internships"])

STORAGE_ROOT = get_media_directory("internships")
MAX_FILE_SIZE = 10 * 1024 * 1024

ALLOWED_TYPES = {
    "application/pdf": ".pdf",
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
}


def detect_file_type(content: bytes) -> str | None:
    if content.startswith(b"%PDF-"):
        return "application/pdf"
    if content.startswith(b"\xff\xd8\xff"):
        return "image/jpeg"
    if content.startswith(b"\x89PNG\r\n\x1a\n"):
        return "image/png"
    if (
        len(content) >= 12
        and content[:4] == b"RIFF"
        and content[8:12] == b"WEBP"
    ):
        return "image/webp"
    return None


def get_stored_file_path(file_path: str | None) -> Path | None:
    if not file_path:
        return None

    # Preferred format: portable relative media path.
    target = get_stored_media_path(file_path)
    if target:
        return target

    # Backward compatibility for existing local Windows records.
    legacy_target = Path(file_path).resolve()
    if legacy_target.is_relative_to(STORAGE_ROOT.resolve()):
        return legacy_target

    return None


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
            "Internship file cleanup failed after database commit."
        )

def get_internship_or_404(db: Session, internship_id: int) -> Internship:
    internship = db.get(Internship, internship_id)

    if internship is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Internship not found.",
        )

    return internship


def validate_internship_dates(start_date, end_date):
    if end_date and end_date < start_date:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="End date cannot be earlier than start date.",
        )


# ADMIN: List all internships, including unpublished records.
@router.get(
    "/admin/list",
    response_model=list[InternshipResponse],
    dependencies=[Depends(get_current_admin)],
)
def list_all_internships(db: Session = Depends(get_db)):
    statement = select(Internship).order_by(
        Internship.display_order.asc(),
        Internship.start_date.desc(),
        Internship.created_at.desc(),
    )
    return db.execute(statement).scalars().all()


# ADMIN: Create an internship.
@router.post(
    "",
    response_model=InternshipResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(get_current_admin)],
)
def create_internship(
    payload: InternshipCreate,
    db: Session = Depends(get_db),
):
    internship = Internship(**payload.model_dump())
    db.add(internship)
    db.commit()
    db.refresh(internship)
    return internship


# ADMIN: Update an internship.
@router.patch(
    "/admin/{internship_id}",
    response_model=InternshipResponse,
    dependencies=[Depends(get_current_admin)],
)
def update_internship(
    internship_id: int,
    payload: InternshipUpdate,
    db: Session = Depends(get_db),
):
    internship = get_internship_or_404(db, internship_id)
    changes = payload.model_dump(exclude_unset=True)

    start_date = changes.get("start_date", internship.start_date)
    end_date = changes.get("end_date", internship.end_date)
    validate_internship_dates(start_date, end_date)

    for field, value in changes.items():
        setattr(internship, field, value)

    db.commit()
    db.refresh(internship)
    return internship


# ADMIN: Upload or replace an internship supporting file.
@router.post(
    "/admin/{internship_id}/file",
    response_model=InternshipResponse,
    dependencies=[Depends(get_current_admin)],
)
async def upload_internship_file(
    internship_id: int,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
):
    internship = get_internship_or_404(db, internship_id)

    content = await file.read(MAX_FILE_SIZE + 1)

    if not content:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="The uploaded file is empty.",
        )

    if len(content) > MAX_FILE_SIZE:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail="File size must not exceed 10 MB.",
        )

    mime_type = detect_file_type(content)

    if mime_type not in ALLOWED_TYPES:
        raise HTTPException(
            status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
            detail="Only PDF, JPG, PNG and WebP files are allowed.",
        )

    extension = ALLOWED_TYPES[mime_type]
    original_name = Path(file.filename or "supporting-file").name
    old_file_path = internship.supporting_file_path
    new_reference = None

    try:
        new_reference = upload_authenticated_document(
            data=content,
            category="internships",
            filename=original_name,
        )

        internship.supporting_file_path = new_reference
        internship.supporting_file_url = (
            f"/api/v1/internships/{internship.id}/file"
        )
        internship.supporting_file_type = mime_type
        internship.supporting_file_name = original_name

        db.commit()
        db.refresh(internship)

    except Exception:
        db.rollback()

        if new_reference:
            try:
                delete_authenticated_document(new_reference)
            except Exception:
                logger.exception(
                    "New internship Cloudinary upload cleanup failed."
                )

        raise

    cleanup_stored_file_safely(old_file_path)

    return internship


# ADMIN: Preview an internship supporting file.
@router.get(
    "/admin/{internship_id}/file",
    dependencies=[Depends(get_current_admin)],
)
def preview_admin_internship_file(
    internship_id: int,
    db: Session = Depends(get_db),
):
    internship = get_internship_or_404(db, internship_id)
    stored_path = internship.supporting_file_path

    if is_cloudinary_reference(stored_path):
        content = download_authenticated_document(stored_path)
        return Response(
            content=content,
            media_type=internship.supporting_file_type or "application/octet-stream",
            headers={
                "Content-Disposition": "inline",
                "X-Content-Type-Options": "nosniff",
                "Cache-Control": "no-store",
            },
        )

    target = get_stored_file_path(stored_path)

    if not target or not target.is_file():
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Internship file not found.",
        )

    return FileResponse(
        target,
        media_type=internship.supporting_file_type or "application/octet-stream",
        headers={
            "Content-Disposition": "inline",
            "X-Content-Type-Options": "nosniff",
            "Cache-Control": "no-store",
        },
    )

# ADMIN: Remove an internship supporting file.
@router.delete(
    "/admin/{internship_id}/file",
    response_model=InternshipResponse,
    dependencies=[Depends(get_current_admin)],
)
def delete_admin_internship_file(
    internship_id: int,
    db: Session = Depends(get_db),
):
    internship = get_internship_or_404(db, internship_id)
    old_file_path = internship.supporting_file_path

    internship.supporting_file_path = None
    internship.supporting_file_url = None
    internship.supporting_file_type = None
    internship.supporting_file_name = None

    db.commit()
    db.refresh(internship)

    cleanup_stored_file_safely(old_file_path)
    return internship


# ADMIN: Delete an internship.
@router.delete(
    "/admin/{internship_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Depends(get_current_admin)],
)
def delete_internship(
    internship_id: int,
    db: Session = Depends(get_db),
):
    internship = get_internship_or_404(db, internship_id)
    old_file_path = internship.supporting_file_path

    db.delete(internship)
    db.commit()

    cleanup_stored_file_safely(old_file_path)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


# PUBLIC: List published internships.
@router.get("", response_model=list[InternshipResponse])
def list_public_internships(db: Session = Depends(get_db)):
    statement = (
        select(Internship)
        .where(Internship.is_published.is_(True))
        .order_by(
            Internship.display_order.asc(),
            Internship.start_date.desc(),
            Internship.created_at.desc(),
        )
    )
    return db.execute(statement).scalars().all()


# PUBLIC: View a supporting file only when its internship is published.
@router.get("/{internship_id}/file")
def view_public_internship_file(
    internship_id: int,
    db: Session = Depends(get_db),
):
    internship = db.get(Internship, internship_id)

    if internship is None or not internship.is_published:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Internship file not found.",
        )

    stored_path = internship.supporting_file_path

    if is_cloudinary_reference(stored_path):
        content = download_authenticated_document(stored_path)
        return Response(
            content=content,
            media_type=internship.supporting_file_type or "application/octet-stream",
            headers={
                "Content-Disposition": "inline",
                "X-Content-Type-Options": "nosniff",
                "Cache-Control": "public, max-age=3600",
            },
        )

    target = get_stored_file_path(stored_path)

    if not target or not target.is_file():
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Internship file not found.",
        )

    return FileResponse(
        target,
        media_type=internship.supporting_file_type or "application/octet-stream",
        headers={
            "Content-Disposition": "inline",
            "X-Content-Type-Options": "nosniff",
            "Cache-Control": "public, max-age=3600",
        },
    )
