from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import desc
from sqlalchemy.orm import Session

from app.db.base import get_db
from app.models.models import ComfortItem, User
from app.schemas.comfort import ComfortItemCreate, ComfortItemOut, ComfortItemUpdate
from app.services.auth_service import get_current_user
from app.services.upload_service import delete_stored_image

router = APIRouter(prefix="/api/comfort", tags=["comfort"])


@router.get("", response_model=List[ComfortItemOut])
def list_comfort_items(
    item_type: Optional[str] = Query(default=None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    query = db.query(ComfortItem).filter(ComfortItem.user_id == current_user.id)
    if item_type and item_type != "all":
        query = query.filter(ComfortItem.item_type == item_type)
    return query.order_by(desc(ComfortItem.created_at)).all()


@router.post("", response_model=ComfortItemOut, status_code=status.HTTP_201_CREATED)
def create_comfort_item(
    payload: ComfortItemCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    item = ComfortItem(
        user_id=current_user.id,
        item_type=payload.item_type,
        title=payload.title.strip(),
        content=payload.content.strip() if payload.content else None,
        url_or_ref=payload.url_or_ref.strip() if payload.url_or_ref else None,
        image_path=payload.image_path,
    )
    db.add(item)
    db.commit()
    db.refresh(item)
    return item


@router.patch("/{item_id}", response_model=ComfortItemOut)
def update_comfort_item(
    item_id: int,
    payload: ComfortItemUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    item = (
        db.query(ComfortItem)
        .filter(ComfortItem.id == item_id, ComfortItem.user_id == current_user.id)
        .first()
    )
    if not item:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Comfort item not found.")

    if payload.item_type is not None:
        item.item_type = payload.item_type
    if payload.title is not None:
        item.title = payload.title.strip()
    if "content" in payload.model_fields_set:
        item.content = payload.content.strip() if payload.content else None
    if "url_or_ref" in payload.model_fields_set:
        item.url_or_ref = payload.url_or_ref.strip() if payload.url_or_ref else None
    if "image_path" in payload.model_fields_set:
        if item.image_path and item.image_path != payload.image_path:
            delete_stored_image(current_user.id, item.image_path)
        item.image_path = payload.image_path

    db.commit()
    db.refresh(item)
    return item


@router.delete("/{item_id}", status_code=status.HTTP_200_OK)
def delete_comfort_item(
    item_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    item = (
        db.query(ComfortItem)
        .filter(ComfortItem.id == item_id, ComfortItem.user_id == current_user.id)
        .first()
    )
    if not item:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Comfort item not found.")

    delete_stored_image(current_user.id, item.image_path)
    db.delete(item)
    db.commit()
    return {"message": "Comfort item deleted."}
