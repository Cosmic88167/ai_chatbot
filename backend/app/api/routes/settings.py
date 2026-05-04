from fastapi import APIRouter, Depends
from app.models.schemas import SettingsUpdate, SettingsResponse
from app.utils.auth import get_current_user
from app.models.database import User

router = APIRouter(prefix="/settings", tags=["Settings"])


@router.get("", response_model=SettingsResponse)
async def get_settings(current_user: User = Depends(get_current_user)):
    """Get user settings."""
    return SettingsResponse(
        default_model=current_user.default_model,
        temperature=current_user.temperature,
        max_tokens=current_user.max_tokens,
        system_prompt=current_user.system_prompt,
        api_keys=current_user.api_keys or {},
    )


@router.put("", response_model=SettingsResponse)
async def update_settings(
    settings: SettingsUpdate,
    current_user: User = Depends(get_current_user),
):
    """Update user settings."""
    if settings.default_model is not None:
        current_user.default_model = settings.default_model
    if settings.temperature is not None:
        current_user.temperature = settings.temperature
    if settings.max_tokens is not None:
        current_user.max_tokens = settings.max_tokens
    if settings.system_prompt is not None:
        current_user.system_prompt = settings.system_prompt
    if settings.api_keys is not None:
        current_user.api_keys = settings.api_keys
    
    return SettingsResponse(
        default_model=current_user.default_model,
        temperature=current_user.temperature,
        max_tokens=current_user.max_tokens,
        system_prompt=current_user.system_prompt,
        api_keys=current_user.api_keys or {},
    )
