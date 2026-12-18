from io import BytesIO
from pathlib import Path
import re
from uuid import uuid4

import cloudinary
import cloudinary.uploader
import cloudinary.utils
import httpx

from app.core.config import settings


CLOUDINARY_PREFIX = "cloudinary:"
ALLOWED_CATEGORIES = {"certificates", "internships", "resume"}
ALLOWED_EXTENSIONS = {".pdf", ".jpg", ".jpeg", ".png", ".webp"}
MAX_DOCUMENT_SIZE = 10 * 1024 * 1024


def configure_cloudinary() -> None:
    if not all((
        settings.cloudinary_cloud_name,
        settings.cloudinary_api_key,
        settings.cloudinary_api_secret,
    )):
        raise RuntimeError("Cloudinary configuration is incomplete.")

    cloudinary.config(
        cloud_name=settings.cloudinary_cloud_name,
        api_key=settings.cloudinary_api_key,
        api_secret=settings.cloudinary_api_secret.get_secret_value(),
        secure=True,
    )


def make_storage_reference(public_id: str) -> str:
    parts = public_id.split("/")

    if (
        len(parts) != 3
        or parts[0] != "riteshhub"
        or parts[1] not in ALLOWED_CATEGORIES
        or "\\" in public_id
        or not re.fullmatch(r"[0-9a-f]{32}", Path(parts[2]).stem)
        or Path(parts[2]).suffix.lower() not in ALLOWED_EXTENSIONS
    ):
        raise ValueError("Invalid Cloudinary public ID.")

    return f"{CLOUDINARY_PREFIX}raw:authenticated:{public_id}"


def parse_storage_reference(reference: str) -> str | None:
    if not reference.startswith(CLOUDINARY_PREFIX):
        return None

    parts = reference.split(":", 3)

    if len(parts) != 4:
        raise ValueError("Invalid Cloudinary storage reference.")

    _, resource_type, delivery_type, public_id = parts

    if resource_type != "raw" or delivery_type != "authenticated":
        raise ValueError("Unsupported Cloudinary storage type.")

    public_id_parts = public_id.split("/")

    if (
        len(public_id_parts) != 3
        or public_id_parts[0] != "riteshhub"
        or public_id_parts[1] not in ALLOWED_CATEGORIES
        or "\\" in public_id
        or not re.fullmatch(r"[0-9a-f]{32}", Path(public_id_parts[2]).stem)
        or Path(public_id_parts[2]).suffix.lower() not in ALLOWED_EXTENSIONS
    ):
        raise ValueError("Invalid Cloudinary public ID.")

    return public_id


def is_cloudinary_reference(reference: str | None) -> bool:
    return bool(reference and reference.startswith(CLOUDINARY_PREFIX))


def upload_authenticated_document(
    data: bytes,
    category: str,
    filename: str,
) -> str:
    if category not in ALLOWED_CATEGORIES:
        raise ValueError("Invalid document category.")

    if not data or len(data) > MAX_DOCUMENT_SIZE:
        raise ValueError("Document is empty or exceeds the 10 MB limit.")

    extension = Path(filename).suffix.lower()

    if extension not in ALLOWED_EXTENSIONS:
        raise ValueError("Unsupported document extension.")

    configure_cloudinary()

    public_id = (
        f"riteshhub/{category}/{uuid4().hex}{extension}"
    )

    result = cloudinary.uploader.upload(
        BytesIO(data),
        resource_type="raw",
        type="authenticated",
        public_id=public_id,
        overwrite=False,
    )

    if (
        result.get("resource_type") != "raw"
        or result.get("type") != "authenticated"
        or result.get("public_id") != public_id
    ):
        raise RuntimeError("Cloudinary upload verification failed.")

    return make_storage_reference(public_id)


