import logging
import re
from datetime import datetime, timezone
from pathlib import Path

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from fastapi.responses import FileResponse, RedirectResponse
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.media_asset import MediaAsset
from app.core.security import get_current_admin
from app.core.storage import get_media_directory, get_stored_media_path
from app.core.cloudinary_storage import (
    delete_public_image,
    get_public_image_url,
    is_cloudinary_image_reference,
    upload_public_image,
)

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/media", tags=["Media"])

STORAGE_ROOT = get_media_directory("library")
MAX_FILE_SIZE = 8 * 1024 * 1024


def detect_image(data: bytes):
    if data.startswith(b"\xff\xd8\xff"):
        return "jpg", "image/jpeg"

    if data.startswith(b"\x89PNG\r\n\x1a\n"):
        return "png", "image/png"

    if (
        len(data) >= 12
        and data[:4] == b"RIFF"
        and data[8:12] == b"WEBP"
    ):
        return "webp", "image/webp"

    raise HTTPException(
        status_code=400,
        detail="Only valid JPG, PNG and WebP images are allowed.",
    )


def stored_file_path(relative_path: str) -> Path:
    target = get_stored_media_path(relative_path)

    if target is None:
        raise HTTPException(status_code=400, detail="Invalid file path.")

    return target


def remove_stored_file(reference: str | None) -> None:
    if not reference:
        return

    if is_cloudinary_image_reference(reference):
        deleted = delete_public_image(reference)
        if not deleted:
            logger.warning("Cloudinary image cleanup returned false.")
        return

    path = stored_file_path(reference)
    path.unlink(missing_ok=True)


def cleanup_stored_file_safely(reference: str | None) -> None:
    if not reference:
        return

    try:
        remove_stored_file(reference)
    except Exception:
        logger.exception("Unable to clean up an old media asset.")


def serialize_asset(asset: MediaAsset):
    return {
        "id": asset.id,
        "key": asset.key,
        "name": asset.name,
        "category": asset.category,
        "mime_type": asset.mime_type,
        "file_size": asset.file_size,
        "url": f"/api/v1/media/{asset.id}/file",
        "created_at": asset.created_at.isoformat() if asset.created_at else None,
        "updated_at": asset.updated_at.isoformat() if asset.updated_at else None,
    }


@router.get("/public")
def list_public_media(db: Session = Depends(get_db)):
    assets = db.query(MediaAsset).order_by(MediaAsset.created_at.desc()).all()
    return [serialize_asset(asset) for asset in assets]


@router.get("/admin/list")
def list_admin_media(
    db: Session = Depends(get_db),
    admin=Depends(get_current_admin),
):
    assets = db.query(MediaAsset).order_by(MediaAsset.created_at.desc()).all()
    return [serialize_asset(asset) for asset in assets]


@router.post("/admin/upload")
async def upload_media(
    key: str = Form(...),
    name: str = Form(...),
    category: str = Form(...),
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    admin=Depends(get_current_admin),
):
    key = key.strip().lower()
    name = name.strip()
    category = category.strip().lower()

    if not re.fullmatch(r"[a-z0-9_-]{2,100}", key):
        raise HTTPException(status_code=400, detail="Invalid media key.")

    if not re.fullmatch(r"[a-z0-9_-]{2,50}", category):
        raise HTTPException(status_code=400, detail="Invalid category.")

    if not name or len(name) > 255:
        raise HTTPException(status_code=400, detail="Invalid media name.")

    data = await file.read(MAX_FILE_SIZE + 1)

    if not data:
        raise HTTPException(status_code=400, detail="Empty file.")

    if len(data) > MAX_FILE_SIZE:
        raise HTTPException(status_code=413, detail="Maximum file size is 8 MB.")

    extension, mime_type = detect_image(data)

    existing = db.query(MediaAsset).filter(MediaAsset.key == key).first()
    old_reference = existing.file_path if existing else None
    new_reference = None

    try:
        new_reference = upload_public_image(
            data=data,
            filename=f"upload.{extension}",
        )

        if existing:
            existing.name = name
            existing.category = category
            existing.file_path = new_reference
            existing.mime_type = mime_type
            existing.file_size = len(data)
            existing.updated_at = datetime.now(timezone.utc)
            asset = existing
        else:
            asset = MediaAsset(
                key=key,
                name=name,
                category=category,
                file_path=new_reference,
                mime_type=mime_type,
                file_size=len(data),
            )
            db.add(asset)

        db.commit()
        db.refresh(asset)

    except Exception:
        db.rollback()

        if new_reference:
            cleanup_stored_file_safely(new_reference)

        raise

    if old_reference and old_reference != new_reference:
        cleanup_stored_file_safely(old_reference)

    return serialize_asset(asset)


@router.delete("/admin/{asset_id}")
def delete_media(
    asset_id: int,
    db: Session = Depends(get_db),
    admin=Depends(get_current_admin),
):
    asset = db.query(MediaAsset).filter(MediaAsset.id == asset_id).first()

    if not asset:
        raise HTTPException(status_code=404, detail="Media not found.")

    old_reference = asset.file_path

    db.delete(asset)
    db.commit()

    cleanup_stored_file_safely(old_reference)

    return {"message": "Media deleted successfully."}


@router.get("/{asset_id}/file")
def get_media_file(asset_id: int, db: Session = Depends(get_db)):
    asset = db.query(MediaAsset).filter(MediaAsset.id == asset_id).first()

    if not asset:
        raise HTTPException(status_code=404, detail="Media not found.")

    if is_cloudinary_image_reference(asset.file_path):
        try:
            url = get_public_image_url(asset.file_path)
        except Exception:
            logger.exception("Unable to generate Cloudinary media URL.")
            raise HTTPException(
                status_code=502,
                detail="Unable to retrieve media file.",
            )

        return RedirectResponse(
            url,
            status_code=307,
            headers={"Cache-Control": "public, max-age=3600"},
        )

    path = stored_file_path(asset.file_path)

    if not path.is_file():
        raise HTTPException(status_code=404, detail="Media file not found.")

    return FileResponse(
        path,
        media_type=asset.mime_type,
        headers={"Cache-Control": "public, max-age=3600"},
    )
