from pydantic import BaseModel,EmailStr,Field
from typing import Optional,List,Dict,Any
from datetime import datetime


# User schemas
class UserBase(BaseModel):
    email: EmailStr
    username: str = Field(..., min_length=3, max_length=100)


class UserCreate(UserBase):
    password: str = Field(..., min_length=6)


class UserUpdate(BaseModel):
    email: Optional[EmailStr] = None
    username: Optional[str] = None
    full_name: Optional[str] = None
    default_model: Optional[str] = None
    temperature: Optional[float] = None
    max_tokens: Optional[int] = None
    system_prompt: Optional[str] = None


class UserResponse(UserBase):
    id: int
    full_name: Optional[str] = None
    is_active: bool
    is_verified: bool
    default_model: str
    temperature: float
    max_tokens: int
    system_prompt: str
    created_at: datetime
    
    class Config:
        from_attributes = True


# Auth schemas
class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"


class TokenData(BaseModel):
    user_id: Optional[int] = None


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


# Conversation schemas
class ConversationBase(BaseModel):
    title: str = "New Chat"
    model: str = "gemini-2.0-flash"
    system_prompt: Optional[str] = None


class ConversationCreate(ConversationBase):
    pass


class ConversationUpdate(BaseModel):
    title: Optional[str] = None
    is_archived: Optional[bool] = None


class ConversationResponse(ConversationBase):
    id: int
    user_id: int
    is_archived: bool
    created_at: datetime
    updated_at: datetime
    
    class Config:
        from_attributes = True


# Message schemas
class MessageBase(BaseModel):
    role: str
    content: str


class MessageCreate(MessageBase):
    conversation_id: int


class MessageResponse(MessageBase):
    id: int
    conversation_id: int
    model: Optional[str] = None
    metadata: Dict[str, Any] = Field(default_factory=dict, alias="msg_metadata")
    tokens: Optional[int] = None
    created_at: datetime
    
    class Config:
        from_attributes = True


# Chat schemas
class ChatMessage(BaseModel):
    message: str
    conversation_id: Optional[int] = None
    model: Optional[str] = None
    temperature: Optional[float] = Field(default=0.7, ge=0.0, le=2.0)
    max_tokens: Optional[int] = Field(default=2048, ge=1, le=100000)
    system_prompt: Optional[str] = None
    stream: bool = True


class ChatResponse(BaseModel):
    message: str
    conversation_id: int
    message_id: int
    model: str
    finish_reason: str
    usage: Optional[Dict[str, Any]] = None


# Tool schemas
class ToolCall(BaseModel):
    name: str
    arguments: Dict[str, Any] = {}


class ToolResult(BaseModel):
    tool_call_id: str
    output: str
    is_error: bool = False


# File schemas
class FileBase(BaseModel):
    filename: str
    file_type: Optional[str] = None


class FileCreate(FileBase):
    conversation_id: Optional[int] = None


class FileResponse(FileBase):
    id: int
    user_id: int
    conversation_id: Optional[int] = None
    file_path: str
    file_size: int
    created_at: datetime
    
    class Config:
        from_attributes = True


# Model schemas
class ModelInfo(BaseModel):
    id: str
    name: str
    description: str
    max_tokens: int
    supports_vision: bool = False
    supports_streaming: bool = True


# Settings schemas
class SettingsUpdate(BaseModel):
    default_model: Optional[str] = None
    temperature: Optional[float] = Field(default=0.7, ge=0.0, le=2.0)
    max_tokens: Optional[int] = Field(default=2048, ge=1, le=100000)
    system_prompt: Optional[str] = None
    api_keys: Optional[Dict[str, str]] = None


class SettingsResponse(BaseModel):
    default_model: str
    temperature: float
    max_tokens: int
    system_prompt: str
    api_keys: Dict[str, str] = {}
    
    class Config:
        from_attributes = True
