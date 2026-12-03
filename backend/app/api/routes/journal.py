from typing import List, Literal, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import asc, desc, or_
from sqlalchemy.orm import Session

from app.db.base import get_db
from app.models.models import JournalEntry, User
from app.schemas.journal import JournalCreate, JournalOut, JournalUpdate
from app.services.auth_service import get_current_user

router = APIRouter(prefix="/api/journal", tags=["journal"])


@router.get("", response_model=List[JournalOut])
def list_entries(
    search: Optional[str] = Query(default=None, max_length=200),
    sort: Literal["newest", "oldest"] = Query(default="newest"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    query = db.query(JournalEntry).filter(JournalEntry.user_id == current_user.id)
    if search and search.strip():
        term = f"%{search.strip()}%"
        query = query.filter(
            or_(
                JournalEntry.title.ilike(term),
                JournalEntry.content.ilike(term),
            )
        )
    order_col = desc(JournalEntry.created_at) if sort == "newest" else asc(JournalEntry.created_at)
    return query.order_by(order_col).all()


@router.post("", response_model=JournalOut, status_code=status.HTTP_201_CREATED)
def create_entry(
    payload: JournalCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    entry = JournalEntry(
        user_id=current_user.id,
        title=payload.title.strip() if payload.title else None,
        content=payload.content.strip(),
        is_quick_vent=payload.is_quick_vent,
        source=payload.source,
    )
    db.add(entry)
    db.commit()
    db.refresh(entry)
    return entry


@router.get("/{entry_id}", response_model=JournalOut)
def get_entry(
    entry_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    entry = (
        db.query(JournalEntry)
        .filter(JournalEntry.id == entry_id, JournalEntry.user_id == current_user.id)
        .first()
    )
    if not entry:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Journal entry not found.")
    return entry


@router.patch("/{entry_id}", response_model=JournalOut)
def update_entry(
    entry_id: int,
    payload: JournalUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    entry = (
        db.query(JournalEntry)
        .filter(JournalEntry.id == entry_id, JournalEntry.user_id == current_user.id)
        .first()
    )
    if not entry:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Journal entry not found.")

    if "title" in payload.model_fields_set:
        entry.title = payload.title.strip() if payload.title else None
    if payload.content is not None:
        entry.content = payload.content.strip()

    db.commit()
    db.refresh(entry)
    return entry


@router.delete("/{entry_id}", status_code=status.HTTP_200_OK)
def delete_entry(
    entry_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    entry = (
        db.query(JournalEntry)
        .filter(JournalEntry.id == entry_id, JournalEntry.user_id == current_user.id)
        .first()
    )
    if not entry:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Journal entry not found.")
    db.delete(entry)
    db.commit()
    return {"message": "Journal entry deleted."}
