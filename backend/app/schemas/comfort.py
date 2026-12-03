from datetime import datetime
from typing import Literal, Optional

from pydantic import BaseModel, ConfigDict, Field


ComfortItemType = Literal[
    "song",
    "quote",
    "photo",
    "reminder",
    "memory",
    "kind_message",
    "other",
]


class ComfortItemCreate(BaseModel):
    item_type: ComfortItemType = "other"
    title: str = Field(..., min_length=1, max_length=255)
    content: Optional[str] = Field(default=None, max_length=20000)
    url_or_ref: Optional[str] = Field(default=None, max_length=500)
    image_path: Optional[str] = Field(default=None, max_length=500)


class ComfortItemUpdate(BaseModel):
    item_type: Optional[ComfortItemType] = None
    title: Optional[str] = Field(default=None, min_length=1, max_length=255)
    content: Optional[str] = Field(default=None, max_length=20000)
    url_or_ref: Optional[str] = Field(default=None, max_length=500)
    image_path: Optional[str] = Field(default=None, max_length=500)


class ComfortItemOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    item_type: str
    title: str
    content: Optional[str]
    url_or_ref: Optional[str]
    image_path: Optional[str]
    created_at: datetime
    updated_at: datetime
