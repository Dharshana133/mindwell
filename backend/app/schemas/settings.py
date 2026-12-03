import re
from datetime import datetime
from typing import Literal, Optional

from pydantic import BaseModel, ConfigDict, Field, field_validator


class UserSettingsOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    daily_reminder_enabled: bool
    daily_reminder_time: str
    preferred_chat_mode: str
    gentle_animations: bool
    updated_at: datetime


class UserSettingsUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=120)
    daily_reminder_enabled: Optional[bool] = None
    daily_reminder_time: Optional[str] = None
    preferred_chat_mode: Optional[Literal["listen", "think"]] = None
    gentle_animations: Optional[bool] = None

    @field_validator("daily_reminder_time")
    @classmethod
    def validate_time_format(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return value
        if not re.match(r"^([01]\d|2[0-3]):[0-5]\d$", value):
            raise ValueError("Reminder time must be in HH:MM 24-hour format")
        return value
