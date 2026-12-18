from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


ProjectCategory = Literal["AI / ML", "Data Analytics", "Full Stack"]
ProjectStatus = Literal["In Progress", "Completed", "On Hold"]


class ProjectCreate(BaseModel):
    slug: str = Field(min_length=2, max_length=100, pattern=r"^[a-z0-9]+(?:-[a-z0-9]+)*$")
    title: str = Field(min_length=2, max_length=200)
    category: ProjectCategory
    status: ProjectStatus = "In Progress"

    tagline: str = Field(min_length=2, max_length=300)
    description: str = Field(min_length=2, max_length=5000)
    overview: str = Field(min_length=2, max_length=10000)
    problem: str = Field(min_length=2, max_length=10000)
    solution: str = Field(min_length=2, max_length=10000)

    features: list[str] = Field(default_factory=list, max_length=50)
    workflow: list[str] = Field(default_factory=list, max_length=50)
    technologies: list[str] = Field(default_factory=list, max_length=50)
    screenshots: list[str] = Field(default_factory=list, max_length=20)

    github_url: str | None = Field(default=None, max_length=500)
    live_demo_url: str | None = Field(default=None, max_length=500)
    thumbnail_url: str | None = Field(default=None, max_length=500)

    featured: bool = False
    is_published: bool = True
    display_order: int = Field(default=0, ge=0, le=10000)


class ProjectUpdate(BaseModel):
    slug: str | None = Field(default=None, min_length=2, max_length=100, pattern=r"^[a-z0-9]+(?:-[a-z0-9]+)*$")
    title: str | None = Field(default=None, min_length=2, max_length=200)
    category: ProjectCategory | None = None
    status: ProjectStatus | None = None

    tagline: str | None = Field(default=None, min_length=2, max_length=300)
    description: str | None = Field(default=None, min_length=2, max_length=5000)
    overview: str | None = Field(default=None, min_length=2, max_length=10000)
    problem: str | None = Field(default=None, min_length=2, max_length=10000)
    solution: str | None = Field(default=None, min_length=2, max_length=10000)

    features: list[str] | None = Field(default=None, max_length=50)
    workflow: list[str] | None = Field(default=None, max_length=50)
    technologies: list[str] | None = Field(default=None, max_length=50)
    screenshots: list[str] | None = Field(default=None, max_length=20)

    github_url: str | None = Field(default=None, max_length=500)
    live_demo_url: str | None = Field(default=None, max_length=500)
    thumbnail_url: str | None = Field(default=None, max_length=500)

    featured: bool | None = None
    is_published: bool | None = None
    display_order: int | None = Field(default=None, ge=0, le=10000)


class ProjectResponse(BaseModel):
    id: int
    slug: str
    title: str
    category: ProjectCategory
    status: ProjectStatus

    tagline: str
    description: str
    overview: str
    problem: str
    solution: str

    features: list[str]
    workflow: list[str]
    technologies: list[str]
    screenshots: list[str]

    github_url: str | None
    live_demo_url: str | None
    thumbnail_url: str | None

    featured: bool
    is_published: bool
    display_order: int

    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
