from datetime import date, datetime

from pydantic import BaseModel, ConfigDict, Field


class CertificateCreate(BaseModel):
    title: str = Field(min_length=2, max_length=200)
    issuer: str = Field(min_length=2, max_length=200)
    issue_date: date

    credential_id: str | None = Field(default=None, max_length=200)
    credential_url: str | None = Field(default=None, max_length=500)
    description: str | None = Field(default=None, max_length=5000)

    is_published: bool = True
    display_order: int = Field(default=0, ge=0, le=10000)


class CertificateUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=2, max_length=200)
    issuer: str | None = Field(default=None, min_length=2, max_length=200)
    issue_date: date | None = None

    credential_id: str | None = Field(default=None, max_length=200)
    credential_url: str | None = Field(default=None, max_length=500)
    description: str | None = Field(default=None, max_length=5000)

    is_published: bool | None = None
    display_order: int | None = Field(default=None, ge=0, le=10000)


class CertificateResponse(BaseModel):
    id: int
    title: str
    issuer: str
    issue_date: date

    credential_id: str | None
    credential_url: str | None
    description: str | None

    certificate_file_url: str | None
    certificate_file_type: str | None
    certificate_file_name: str | None

    is_published: bool
    display_order: int

    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
