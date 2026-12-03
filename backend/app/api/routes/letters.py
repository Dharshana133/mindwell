from datetime import datetime, timezone
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import desc, or_
from sqlalchemy.orm import Session

from app.db.base import get_db
from app.models.models import FutureLetter, UnsentLetter, User
from app.schemas.letters import (
    FutureLetterCreate,
    FutureLetterOut,
    UnsentLetterCreate,
    UnsentLetterOut,
    UnsentLetterUpdate,
)
from app.services.auth_service import get_current_user

router = APIRouter(prefix="/api/letters", tags=["letters"])


def _normalize_utc(dt: datetime) -> datetime:
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)


def _serialize_future_letter(letter: FutureLetter) -> FutureLetterOut:
    now = datetime.now(timezone.utc)
    unlock_dt = _normalize_utc(letter.unlock_date)
    is_unlocked = unlock_dt <= now
    return FutureLetterOut(
        id=letter.id,
        user_id=letter.user_id,
        title=letter.title,
        content=letter.content if is_unlocked else None,
        unlock_date=unlock_dt,
        is_unlocked=is_unlocked,
        created_at=_normalize_utc(letter.created_at),
        updated_at=_normalize_utc(letter.updated_at),
    )


# --- Unsent Letters ("Letters I Never Sent") ---


@router.get("/unsent", response_model=List[UnsentLetterOut])
def list_unsent_letters(
    search: Optional[str] = Query(default=None, max_length=200),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    query = db.query(UnsentLetter).filter(UnsentLetter.user_id == current_user.id)
    if search and search.strip():
        term = f"%{search.strip()}%"
        query = query.filter(
            or_(
                UnsentLetter.title.ilike(term),
                UnsentLetter.recipient_name.ilike(term),
                UnsentLetter.content.ilike(term),
            )
        )
    return query.order_by(desc(UnsentLetter.updated_at)).all()


@router.post("/unsent", response_model=UnsentLetterOut, status_code=status.HTTP_201_CREATED)
def create_unsent_letter(
    payload: UnsentLetterCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    letter = UnsentLetter(
        user_id=current_user.id,
        recipient_name=payload.recipient_name.strip() if payload.recipient_name else None,
        recipient_type=payload.recipient_type,
        title=payload.title.strip() if payload.title else None,
        content=payload.content.strip(),
    )
    db.add(letter)
    db.commit()
    db.refresh(letter)
    return letter


@router.patch("/unsent/{letter_id}", response_model=UnsentLetterOut)
def update_unsent_letter(
    letter_id: int,
    payload: UnsentLetterUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    letter = (
        db.query(UnsentLetter)
        .filter(UnsentLetter.id == letter_id, UnsentLetter.user_id == current_user.id)
        .first()
    )
    if not letter:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Unsent letter not found.")

    if "recipient_name" in payload.model_fields_set:
        letter.recipient_name = payload.recipient_name.strip() if payload.recipient_name else None
    if payload.recipient_type is not None:
        letter.recipient_type = payload.recipient_type
    if "title" in payload.model_fields_set:
        letter.title = payload.title.strip() if payload.title else None
    if payload.content is not None:
        letter.content = payload.content.strip()

    db.commit()
    db.refresh(letter)
    return letter


@router.delete("/unsent/{letter_id}", status_code=status.HTTP_200_OK)
def delete_unsent_letter(
    letter_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    letter = (
        db.query(UnsentLetter)
        .filter(UnsentLetter.id == letter_id, UnsentLetter.user_id == current_user.id)
        .first()
    )
    if not letter:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Unsent letter not found.")
    db.delete(letter)
    db.commit()
    return {"message": "Unsent letter deleted."}


# --- Future Letters ("Letters to Future Me") ---


@router.get("/future", response_model=List[FutureLetterOut])
def list_future_letters(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    letters = (
        db.query(FutureLetter)
        .filter(FutureLetter.user_id == current_user.id)
        .order_by(FutureLetter.unlock_date.asc())
        .all()
    )
    return [_serialize_future_letter(letter) for letter in letters]


@router.post("/future", response_model=FutureLetterOut, status_code=status.HTTP_201_CREATED)
def create_future_letter(
    payload: FutureLetterCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    unlock_dt = _normalize_utc(payload.unlock_date)
    if unlock_dt <= datetime.now(timezone.utc):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Please choose a future date and time for this letter to open.",
        )

    letter = FutureLetter(
        user_id=current_user.id,
        title=payload.title.strip() if payload.title else None,
        content=payload.content.strip(),
        unlock_date=unlock_dt,
    )
    db.add(letter)
    db.commit()
    db.refresh(letter)
    return _serialize_future_letter(letter)


@router.get("/future/{letter_id}", response_model=FutureLetterOut)
def get_future_letter(
    letter_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    letter = (
        db.query(FutureLetter)
        .filter(FutureLetter.id == letter_id, FutureLetter.user_id == current_user.id)
        .first()
    )
    if not letter:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Future letter not found.")
    return _serialize_future_letter(letter)


@router.delete("/future/{letter_id}", status_code=status.HTTP_200_OK)
def delete_future_letter(
    letter_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    letter = (
        db.query(FutureLetter)
        .filter(FutureLetter.id == letter_id, FutureLetter.user_id == current_user.id)
        .first()
    )
    if not letter:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Future letter not found.")
    db.delete(letter)
    db.commit()
    return {"message": "Future letter deleted."}
