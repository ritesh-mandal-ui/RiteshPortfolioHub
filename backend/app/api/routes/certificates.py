import logging
from pathlib import Path
from uuid import uuid4
import re

from fastapi import (
    APIRouter,
    Depends,
    File,
    HTTPException,
    Response,
    UploadFile,
    status,
)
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
from app.models.certificate import Certificate
from app.schemas.certificate import (
    CertificateCreate,
    CertificateResponse,
    CertificateUpdate,
)


logger = logging.getLogger(__name__)

router = APIRouter(prefix="/certificates", tags=["Certificates"])

CERTIFICATE_STORAGE = get_media_directory("certificates")
MAX_FILE_SIZE = 10 * 1024 * 1024

ALLOWED_SIGNATURES = {
    "pdf": (b"%PDF-", "application/pdf"),
    "jpg": (b"\xff\xd8\xff", "image/jpeg"),
    "png": (b"\x89PNG\r\n\x1a\n", "image/png"),
}

# WEBP needs a RIFF/WEBP signature check.
def detect_file_type(data: bytes):
    for extension, (signature, mime_type) in ALLOWED_SIGNATURES.items():
        if data.startswith(signature):
            return extension, mime_type

    if (
        len(data) >= 12
        and data[:4] == b"RIFF"
        and data[8:12] == b"WEBP"
    ):
        return "webp", "image/webp"

    return None, None


def get_stored_file_path(relative_path: str | None):
    return get_stored_media_path(relative_path)


def remove_stored_file(relative_path: str | None):
    if not relative_path:
        return

    if is_cloudinary_reference(relative_path):
        delete_authenticated_document(relative_path)
        return

    file_path = get_stored_file_path(relative_path)

    if file_path and file_path.is_file():
        file_path.unlink()


def cleanup_stored_file_safely(relative_path: str | None):
    if not relative_path:
        return

    try:
        remove_stored_file(relative_path)
    except Exception:
        logger.exception(
            "Certificate file cleanup failed after database commit."
        )


def get_certificate_or_404(certificate_id: int, db: Session):
    certificate = db.get(Certificate, certificate_id)

    if certificate is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Certificate not found.",
        )

    return certificate


def certificate_file_response(certificate: Certificate):
    stored_path = certificate.certificate_file_path
    mime_type = certificate.certificate_file_type

    if not stored_path or not mime_type:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Certificate file not found.",
        )

    headers = {
        "Content-Disposition": "inline",
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "no-store",
    }

    if is_cloudinary_reference(stored_path):
        try:
            content = download_authenticated_document(stored_path)
        except Exception as exc:
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail="Certificate storage is temporarily unavailable.",
            ) from exc

        return Response(
            content=content,
            media_type=mime_type,
            headers=headers,
        )

    file_path = get_stored_file_path(stored_path)

    if not file_path or not file_path.is_file():
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Certificate file not found.",
        )

    return FileResponse(
        path=file_path,
        media_type=mime_type,
        headers=headers,
    )


# ADMIN: List all certificates, including unpublished.
@router.get(
    "/admin/list",
    response_model=list[CertificateResponse],
    dependencies=[Depends(get_current_admin)],
)
def list_all_certificates(db: Session = Depends(get_db)):
    statement = select(Certificate).order_by(
        Certificate.display_order.asc(),
        Certificate.issue_date.desc(),
        Certificate.created_at.desc(),
    )
    return db.execute(statement).scalars().all()


# ADMIN: Create a certificate.
@router.post(
    "",
    response_model=CertificateResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(get_current_admin)],
)
def create_certificate(
    payload: CertificateCreate,
    db: Session = Depends(get_db),
):
    certificate = Certificate(**payload.model_dump())
    db.add(certificate)
    db.commit()
    db.refresh(certificate)
    return certificate


# ADMIN: Update a certificate.
@router.patch(
    "/admin/{certificate_id}",
    response_model=CertificateResponse,
    dependencies=[Depends(get_current_admin)],
)
def update_certificate(
    certificate_id: int,
    payload: CertificateUpdate,
    db: Session = Depends(get_db),
):
    certificate = get_certificate_or_404(certificate_id, db)

    changes = payload.model_dump(exclude_unset=True)

    for field, value in changes.items():
        setattr(certificate, field, value)

    db.commit()
    db.refresh(certificate)
    return certificate


