from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.db.base import get_db
from app.models.models import User, UserSettings
from app.schemas.settings import UserSettingsOut, UserSettingsUpdate
from app.services.auth_service import get_current_user

router = APIRouter(prefix="/api/settings", tags=["settings"])


def _get_or_create_settings(db: Session, user: User) -> UserSettings:
    settings = db.query(UserSettings).filter(UserSettings.user_id == user.id).first()
    if not settings:
        settings = UserSettings(
            user_id=user.id,
            daily_reminder_enabled=False,
            daily_reminder_time="20:00",
            preferred_chat_mode="listen",
            gentle_animations=True,
        )
        db.add(settings)
        db.commit()
        db.refresh(settings)
    return settings


@router.get("", response_model=UserSettingsOut)
def get_user_settings(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return _get_or_create_settings(db, current_user)


@router.patch("", response_model=UserSettingsOut)
def update_user_settings(
    payload: UserSettingsUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    settings = _get_or_create_settings(db, current_user)

    if payload.name is not None:
        current_user.name = payload.name.strip()
    if payload.daily_reminder_enabled is not None:
        settings.daily_reminder_enabled = payload.daily_reminder_enabled
    if payload.daily_reminder_time is not None:
        settings.daily_reminder_time = payload.daily_reminder_time
    if payload.preferred_chat_mode is not None:
        settings.preferred_chat_mode = payload.preferred_chat_mode
    if payload.gentle_animations is not None:
        settings.gentle_animations = payload.gentle_animations

    db.commit()
    db.refresh(settings)
    return settings
