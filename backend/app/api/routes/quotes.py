import random
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import desc
from sqlalchemy.orm import Session, joinedload

from app.db.base import get_db
from app.models.models import FavoriteQuote, Quote, User
from app.schemas.quotes import FavoriteQuoteOut, FavoriteToggleRequest, QuoteOut
from app.services.auth_service import get_current_user
from app.services.quote_seed import QUOTE_CATEGORIES

router = APIRouter(prefix="/api/quotes", tags=["quotes"])


def _enrich_quote(quote: Quote, fav: FavoriteQuote | None) -> QuoteOut:
    return QuoteOut(
        id=quote.id,
        text=quote.text,
        author=quote.author,
        category=quote.category,
        is_original=quote.is_original,
        is_favorite=fav is not None,
        saved_to_my_space=fav.saved_to_my_space if fav else False,
    )


@router.get("/categories", response_model=List[str])
def list_categories():
    return QUOTE_CATEGORIES


@router.get("/random", response_model=QuoteOut)
def get_random_quote(
    category: Optional[str] = Query(default=None),
    exclude_id: Optional[int] = Query(default=None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    query = db.query(Quote)
    if category and category != "All":
        query = query.filter(Quote.category == category)

    quotes = query.all()
    if not quotes:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="No quotes found for this category.")

    candidates = [q for q in quotes if q.id != exclude_id] or quotes
    chosen = random.choice(candidates)

    fav = (
        db.query(FavoriteQuote)
        .filter(FavoriteQuote.user_id == current_user.id, FavoriteQuote.quote_id == chosen.id)
        .first()
    )
    return _enrich_quote(chosen, fav)


@router.get("/favorites", response_model=List[FavoriteQuoteOut])
def list_favorite_quotes(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    favorites = (
        db.query(FavoriteQuote)
        .options(joinedload(FavoriteQuote.quote))
        .filter(FavoriteQuote.user_id == current_user.id)
        .order_by(desc(FavoriteQuote.created_at))
        .all()
    )
    return [
        FavoriteQuoteOut(
            id=f.id,
            quote_id=f.quote_id,
            saved_to_my_space=f.saved_to_my_space,
            created_at=f.created_at,
            quote=_enrich_quote(f.quote, f),
        )
        for f in favorites
    ]


@router.post("/{quote_id}/favorite", response_model=QuoteOut)
def favorite_quote(
    quote_id: int,
    payload: FavoriteToggleRequest | None = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    quote = db.query(Quote).filter(Quote.id == quote_id).first()
    if not quote:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Quote not found.")

    fav = (
        db.query(FavoriteQuote)
        .filter(FavoriteQuote.user_id == current_user.id, FavoriteQuote.quote_id == quote_id)
        .first()
    )
    save_flag = payload.saved_to_my_space if (payload and payload.saved_to_my_space is not None) else True

    if fav:
        fav.saved_to_my_space = save_flag
    else:
        fav = FavoriteQuote(
            user_id=current_user.id,
            quote_id=quote_id,
            saved_to_my_space=save_flag,
        )
        db.add(fav)
    db.commit()
    db.refresh(fav)
    return _enrich_quote(quote, fav)


@router.delete("/{quote_id}/favorite", response_model=QuoteOut)
def unfavorite_quote(
    quote_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    quote = db.query(Quote).filter(Quote.id == quote_id).first()
    if not quote:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Quote not found.")

    fav = (
        db.query(FavoriteQuote)
        .filter(FavoriteQuote.user_id == current_user.id, FavoriteQuote.quote_id == quote_id)
        .first()
    )
    if fav:
        db.delete(fav)
        db.commit()

    return _enrich_quote(quote, None)
