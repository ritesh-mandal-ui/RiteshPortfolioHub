from datetime import date, datetime

from pydantic import BaseModel, ConfigDict, Field, model_validator


class InternshipCreate(BaseModel):
    organization: str = Field(min_length=2, max_length=200)
    role: str = Field(min_length=2, max_length=200)

    start_date: date
    end_date: date | None = None
    location: str | None = Field(default=None, max_length=200)

    description: str = Field(min_length=2, max_length=10000)
    technologies: list[str] = Field(default_factory=list, max_length=50)

    is_published: bool = True
    display_order: int = Field(default=0, ge=0, le=10000)

    @model_validator(mode="after")
    def validate_dates(self):
        if self.end_date and self.end_date < self.start_date:
            raise ValueError("End date cannot be earlier than start date.")
        return self


class InternshipUpdate(BaseModel):
    organization: str | None = Field(default=None, min_length=2, max_length=200)
    role: str | None = Field(default=None, min_length=2, max_length=200)

    start_date: date | None = None
    end_date: date | None = None
    location: str | None = Field(default=None, max_length=200)

    description: str | None = Field(default=None, min_length=2, max_length=10000)
    technologies: list[str] | None = Field(default=None, max_length=50)

    is_published: bool | None = None
    display_order: int | None = Field(default=None, ge=0, le=10000)

    @model_validator(mode="after")
    def validate_dates(self):
        if self.start_date and self.end_date and self.end_date < self.start_date:
            raise ValueError("End date cannot be earlier than start date.")
        return self


class InternshipResponse(BaseModel):
    id: int
    organization: str
    role: str

    start_date: date
    end_date: date | None
    location: str | None

    description: str
    technologies: list[str]

    supporting_file_url: str | None
    supporting_file_type: str | None
    supporting_file_name: str | None

    is_published: bool
    display_order: int

    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
