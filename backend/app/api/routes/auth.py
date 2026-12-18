from fastapi import APIRouter, Depends, HTTPException, Request, Response, status

from app.core.config import settings
from app.core.security import (
    ADMIN_COOKIE_NAME,
    create_access_token,
    get_current_admin,
    require_allowed_origin,
)
from app.schemas.auth import AdminResponse, LoginRequest
from app.services.auth_service import authenticate_admin


router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post("/login", response_model=AdminResponse)
def admin_login(
    payload: LoginRequest,
    request: Request,
    response: Response,
):
    require_allowed_origin(request)

    token = authenticate_admin(payload.username, payload.password)

    if token is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid username or password.",
        )

    response.set_cookie(
        key=ADMIN_COOKIE_NAME,
        value=token,
        max_age=settings.jwt_access_token_expire_minutes * 60,
        httponly=True,
        secure=settings.app_env.lower() == "production",
        samesite="none",
        path="/api/v1",
    )

    return AdminResponse(
        username=settings.admin_username,
        role="admin",
    )


@router.get("/me", response_model=AdminResponse)
def get_admin_profile(
    admin: dict = Depends(get_current_admin),
):
    return AdminResponse(**admin)


@router.post("/logout")
def admin_logout(
    response: Response,
    admin: dict = Depends(get_current_admin),
):
    response.delete_cookie(
        key=ADMIN_COOKIE_NAME,
        path="/api/v1",
        httponly=True,
        secure=settings.app_env.lower() == "production",
        samesite="none",
    )

    return {"message": "Logged out successfully."}

