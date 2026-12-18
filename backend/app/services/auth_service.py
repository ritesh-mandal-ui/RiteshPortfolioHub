import hmac

from pwdlib import PasswordHash

from app.core.config import settings
from app.core.security import create_access_token


password_hasher = PasswordHash.recommended()


def authenticate_admin(username: str, password: str) -> str | None:
    username_matches = hmac.compare_digest(
        username.strip().encode("utf-8"),
        settings.admin_username.encode("utf-8"),
    )

    password_matches, _ = password_hasher.verify_and_update(
        password,
        settings.admin_password_hash.get_secret_value(),
    )

    if not username_matches or not password_matches:
        return None

    return create_access_token(settings.admin_username)
