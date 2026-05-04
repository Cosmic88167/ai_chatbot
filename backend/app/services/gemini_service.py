import google.generativeai as genai
from typing import AsyncGenerator, Optional, Dict, Any, List
from app.core.config import settings

# Configure Gemini
genai.configure(api_key=settings.GOOGLE_API_KEY)

# Model configurations
MODEL_CONFIGS = {
    "gemini-2.0-flash": {
        "name": "gemini-2.0-flash",
        "display_name": "Gemini 2.0 Flash",
        "description": "Fast and capable model for most tasks",
        "max_tokens": 8192,
        "supports_vision": True,
        "supports_streaming": True,
    },
    "gemini-2.0-flash-lite": {
        "name": "gemini-2.0-flash-lite",
        "display_name": "Gemini 2.0 Flash Lite",
        "description": "Lightweight and fast model",
        "max_tokens": 8192,
        "supports_vision": True,
        "supports_streaming": True,
    },
    "gemini-1.5-pro": {
        "name": "gemini-1.5-pro",
        "display_name": "Gemini 1.5 Pro",
        "description": "Advanced model for complex reasoning",
        "max_tokens": 32768,
        "supports_vision": True,
        "supports_streaming": True,
    },
    "gemini-1.5-flash": {
        "name": "gemini-1.5-flash",
        "display_name": "Gemini 1.5 Flash",
        "description": "Fast model with large context",
        "max_tokens": 32768,
        "supports_vision": True,
        "supports_streaming": True,
    },
}


class GeminiService:
    def __init__(self, api_key: Optional[str] = None):
        if api_key:
            genai.configure(api_key=api_key)
        self.default_model = settings.DEFAULT_MODEL
    
    def get_model(self, model_name: str = None) -> genai.GenerativeModel:
        """Get a Gemini model instance."""
        model_name = model_name or self.default_model
        return genai.GenerativeModel(model_name)
    
    async def generate_content(
        self,
        contents: List[Any],
        model: str = None,
        generation_config: Optional[Dict[str, Any]] = None,
        system_instruction: Optional[str] = None,
    ) -> Any:
        """Generate content without streaming."""
        model = model or self.default_model
        
        config = generation_config or {}
        gen_config = {
            "temperature": config.get("temperature", 0.7),
            "max_output_tokens": config.get("max_tokens", 2048),
            "top_p": config.get("top_p", 0.95),
            "top_k": config.get("top_k", 40),
        }
        
        if system_instruction:
            model_instance = genai.GenerativeModel(
                model,
                system_instruction=system_instruction
            )
        else:
            model_instance = genai.GenerativeModel(model)
        
        response = await model_instance.generate_content_async(
            contents,
            generation_config=gen_config,
        )
        
        return response
    
    async def stream_content(
        self,
        contents: List[Any],
        model: str = None,
        generation_config: Optional[Dict[str, Any]] = None,
        system_instruction: Optional[str] = None,
    ) -> AsyncGenerator[str, None]:
        """Generate content with streaming."""
        model = model or self.default_model
        
        config = generation_config or {}
        gen_config = {
            "temperature": config.get("temperature", 0.7),
            "max_output_tokens": config.get("max_tokens", 2048),
            "top_p": config.get("top_p", 0.95),
            "top_k": config.get("top_k", 40),
        }
        
        if system_instruction:
            model_instance = genai.GenerativeModel(
                model,
                system_instruction=system_instruction
            )
        else:
            model_instance = genai.GenerativeModel(model)
        
        response = await model_instance.generate_content_async(
            contents,
            generation_config=gen_config,
            stream=True,
        )
        
        for chunk in response:
            if chunk.text:
                yield chunk.text
    
    async def count_tokens(
        self,
        contents: List[Any],
        model: str = None,
    ) -> int:
        """Count tokens in the content."""
        model = model or self.default_model
        model_instance = self.get_model(model)
        
        result = await model_instance.count_tokens_async(contents)
        return result.total_tokens
    
    def list_models(self) -> List[Dict[str, Any]]:
        """List available models."""
        return list(MODEL_CONFIGS.values())
    
    def get_model_info(self, model_name: str) -> Optional[Dict[str, Any]]:
        """Get model information."""
        return MODEL_CONFIGS.get(model_name)


# Create singleton instance
gemini_service = GeminiService()
