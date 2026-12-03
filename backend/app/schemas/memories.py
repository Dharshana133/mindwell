from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field


class MemoryCreate(BaseModel):
    title: Optional[str] = Field(default=None, max_length=255)
    content: str = Field(..., min_length=1, max_length=20000)
    category_tag: Optional[str] = Field(default=None, max_length=80)
    image_path: Optional[str] = Field(default=None, max_length=500)


class MemoryUpdate(BaseModel):
    title: Optional[str] = Field(default=None, max_length=255)
    content: Optional[str] = Field(default=None, min_length=1, max_length=20000)
    category_tag: Optional[str] = Field(default=None, max_length=80)
    image_path: Optional[str] = Field(default=None, max_length=500)


class MemoryOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    title: Optional[str]
    content: str
    category_tag: Optional[str]
    image_path: Optional[str]
    created_at: datetime
    updated_at: datetime
