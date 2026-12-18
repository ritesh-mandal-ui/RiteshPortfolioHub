from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.security import get_current_admin
from app.database import get_db
from app.models.project import Project
from app.schemas.project import ProjectCreate, ProjectResponse, ProjectUpdate


router = APIRouter(prefix="/projects", tags=["Projects"])


# ADMIN: List all projects, including unpublished projects.
@router.get(
    "/admin/list",
    response_model=list[ProjectResponse],
    dependencies=[Depends(get_current_admin)],
)
def list_all_projects(db: Session = Depends(get_db)):
    statement = select(Project).order_by(
        Project.featured.desc(),
        Project.display_order.asc(),
        Project.created_at.desc(),
    )
    return db.execute(statement).scalars().all()


# ADMIN: Create a project.
@router.post(
    "",
    response_model=ProjectResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(get_current_admin)],
)
def create_project(payload: ProjectCreate, db: Session = Depends(get_db)):
    existing = db.execute(
        select(Project).where(Project.slug == payload.slug)
    ).scalar_one_or_none()

    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A project with this slug already exists.",
        )

    project = Project(**payload.model_dump())
    db.add(project)
    db.commit()
    db.refresh(project)

    return project


# ADMIN: Update a project.
@router.patch(
    "/admin/{project_id}",
    response_model=ProjectResponse,
    dependencies=[Depends(get_current_admin)],
)
def update_project(
    project_id: int,
    payload: ProjectUpdate,
    db: Session = Depends(get_db),
):
    project = db.get(Project, project_id)

    if project is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Project not found.",
        )

    changes = payload.model_dump(exclude_unset=True)

    if "slug" in changes and changes["slug"] != project.slug:
        existing = db.execute(
            select(Project).where(Project.slug == changes["slug"])
        ).scalar_one_or_none()

        if existing:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="A project with this slug already exists.",
            )

    for field, value in changes.items():
        setattr(project, field, value)

    db.commit()
    db.refresh(project)

    return project


# ADMIN: Delete a project.
@router.delete(
    "/admin/{project_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Depends(get_current_admin)],
)
def delete_project(project_id: int, db: Session = Depends(get_db)):
    project = db.get(Project, project_id)

    if project is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Project not found.",
        )

    db.delete(project)
    db.commit()

    return Response(status_code=status.HTTP_204_NO_CONTENT)


# PUBLIC: List published projects.
@router.get("", response_model=list[ProjectResponse])
def list_public_projects(
    category: str | None = None,
    db: Session = Depends(get_db),
):
    statement = select(Project).where(Project.is_published.is_(True))

    if category:
        statement = statement.where(Project.category == category)

    statement = statement.order_by(
        Project.featured.desc(),
        Project.display_order.asc(),
        Project.created_at.desc(),
    )

    return db.execute(statement).scalars().all()


# PUBLIC: Get a single published project.
@router.get("/{slug}", response_model=ProjectResponse)
def get_public_project(slug: str, db: Session = Depends(get_db)):
    project = db.execute(
        select(Project).where(
            Project.slug == slug,
            Project.is_published.is_(True),
        )
    ).scalar_one_or_none()

    if project is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Project not found.",
        )

    return project