def download_authenticated_document(reference: str) -> bytes:
    public_id = parse_storage_reference(reference)

    if not public_id:
        raise ValueError("Not a Cloudinary storage reference.")

    configure_cloudinary()

    extension = Path(public_id).suffix.lower().lstrip(".")

    if not extension:
        raise ValueError("Cloudinary document extension is missing.")

    from datetime import datetime, timedelta, timezone

    expires_at = int(
        (datetime.now(timezone.utc) + timedelta(minutes=2)).timestamp()
    )

    signed_url = cloudinary.utils.private_download_url(
        public_id,
        extension,
        resource_type="raw",
        type="authenticated",
        expires_at=expires_at,
    )

    content = bytearray()

    with httpx.Client(timeout=30, follow_redirects=True) as client:
        with client.stream("GET", signed_url) as response:
            response.raise_for_status()

            content_length = response.headers.get("content-length")

            if content_length:
                try:
                    if int(content_length) > MAX_DOCUMENT_SIZE:
                        raise ValueError(
                            "Downloaded document exceeds the size limit."
                        )
                except ValueError as exc:
                    if str(exc) == "Downloaded document exceeds the size limit.":
                        raise
                    raise ValueError("Invalid document content length.") from exc

            for chunk in response.iter_bytes():
                if len(content) + len(chunk) > MAX_DOCUMENT_SIZE:
                    raise ValueError(
                        "Downloaded document exceeds the size limit."
                    )

                content.extend(chunk)

    if not content:
        raise ValueError("Downloaded document is empty.")

    return bytes(content)

def delete_authenticated_document(reference: str) -> bool:
    public_id = parse_storage_reference(reference)

    if not public_id:
        raise ValueError("Not a Cloudinary storage reference.")

    configure_cloudinary()

    result = cloudinary.uploader.destroy(
        public_id,
        resource_type="raw",
        type="authenticated",
        invalidate=True,
    )

    return result.get("result") == "ok"

# Public image storage for the media library.
IMAGE_STORAGE_PREFIX = "cloudinary:image:upload:"
MAX_IMAGE_SIZE = 8 * 1024 * 1024
ALLOWED_IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}


def make_image_storage_reference(public_id: str) -> str:
    parts = public_id.split("/")

    if (
        len(parts) != 3
        or parts[0] != "riteshhub"
        or parts[1] != "media"
        or "\\" in public_id
        or not re.fullmatch(r"[0-9a-f]{32}", parts[2])
    ):
        raise ValueError("Invalid Cloudinary image public ID.")

    return f"{IMAGE_STORAGE_PREFIX}{public_id}"


def parse_image_storage_reference(reference: str) -> str | None:
    if not reference.startswith(IMAGE_STORAGE_PREFIX):
        return None

    public_id = reference[len(IMAGE_STORAGE_PREFIX):]

    # Reuse the strict public ID validation.
    make_image_storage_reference(public_id)

    return public_id


def is_cloudinary_image_reference(reference: str | None) -> bool:
    return bool(
        reference and reference.startswith(IMAGE_STORAGE_PREFIX)
    )


def upload_public_image(data: bytes, filename: str) -> str:
    if not data or len(data) > MAX_IMAGE_SIZE:
        raise ValueError("Image is empty or exceeds the 8 MB limit.")

    extension = Path(filename).suffix.lower()

    if extension not in ALLOWED_IMAGE_EXTENSIONS:
        raise ValueError("Unsupported image extension.")

    configure_cloudinary()

    public_id = f"riteshhub/media/{uuid4().hex}"

    result = cloudinary.uploader.upload(
        BytesIO(data),
        resource_type="image",
        type="upload",
        public_id=public_id,
        overwrite=False,
    )

    if (
        result.get("resource_type") != "image"
        or result.get("type") != "upload"
        or result.get("public_id") != public_id
    ):
        raise RuntimeError("Cloudinary image upload verification failed.")

    return make_image_storage_reference(public_id)


def get_public_image_url(reference: str) -> str:
    public_id = parse_image_storage_reference(reference)

    if not public_id:
        raise ValueError("Not a Cloudinary image reference.")

    configure_cloudinary()

    url, _ = cloudinary.utils.cloudinary_url(
        public_id,
        resource_type="image",
        type="upload",
        secure=True,
        format="png",
        transformation={"fetch_format": "png"},
    )

    return url


def delete_public_image(reference: str) -> bool:
    public_id = parse_image_storage_reference(reference)

    if not public_id:
        raise ValueError("Not a Cloudinary image reference.")

    configure_cloudinary()

    result = cloudinary.uploader.destroy(
        public_id,
        resource_type="image",
        type="upload",
        invalidate=True,
    )

    return result.get("result") == "ok"
