import re
import uuid
from pathlib import Path
from typing import Optional

from fastapi import HTTPException, UploadFile, status

from app.core.config import get_settings


ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp", ".gif"}
ALLOWED_CONTENT_TYPES = {"image/jpeg", "image/png", "image/webp", "image/gif"}
FILENAME_PATTERN = re.compile(r"^[a-zA-Z0-9_-]+\.(jpg|jpeg|png|webp|gif)$")


async def save_user_image(user_id: int, file: UploadFile) -> str:
    """Validate and save an uploaded image scoped to a user directory."""
    settings = get_settings()

    if not file.filename:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Missing filename.")

    ext = Path(file.filename).suffix.lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only JPG, PNG, WebP, and GIF images are supported.",
        )

    if file.content_type and file.content_type.lower() not in ALLOWED_CONTENT_TYPES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid image content type.",
        )

    content = await file.read()
    if len(content) == 0:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Uploaded file is empty.")
    if len(content) > settings.max_upload_bytes:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"Image exceeds the {settings.MAX_UPLOAD_SIZE_MB} MB size limit.",
        )

    user_dir = settings.upload_path / f"user_{user_id}"
    user_dir.mkdir(parents=True, exist_ok=True)
    safe_filename = f"{uuid.uuid4().hex}{ext}"
    destination = user_dir / safe_filename
    destination.write_bytes(content)
    return f"user_{user_id}/{safe_filename}"


def resolve_user_image_path(user_id: int, stored_path: str) -> Path:
    """Resolve an image path ensuring the authenticated user owns it and no traversal occurs."""
    settings = get_settings()
    expected_prefix = f"user_{user_id}/"
    if not stored_path or not stored_path.startswith(expected_prefix):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied.")

    filename = stored_path[len(expected_prefix) :]
    if not FILENAME_PATTERN.match(filename):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid file path.")

    full_path = (settings.upload_path / f"user_{user_id}" / filename).resolve()
    base_dir = (settings.upload_path / f"user_{user_id}").resolve()
    if base_dir not in full_path.parents or not full_path.is_file():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Image not found.")
    return full_path


def delete_stored_image(user_id: int, stored_path: Optional[str]) -> None:
    """Safely remove a stored user image if it exists."""
    if not stored_path:
        return
    try:
        path = resolve_user_image_path(user_id, stored_path)
        path.unlink(missing_ok=True)
    except HTTPException:
        pass