# ADMIN: Upload or replace a certificate file.
@router.post(
    "/admin/{certificate_id}/file",
    response_model=CertificateResponse,
    dependencies=[Depends(get_current_admin)],
)
async def upload_certificate_file(
    certificate_id: int,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
):
    certificate = get_certificate_or_404(certificate_id, db)

    original_name = Path(file.filename or "certificate").name
    original_name = re.sub(r"[\x00-\x1f\x7f]", "", original_name)[:255]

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

    extension, mime_type = detect_file_type(content)

    if not extension:
        raise HTTPException(
            status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
            detail="Only PDF, JPG, PNG and WebP files are supported.",
        )

    old_path = certificate.certificate_file_path
    new_reference = None

    try:
        new_reference = upload_authenticated_document(
            data=content,
            category="certificates",
            filename=original_name,
        )

        certificate.certificate_file_path = new_reference
        certificate.certificate_file_type = mime_type
        certificate.certificate_file_name = original_name
        certificate.certificate_file_url = (
            f"/api/v1/certificates/{certificate.id}/file"
        )

        db.commit()
        db.refresh(certificate)

    except Exception:
        db.rollback()

        if new_reference:
            try:
                delete_authenticated_document(new_reference)
            except Exception:
                pass

        raise

    # Delete the previous asset only after the database commit succeeds.
    if old_path and old_path != new_reference:
        try:
            cleanup_stored_file_safely(old_path)
        except Exception:
            # Keep the committed new certificate even if old cleanup fails.
            pass

    return certificate


# ADMIN: Preview a file, including files attached to drafts.
@router.get(
    "/admin/{certificate_id}/file",
    dependencies=[Depends(get_current_admin)],
)
def preview_certificate_file(
    certificate_id: int,
    db: Session = Depends(get_db),
):
    certificate = get_certificate_or_404(certificate_id, db)
    return certificate_file_response(certificate)


# ADMIN: Remove an uploaded certificate file.
@router.delete(
    "/admin/{certificate_id}/file",
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Depends(get_current_admin)],
)
def remove_certificate_file(
    certificate_id: int,
    db: Session = Depends(get_db),
):
    certificate = get_certificate_or_404(certificate_id, db)
    old_path = certificate.certificate_file_path

    certificate.certificate_file_path = None
    certificate.certificate_file_type = None
    certificate.certificate_file_name = None
    certificate.certificate_file_url = None

    db.commit()

    if old_path:
        cleanup_stored_file_safely(old_path)

    return Response(status_code=status.HTTP_204_NO_CONTENT)


# PUBLIC: View a file only when its certificate is published.
@router.get("/{certificate_id}/file")
def view_public_certificate_file(
    certificate_id: int,
    db: Session = Depends(get_db),
):
    certificate = get_certificate_or_404(certificate_id, db)

    if not certificate.is_published:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Certificate not found.",
        )

    return certificate_file_response(certificate)


# ADMIN: Delete a certificate and its associated file.
@router.delete(
    "/admin/{certificate_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Depends(get_current_admin)],
)
def delete_certificate(
    certificate_id: int,
    db: Session = Depends(get_db),
):
    certificate = get_certificate_or_404(certificate_id, db)
    old_path = certificate.certificate_file_path

    db.delete(certificate)
    db.commit()

    if old_path:
        cleanup_stored_file_safely(old_path)

    return Response(status_code=status.HTTP_204_NO_CONTENT)


# PUBLIC: List published certificates.
@router.get("", response_model=list[CertificateResponse])
def list_public_certificates(db: Session = Depends(get_db)):
    statement = (
        select(Certificate)
        .where(Certificate.is_published.is_(True))
        .order_by(
            Certificate.display_order.asc(),
            Certificate.issue_date.desc(),
            Certificate.created_at.desc(),
        )
    )
    return db.execute(statement).scalars().all()
