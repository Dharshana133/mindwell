from datetime import date

from fastapi import APIRouter, Depends
from sqlalchemy import desc
from sqlalchemy.orm import Session

from app.db.base import get_db
from app.models.models import (
    ComfortItem,
    FavoriteQuote,
    FutureLetter,
    JournalEntry,
    Quote,
    SavedAIResponse,
    SavedMemory,
    UnsentLetter,
    User,
    UserSettings,
)
from app.schemas.chat import SavedAIResponseOut
from app.schemas.journal import JournalOut
from app.schemas.memories import MemoryOut
from app.schemas.quotes import QuoteOut
from app.schemas.settings import UserSettingsOut
from app.services.auth_service import get_current_user

router = APIRouter(prefix="/api/dashboard", tags=["dashboard"])


@router.get("")
def get_dashboard_overview(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    recent_entries = (
        db.query(JournalEntry)
        .filter(JournalEntry.user_id == current_user.id)
        .order_by(desc(JournalEntry.updated_at))
        .limit(4)
        .all()
    )

    recent_memories = (
        db.query(SavedMemory)
        .filter(SavedMemory.user_id == current_user.id)
        .order_by(desc(SavedMemory.created_at))
        .limit(3)
        .all()
    )

    saved_comfort_message = (
        db.query(SavedAIResponse)
        .filter(SavedAIResponse.user_id == current_user.id)
        .order_by(desc(SavedAIResponse.is_favorite), desc(SavedAIResponse.created_at))
        .first()
    )

    quotes = db.query(Quote).order_by(Quote.id.asc()).all()
    daily_quote_out = None
    if quotes:
        day_index = (date.today().toordinal() + current_user.id) % len(quotes)
        chosen = quotes[day_index]
        fav = (
            db.query(FavoriteQuote)
            .filter(FavoriteQuote.user_id == current_user.id, FavoriteQuote.quote_id == chosen.id)
            .first()
        )
        daily_quote_out = QuoteOut(
            id=chosen.id,
            text=chosen.text,
            author=chosen.author,
            category=chosen.category,
            is_original=chosen.is_original,
            is_favorite=fav is not None,
            saved_to_my_space=fav.saved_to_my_space if fav else False,
        )

    settings = db.query(UserSettings).filter(UserSettings.user_id == current_user.id).first()

    collection_summary = {
        "journal_entries": db.query(JournalEntry).filter(JournalEntry.user_id == current_user.id).count(),
        "unsent_letters": db.query(UnsentLetter).filter(UnsentLetter.user_id == current_user.id).count(),
        "future_letters": db.query(FutureLetter).filter(FutureLetter.user_id == current_user.id).count(),
        "saved_memories": db.query(SavedMemory).filter(SavedMemory.user_id == current_user.id).count(),
        "comfort_items": db.query(ComfortItem).filter(ComfortItem.user_id == current_user.id).count(),
        "words_i_needed": db.query(SavedAIResponse).filter(SavedAIResponse.user_id == current_user.id).count(),
    }

    return {
        "recent_entries": [JournalOut.model_validate(e) for e in recent_entries],
        "recent_memories": [MemoryOut.model_validate(m) for m in recent_memories],
        "saved_comfort_message": (
            SavedAIResponseOut.model_validate(saved_comfort_message) if saved_comfort_message else None
        ),
        "daily_quote": daily_quote_out,
        "settings": UserSettingsOut.model_validate(settings) if settings else None,
        "collection_summary": collection_summary,
    }
