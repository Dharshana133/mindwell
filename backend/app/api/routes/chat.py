from typing import List

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import desc
from sqlalchemy.orm import Session

from app.db.base import get_db
from app.models.models import ChatConversation, ChatMessage, JournalEntry, SavedAIResponse, User
from app.schemas.chat import (
    ChatMessageOut,
    ConversationCreate,
    ConversationDetailOut,
    ConversationOut,
    ConversationUpdate,
    SavedAIResponseCreate,
    SavedAIResponseOut,
    SavedAIResponseUpdate,
    SendMessageRequest,
    SendMessageResponse,
)
from app.schemas.journal import JournalOut
from app.services.ai_service import get_ai_provider
from app.services.auth_service import get_current_user

router = APIRouter(prefix="/api/chat", tags=["chat"])


def _get_owned_conversation(db: Session, conversation_id: int, user_id: int) -> ChatConversation:
    convo = (
        db.query(ChatConversation)
        .filter(ChatConversation.id == conversation_id, ChatConversation.user_id == user_id)
        .first()
    )
    if not convo:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Conversation not found.")
    return convo


@router.get("/conversations", response_model=List[ConversationOut])
def list_conversations(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return (
        db.query(ChatConversation)
        .filter(ChatConversation.user_id == current_user.id)
        .order_by(desc(ChatConversation.updated_at))
        .all()
    )


@router.post("/conversations", response_model=ConversationDetailOut, status_code=status.HTTP_201_CREATED)
def create_conversation(
    payload: ConversationCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    convo = ChatConversation(
        user_id=current_user.id,
        title=(payload.title or "A quiet conversation").strip(),
        mode=payload.mode,
    )
    db.add(convo)
    db.commit()
    db.refresh(convo)
    return convo


@router.get("/conversations/{conversation_id}", response_model=ConversationDetailOut)
def get_conversation(
    conversation_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return _get_owned_conversation(db, conversation_id, current_user.id)


@router.patch("/conversations/{conversation_id}", response_model=ConversationOut)
def update_conversation(
    conversation_id: int,
    payload: ConversationUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    convo = _get_owned_conversation(db, conversation_id, current_user.id)
    if payload.title is not None:
        convo.title = payload.title.strip()
    if payload.mode is not None:
        convo.mode = payload.mode
    db.commit()
    db.refresh(convo)
    return convo


@router.delete("/conversations/{conversation_id}", status_code=status.HTTP_200_OK)
def delete_conversation(
    conversation_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    convo = _get_owned_conversation(db, conversation_id, current_user.id)
    db.delete(convo)
    db.commit()
    return {"message": "Conversation deleted."}


@router.delete("/conversations/{conversation_id}/messages", status_code=status.HTTP_200_OK)
def clear_conversation_history(
    conversation_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    convo = _get_owned_conversation(db, conversation_id, current_user.id)
    db.query(ChatMessage).filter(
        ChatMessage.conversation_id == convo.id,
        ChatMessage.user_id == current_user.id,
    ).delete()
    db.commit()
    return {"message": "Chat history cleared."}


@router.post("/conversations/{conversation_id}/messages", response_model=SendMessageResponse)
def send_message(
    conversation_id: int,
    payload: SendMessageRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    convo = _get_owned_conversation(db, conversation_id, current_user.id)
    active_mode = payload.mode or convo.mode
    if payload.mode and payload.mode != convo.mode:
        convo.mode = payload.mode

    shared_context = None
    if payload.shared_journal_entry_id is not None:
        entry = (
            db.query(JournalEntry)
            .filter(
                JournalEntry.id == payload.shared_journal_entry_id,
                JournalEntry.user_id == current_user.id,
            )
            .first()
        )
        if not entry:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Selected journal entry was not found.",
            )
        title_line = f"Title: {entry.title}\n" if entry.title else ""
        shared_context = f"{title_line}{entry.content}"

    user_msg = ChatMessage(
        conversation_id=convo.id,
        user_id=current_user.id,
        role="user",
        content=payload.content.strip(),
    )
    db.add(user_msg)
    db.flush()

    # Auto-title new default conversations from the first user message
    if convo.title == "A quiet conversation":
        snippet = user_msg.content.replace("\n", " ").strip()
        convo.title = (snippet[:48] + "...") if len(snippet) > 48 else snippet

    recent_messages = (
        db.query(ChatMessage)
        .filter(ChatMessage.conversation_id == convo.id)
        .order_by(ChatMessage.created_at.asc())
        .all()
    )
    history_payload = [{"role": m.role, "content": m.content} for m in recent_messages[-20:]]

    provider = get_ai_provider()
    reply_text = provider.generate_reply(
        history=history_payload,
        mode=active_mode,
        shared_journal_context=shared_context,
    )

    assistant_msg = ChatMessage(
        conversation_id=convo.id,
        user_id=current_user.id,
        role="assistant",
        content=reply_text,
    )
    db.add(assistant_msg)
    db.commit()
    db.refresh(user_msg)
    db.refresh(assistant_msg)

    return SendMessageResponse(
        user_message=ChatMessageOut.model_validate(user_msg),
        assistant_message=ChatMessageOut.model_validate(assistant_msg),
        ai_configured=provider.is_configured(),
    )


@router.post("/conversations/{conversation_id}/save-to-journal", response_model=JournalOut, status_code=status.HTTP_201_CREATED)
def save_conversation_to_journal(
    conversation_id: int,
    message_id: int | None = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    convo = _get_owned_conversation(db, conversation_id, current_user.id)

    if message_id is not None:
        msg = (
            db.query(ChatMessage)
            .filter(
                ChatMessage.id == message_id,
                ChatMessage.conversation_id == convo.id,
                ChatMessage.user_id == current_user.id,
            )
            .first()
        )
        if not msg:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Message not found.")
        content = msg.content
        title = f"From Talk it out: {convo.title}"
    else:
        messages = (
            db.query(ChatMessage)
            .filter(ChatMessage.conversation_id == convo.id, ChatMessage.user_id == current_user.id)
            .order_by(ChatMessage.created_at.asc())
            .all()
        )
        if not messages:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="This conversation has no messages to save yet.",
            )
        lines = [
            f"{'Me' if m.role == 'user' else 'Mindwell'}: {m.content}"
            for m in messages
        ]
        content = "\n\n".join(lines)
        title = f"Talk it out: {convo.title}"

    entry = JournalEntry(
        user_id=current_user.id,
        title=title[:255],
        content=content,
        is_quick_vent=False,
        source="chat",
    )
    db.add(entry)
    db.commit()
    db.refresh(entry)
    return entry


# --- Saved AI Responses ("Words I Needed") ---


@router.get("/saved-responses", response_model=List[SavedAIResponseOut])
def list_saved_responses(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return (
        db.query(SavedAIResponse)
        .filter(SavedAIResponse.user_id == current_user.id)
        .order_by(desc(SavedAIResponse.created_at))
        .all()
    )


@router.post("/saved-responses", response_model=SavedAIResponseOut, status_code=status.HTTP_201_CREATED)
def save_ai_response(
    payload: SavedAIResponseCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if payload.conversation_id is not None:
        _get_owned_conversation(db, payload.conversation_id, current_user.id)

    saved = SavedAIResponse(
        user_id=current_user.id,
        conversation_id=payload.conversation_id,
        message_id=payload.message_id,
        content=payload.content.strip(),
        is_favorite=payload.is_favorite,
    )
    db.add(saved)
    db.commit()
    db.refresh(saved)
    return saved


@router.patch("/saved-responses/{response_id}", response_model=SavedAIResponseOut)
def update_saved_response(
    response_id: int,
    payload: SavedAIResponseUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    saved = (
        db.query(SavedAIResponse)
        .filter(SavedAIResponse.id == response_id, SavedAIResponse.user_id == current_user.id)
        .first()
    )
    if not saved:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Saved response not found.")
    saved.is_favorite = payload.is_favorite
    db.commit()
    db.refresh(saved)
    return saved


@router.delete("/saved-responses/{response_id}", status_code=status.HTTP_200_OK)
def delete_saved_response(
    response_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    saved = (
        db.query(SavedAIResponse)
        .filter(SavedAIResponse.id == response_id, SavedAIResponse.user_id == current_user.id)
        .first()
    )
    if not saved:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Saved response not found.")
    db.delete(saved)
    db.commit()
    return {"message": "Saved response deleted."}
