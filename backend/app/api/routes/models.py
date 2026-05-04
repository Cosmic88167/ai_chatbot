from fastapi import APIRouter, Depends
from typing import List
from app.models.schemas import ModelInfo
from app.services.gemini_service import gemini_service
from app.utils.auth import get_current_user
from app.models.database import User

router = APIRouter(prefix="/models", tags=["Models"])


@router.get("", response_model=List[ModelInfo])
async def list_models(current_user: User = Depends(get_current_user)):
    """List all available models."""
    models = gemini_service.list_models()
    return [
        ModelInfo(
            id=model["name"],
            name=model["display_name"],
            description=model["description"],
            max_tokens=model["max_tokens"],
            supports_vision=model["supports_vision"],
            supports_streaming=model["supports_streaming"],
        )
        for model in models
    ]


@router.get("/{model_id}", response_model=ModelInfo)
async def get_model(model_id: str, current_user: User = Depends(get_current_user)):
    """Get information about a specific model."""
    model_info = gemini_service.get_model_info(model_id)
    
    if not model_info:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Model not found")
    
    return ModelInfo(
        id=model_info["name"],
        name=model_info["display_name"],
        description=model_info["description"],
        max_tokens=model_info["max_tokens"],
        supports_vision=model_info["supports_vision"],
        supports_streaming=model_info["supports_streaming"],
    )
