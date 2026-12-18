from datetime import datetime, timedelta, timezone

import jwt
from fastapi import Depends, HTTPException, Request, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jwt.exceptions import InvalidTokenError

from app.core.config import settings


ALGORITHM = "HS256"
TOKEN_ISSUER = "ritesh-portfolio-api"
ADMIN_COOKIE_NAME = "admin_session"

bearer_scheme = HTTPBearer(auto_error=False)


def create_access_token(username: str) -> str:
    now = datetime.now(timezone.utc)

    payload = {
        "sub": username,
        "role": "admin",
        "iss": TOKEN_ISSUER,
        "iat": now,
        "exp": now + timedelta(
            minutes=settings.jwt_access_token_expire_minutes
        ),
    }

    return jwt.encode(
        payload,
        settings.jwt_secret_key.get_secret_value(),
        algorithm=ALGORITHM,
    )


def require_allowed_origin(request: Request) -> None:
    origin = request.headers.get("origin")

    if origin not in settings.allowed_origins:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Request origin is not allowed.",
        )


def get_current_admin(
    request: Request,
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
) -> dict:
    unauthorized = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Invalid or expired authentication token.",
        headers={"WWW-Authenticate": "Bearer"},
    )

    cookie_token = request.cookies.get(ADMIN_COOKIE_NAME)

    if cookie_token:
        token = cookie_token

        if request.method not in {"GET", "HEAD", "OPTIONS"}:
            require_allowed_origin(request)

    elif credentials is not None:
        token = credentials.credentials

    else:
        raise unauthorized

    try:
        payload = jwt.decode(
            token,
            settings.jwt_secret_key.get_secret_value(),
            algorithms=[ALGORITHM],
            issuer=TOKEN_ISSUER,
            options={"require": ["exp", "iat", "sub", "iss"]},
        )

        username = payload.get("sub")

        if (
            username != settings.admin_username
            or payload.get("role") != "admin"
        ):
            raise unauthorized

        return {"username": username, "role": "admin"}

    except InvalidTokenError:
        raise unauthorized
