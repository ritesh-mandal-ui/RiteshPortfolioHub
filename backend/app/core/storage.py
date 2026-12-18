from pathlib import Path, PurePosixPath

from app.core.config import settings


BACKEND_ROOT = Path(__file__).resolve().parents[2]

_configured_root = Path(settings.media_root).expanduser()
MEDIA_ROOT = (
    _configured_root
    if _configured_root.is_absolute()
    else BACKEND_ROOT / _configured_root
).resolve()

ALLOWED_MEDIA_DIRECTORIES = {
    "certificates",
    "internships",
    "library",
    "resume",
}


def get_media_directory(category: str) -> Path:
    if category not in ALLOWED_MEDIA_DIRECTORIES:
        raise ValueError("Invalid media directory.")

    return MEDIA_ROOT / category


def get_stored_media_path(relative_path: str | None) -> Path | None:
    if not relative_path:
        return None

    normalized = relative_path.replace("\\", "/")
    relative = PurePosixPath(normalized)

    if relative.is_absolute() or not relative.parts or relative.parts[0] != "media":
        return None

    if any(part in ("", ".", "..") for part in relative.parts):
        return None

    candidate = MEDIA_ROOT.joinpath(*relative.parts[1:]).resolve()

    if not candidate.is_relative_to(MEDIA_ROOT):
        return None

    return candidate
