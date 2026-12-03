from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict


class QuoteOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    text: str
    author: str
    category: str
    is_original: bool
    is_favorite: bool = False
    saved_to_my_space: bool = False


class FavoriteQuoteOut(BaseModel):
    id: int
    quote_id: int
    saved_to_my_space: bool
    created_at: datetime
    quote: QuoteOut


class FavoriteToggleRequest(BaseModel):
    saved_to_my_space: Optional[bool] = True
