from datetime import datetime
from typing import Literal, Optional

from pydantic import BaseModel, ConfigDict, Field


RecipientType = Literal[
    "someone_missed",
    "upset_with",
    "past_self",
    "future_self",
    "other",
]


class UnsentLetterCreate(BaseModel):
    recipient_name: Optional[str] = Field(default=None, max_length=160)
    recipient_type: RecipientType = "other"
    title: Optional[str] = Field(default=None, max_length=255)
    content: str = Field(..., min_length=1, max_length=100000)


class UnsentLetterUpdate(BaseModel):
    recipient_name: Optional[str] = Field(default=None, max_length=160)
    recipient_type: Optional[RecipientType] = None
    title: Optional[str] = Field(default=None, max_length=255)
    content: Optional[str] = Field(default=None, min_length=1, max_length=100000)


class UnsentLetterOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    recipient_name: Optional[str]
    recipient_type: str
    title: Optional[str]
    content: str
    created_at: datetime
    updated_at: datetime


class FutureLetterCreate(BaseModel):
    title: Optional[str] = Field(default=None, max_length=255)
    content: str = Field(..., min_length=1, max_length=100000)
    unlock_date: datetime


class FutureLetterOut(BaseModel):
    id: int
    user_id: int
    title: Optional[str]
    content: Optional[str]
    unlock_date: datetime
    is_unlocked: bool
    created_at: datetime
    updated_at: datetime
