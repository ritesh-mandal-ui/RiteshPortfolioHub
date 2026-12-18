from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field


InquiryStatus = Literal[
    "new",
    "contacted",
    "in_progress",
    "completed",
    "rejected",
]


class InquiryCreate(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    email: EmailStr
    service: str = Field(min_length=2, max_length=150)
    budget: str = Field(min_length=2, max_length=80)
    details: str = Field(min_length=20, max_length=5000)


class InquiryResponse(BaseModel):
    id: int
    name: str
    email: EmailStr
    service: str
    budget: str
    details: str
    status: InquiryStatus
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class InquiryStatusUpdate(BaseModel):
    status: InquiryStatus


class InquiryListResponse(BaseModel):
    items: list[InquiryResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class InquiryStatsResponse(BaseModel):
    total: int
    new: int
    contacted: int
    in_progress: int
    completed: int
    rejected: int


class MonthlyInquiryCount(BaseModel):
    month: str
    label: str
    total: int


class ServiceInquiryCount(BaseModel):
    service: str
    total: int


class InquiryAnalyticsResponse(BaseModel):
    monthly: list[MonthlyInquiryCount]
    services: list[ServiceInquiryCount]
