from datetime import datetime
from typing import Literal, Optional

from pydantic import BaseModel, ConfigDict, Field


JournalSource = Literal["journal", "quick_vent", "voice", "chat"]


class JournalCreate(BaseModel):
    title: Optional[str] = Field(default=None, max_length=255)
    content: str = Field(..., min_length=1, max_length=100000)
    is_quick_vent: bool = False
    source: JournalSource = "journal"


class JournalUpdate(BaseModel):
    title: Optional[str] = Field(default=None, max_length=255)
    content: Optional[str] = Field(default=None, min_length=1, max_length=100000)


class JournalOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    title: Optional[str]
    content: str
    is_quick_vent: bool
    source: str
    created_at: datetime
    updated_at: datetime
