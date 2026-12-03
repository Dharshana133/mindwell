from fastapi import APIRouter, Depends, File, UploadFile, status
from fastapi.responses import FileResponse

from app.models.models import User
from app.services.auth_service import get_current_user
from app.services.upload_service import resolve_user_image_path, save_user_image

router = APIRouter(prefix="/api/uploads", tags=["uploads"])


@router.post("/image", status_code=status.HTTP_201_CREATED)
async def upload_image(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
):
    stored_path = await save_user_image(current_user.id, file)
    return {"image_path": stored_path}


@router.get("/{user_folder}/{filename}")
def get_image(
    user_folder: str,
    filename: str,
    current_user: User = Depends(get_current_user),
):
    stored_path = f"{user_folder}/{filename}"
    file_path = resolve_user_image_path(current_user.id, stored_path)
    return FileResponse(path=file_path)
