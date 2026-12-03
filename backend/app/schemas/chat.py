from datetime import datetime
from typing import List, Literal, Optional

from pydantic import BaseModel, ConfigDict, Field


ChatMode = Literal["listen", "think"]


class ConversationCreate(BaseModel):
    title: Optional[str] = Field(default="A quiet conversation", max_length=255)
    mode: ChatMode = "listen"


class ConversationUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=1, max_length=255)
    mode: Optional[ChatMode] = None


class ChatMessageOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    conversation_id: int
    role: str
    content: str
    created_at: datetime


class ConversationOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    title: str
    mode: str
    created_at: datetime
    updated_at: datetime


class ConversationDetailOut(ConversationOut):
    messages: List[ChatMessageOut] = []


class SendMessageRequest(BaseModel):
    content: str = Field(..., min_length=1, max_length=15000)
    mode: Optional[ChatMode] = None
    shared_journal_entry_id: Optional[int] = None


class SendMessageResponse(BaseModel):
    user_message: ChatMessageOut
    assistant_message: ChatMessageOut
    ai_configured: bool


class SavedAIResponseCreate(BaseModel):
    conversation_id: Optional[int] = None
    message_id: Optional[int] = None
    content: str = Field(..., min_length=1, max_length=15000)
    is_favorite: bool = False


class SavedAIResponseUpdate(BaseModel):
    is_favorite: bool


class SavedAIResponseOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    conversation_id: Optional[int]
    message_id: Optional[int]
    content: str
    is_favorite: bool
    created_at: datetime
