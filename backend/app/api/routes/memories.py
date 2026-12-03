import random
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import desc
from sqlalchemy.orm import Session

from app.db.base import get_db
from app.models.models import SavedMemory, User
from app.schemas.memories import MemoryCreate, MemoryOut, MemoryUpdate
from app.services.auth_service import get_current_user
from app.services.upload_service import delete_stored_image

router = APIRouter(prefix="/api/memories", tags=["memories"])


@router.get("", response_model=List[MemoryOut])
def list_memories(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return (
        db.query(SavedMemory)
        .filter(SavedMemory.user_id == current_user.id)
        .order_by(desc(SavedMemory.created_at))
        .all()
    )


@router.get("/random", response_model=MemoryOut)
def get_random_memory(
    exclude_id: Optional[int] = Query(default=None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    memories = db.query(SavedMemory).filter(SavedMemory.user_id == current_user.id).all()
    if not memories:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="No saved memories yet.")
    candidates = [m for m in memories if m.id != exclude_id] or memories
    return random.choice(candidates)


@router.post("", response_model=MemoryOut, status_code=status.HTTP_201_CREATED)
def create_memory(
    payload: MemoryCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    memory = SavedMemory(
        user_id=current_user.id,
        title=payload.title.strip() if payload.title else None,
        content=payload.content.strip(),
        category_tag=payload.category_tag.strip() if payload.category_tag else None,
        image_path=payload.image_path,
    )
    db.add(memory)
    db.commit()
    db.refresh(memory)
    return memory


@router.patch("/{memory_id}", response_model=MemoryOut)
def update_memory(
    memory_id: int,
    payload: MemoryUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    memory = (
        db.query(SavedMemory)
        .filter(SavedMemory.id == memory_id, SavedMemory.user_id == current_user.id)
        .first()
    )
    if not memory:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Memory not found.")

    if "title" in payload.model_fields_set:
        memory.title = payload.title.strip() if payload.title else None
    if payload.content is not None:
        memory.content = payload.content.strip()
    if "category_tag" in payload.model_fields_set:
        memory.category_tag = payload.category_tag.strip() if payload.category_tag else None
    if "image_path" in payload.model_fields_set:
        if memory.image_path and memory.image_path != payload.image_path:
            delete_stored_image(current_user.id, memory.image_path)
        memory.image_path = payload.image_path

    db.commit()
    db.refresh(memory)
    return memory


@router.delete("/{memory_id}", status_code=status.HTTP_200_OK)
def delete_memory(
    memory_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    memory = (
        db.query(SavedMemory)
        .filter(SavedMemory.id == memory_id, SavedMemory.user_id == current_user.id)
        .first()
    )
    if not memory:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Memory not found.")

    delete_stored_image(current_user.id, memory.image_path)
    db.delete(memory)
    db.commit()
    return {"message": "Memory deleted."}
