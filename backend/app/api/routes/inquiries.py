from calendar import month_abbr
from datetime import datetime, timezone
from math import ceil

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from app.core.security import get_current_admin
from app.database import get_db
from app.models.inquiry import Inquiry
from app.schemas.inquiry import (
    InquiryAnalyticsResponse,
    InquiryCreate,
    MonthlyInquiryCount,
    ServiceInquiryCount,
    InquiryListResponse,
    InquiryResponse,
    InquiryStatsResponse,
    InquiryStatus,
    InquiryStatusUpdate,
)


router = APIRouter(prefix="/inquiries", tags=["Inquiries"])


# PUBLIC: Submit a new project inquiry
@router.post(
    "",
    response_model=InquiryResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_inquiry(
    payload: InquiryCreate,
    db: Session = Depends(get_db),
):
    inquiry = Inquiry(
        name=payload.name.strip(),
        email=str(payload.email).lower(),
        service=payload.service.strip(),
        budget=payload.budget.strip(),
        details=payload.details.strip(),
    )

    db.add(inquiry)
    db.commit()
    db.refresh(inquiry)

    return inquiry


# ADMIN: Dashboard statistics
@router.get(
    "/stats",
    response_model=InquiryStatsResponse,
    dependencies=[Depends(get_current_admin)],
)
def get_inquiry_stats(db: Session = Depends(get_db)):
    counts = db.execute(
        select(Inquiry.status, func.count(Inquiry.id))
        .group_by(Inquiry.status)
    ).all()

    status_counts = dict(counts)

    return InquiryStatsResponse(
        total=sum(status_counts.values()),
        new=status_counts.get("new", 0),
        contacted=status_counts.get("contacted", 0),
        in_progress=status_counts.get("in_progress", 0),
        completed=status_counts.get("completed", 0),
        rejected=status_counts.get("rejected", 0),
    )



# ADMIN: Dashboard analytics
@router.get(
    "/analytics",
    response_model=InquiryAnalyticsResponse,
    dependencies=[Depends(get_current_admin)],
)
def get_inquiry_analytics(db: Session = Depends(get_db)):
    now = datetime.now(timezone.utc)

    # Build the current month and previous five calendar months.
    months = []
    year = now.year
    month = now.month

    for _ in range(6):
        months.append((year, month))

        month -= 1
        if month == 0:
            month = 12
            year -= 1

    months.reverse()

    first_year, first_month = months[0]
    start_date = datetime(
        first_year,
        first_month,
        1,
        tzinfo=timezone.utc,
    )

    # Fetch only timestamps needed for the monthly aggregation.
    timestamps = db.scalars(
        select(Inquiry.created_at).where(
            Inquiry.created_at >= start_date
        )
    ).all()

    monthly_counts = {key: 0 for key in months}

    for created_at in timestamps:
        if created_at.tzinfo is None:
            created_at = created_at.replace(tzinfo=timezone.utc)

        key = (created_at.year, created_at.month)

        if key in monthly_counts:
            monthly_counts[key] += 1

    monthly = [
        MonthlyInquiryCount(
            month=f"{year:04d}-{month:02d}",
            label=f"{month_abbr[month]} {str(year)[-2:]}",
            total=monthly_counts[(year, month)],
        )
        for year, month in months
    ]

    # Aggregate service popularity across all inquiries.
    service_rows = db.execute(
        select(
            Inquiry.service,
            func.count(Inquiry.id).label("total"),
        )
        .group_by(Inquiry.service)
        .order_by(func.count(Inquiry.id).desc(), Inquiry.service.asc())
        .limit(5)
    ).all()

    services = [
        ServiceInquiryCount(service=service, total=total)
        for service, total in service_rows
    ]

    return InquiryAnalyticsResponse(
        monthly=monthly,
        services=services,
    )


# ADMIN: Search, filter and paginate inquiries
@router.get(
    "",
    response_model=InquiryListResponse,
    dependencies=[Depends(get_current_admin)],
)
def list_inquiries(
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=100),
    search: str | None = Query(None, max_length=150),
    inquiry_status: InquiryStatus | None = Query(None, alias="status"),
    service: str | None = Query(None, max_length=150),
    db: Session = Depends(get_db),
):
    statement = select(Inquiry)

    if search and search.strip():
        term = f"%{search.strip()}%"
        statement = statement.where(
            or_(
                Inquiry.name.ilike(term),
                Inquiry.email.ilike(term),
                Inquiry.details.ilike(term),
            )
        )

    if inquiry_status:
        statement = statement.where(Inquiry.status == inquiry_status)

    if service and service.strip():
        statement = statement.where(
            Inquiry.service.ilike(f"%{service.strip()}%")
        )

    total = db.scalar(
        select(func.count()).select_from(statement.subquery())
    ) or 0

    inquiries = db.scalars(
        statement
        .order_by(Inquiry.created_at.desc(), Inquiry.id.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    ).all()

    return InquiryListResponse(
        items=inquiries,
        total=total,
        page=page,
        page_size=page_size,
        total_pages=ceil(total / page_size) if total else 0,
    )


# ADMIN: View one inquiry
@router.get(
    "/{inquiry_id}",
    response_model=InquiryResponse,
    dependencies=[Depends(get_current_admin)],
)
def get_inquiry(
    inquiry_id: int,
    db: Session = Depends(get_db),
):
    inquiry = db.get(Inquiry, inquiry_id)

    if inquiry is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Inquiry not found.",
        )

    return inquiry


# ADMIN: Update inquiry status
@router.patch(
    "/{inquiry_id}/status",
    response_model=InquiryResponse,
    dependencies=[Depends(get_current_admin)],
)
def update_inquiry_status(
    inquiry_id: int,
    payload: InquiryStatusUpdate,
    db: Session = Depends(get_db),
):
    inquiry = db.get(Inquiry, inquiry_id)

    if inquiry is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Inquiry not found.",
        )

    inquiry.status = payload.status
    db.commit()
    db.refresh(inquiry)

    return inquiry


# ADMIN: Delete inquiry
@router.delete(
    "/{inquiry_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Depends(get_current_admin)],
)
def delete_inquiry(
    inquiry_id: int,
    db: Session = Depends(get_db),
):
    inquiry = db.get(Inquiry, inquiry_id)

    if inquiry is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Inquiry not found.",
        )

    db.delete(inquiry)
    db.commit()
