from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import StreamingResponse
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from typing import List, Optional
import json

from app.core.database import get_db
from app.core.config import settings
from app.models.database import User, Conversation, Message
from app.models.schemas import (
    ChatMessage,
    ChatResponse,
    MessageResponse,
    ConversationCreate,
    ConversationResponse,
    ConversationUpdate,
)
from app.services.gemini_service import gemini_service
from app.utils.auth import get_current_user

router = APIRouter(prefix="/chat", tags=["Chat"])


@router.post("/completions", response_model=ChatResponse)
async def chat_completions(
    chat_message: ChatMessage,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Send a chat message and get a non-streaming response."""
    # Get or create conversation
    conversation = None
    if chat_message.conversation_id:
        result = await db.execute(
            select(Conversation).where(
                Conversation.id == chat_message.conversation_id,
                Conversation.user_id == current_user.id,
            )
        )
        conversation = result.scalar_one_or_none()
    
    if not conversation:
        # Create new conversation
        conversation = Conversation(
            user_id=current_user.id,
            title=chat_message.message[:50] + "..." if len(chat_message.message) > 50 else chat_message.message,
            model=chat_message.model or current_user.default_model,
            system_prompt=chat_message.system_prompt or current_user.system_prompt,
        )
        db.add(conversation)
        await db.commit()
        await db.refresh(conversation)
    
    # Save user message
    user_message = Message(
        conversation_id=conversation.id,
        role="user",
        content=chat_message.message,
        model=chat_message.model or conversation.model,
    )
    db.add(user_message)
    await db.commit()
    await db.refresh(user_message)
    
    # Get conversation history
    result = await db.execute(
        select(Message)
        .where(Message.conversation_id == conversation.id)
        .order_by(Message.created_at)
    )
    messages = result.scalars().all()
    
    # Build content for Gemini
    contents = []
    for msg in messages:
        contents.append({
            "role": "model" if msg.role == "assistant" else msg.role,
            "parts": [{"text": msg.content}],
        })
    
    # Generate response
    generation_config = {
        "temperature": chat_message.temperature,
        "max_tokens": chat_message.max_tokens,
    }
    
    try:
        response = await gemini_service.generate_content(
            contents=contents,
            model=chat_message.model or conversation.model,
            generation_config=generation_config,
            system_instruction=chat_message.system_prompt or conversation.system_prompt,
        )
        
        response_text = response.text
        
        # Save assistant message
        assistant_message = Message(
            conversation_id=conversation.id,
            role="assistant",
            content=response_text,
            model=chat_message.model or conversation.model,
            metadata={"finish_reason": response.finish_reason},
        )
        db.add(assistant_message)
        await db.commit()
        
        return ChatResponse(
            message=response_text,
            conversation_id=conversation.id,
            message_id=assistant_message.id,
            model=chat_message.model or conversation.model,
            finish_reason=response.finish_reason,
            usage={"prompt_tokens": 0, "completion_tokens": 0, "total_tokens": 0},
        )
    
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error generating response: {str(e)}",
        )


@router.post("/completions/stream")
async def chat_completions_stream(
    chat_message: ChatMessage,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Send a chat message and get a streaming response."""
    # Get or create conversation
    conversation = None
    if chat_message.conversation_id:
        result = await db.execute(
            select(Conversation).where(
                Conversation.id == chat_message.conversation_id,
                Conversation.user_id == current_user.id,
            )
        )
        conversation = result.scalar_one_or_none()
    
    if not conversation:
        # Create new conversation
        conversation = Conversation(
            user_id=current_user.id,
            title=chat_message.message[:50] + "..." if len(chat_message.message) > 50 else chat_message.message,
            model=chat_message.model or current_user.default_model,
            system_prompt=chat_message.system_prompt or current_user.system_prompt,
        )
        db.add(conversation)
        await db.commit()
        await db.refresh(conversation)
    
    # Save user message
    user_message = Message(
        conversation_id=conversation.id,
        role="user",
        content=chat_message.message,
        model=chat_message.model or conversation.model,
    )
    db.add(user_message)
    await db.commit()
    await db.refresh(user_message)
    
    # Get conversation history
    result = await db.execute(
        select(Message)
        .where(Message.conversation_id == conversation.id)
        .order_by(Message.created_at)
    )
    messages = result.scalars().all()
    
    # Build content for Gemini
    contents = []
    for msg in messages:
        contents.append({
            "role": "model" if msg.role == "assistant" else msg.role,
            "parts": [{"text": msg.content}],
        })
    
    # Generate response
    generation_config = {
        "temperature": chat_message.temperature,
        "max_tokens": chat_message.max_tokens,
    }
    
    async def generate():
        full_response = ""
        message_id = None
        
        try:
            async for chunk in gemini_service.stream_content(
                contents=contents,
                model=chat_message.model or conversation.model,
                generation_config=generation_config,
                system_instruction=chat_message.system_prompt or conversation.system_prompt,
            ):
                full_response += chunk
                yield f"data: {json.dumps({'text': chunk})}\n\n"
            
            # Save assistant message after streaming
            assistant_message = Message(
                conversation_id=conversation.id,
                role="assistant",
                content=full_response,
                model=chat_message.model or conversation.model,
                metadata={"finish_reason": "stop"},
            )
            db.add(assistant_message)
            await db.commit()
            message_id = assistant_message.id
            
            # Send final message
            yield f"data: {json.dumps({'done': True, 'conversation_id': conversation.id, 'message_id': message_id, 'model': chat_message.model or conversation.model})}\n\n"
        
        except Exception as e:
            yield f"data: {json.dumps({'error': str(e)})}\n\n"
    
    return StreamingResponse(
        generate(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )


@router.get("/conversations", response_model=List[ConversationResponse])
async def get_conversations(
    skip: int = 0,
    limit: int = 50,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get all conversations for the current user."""
    result = await db.execute(
        select(Conversation)
        .where(Conversation.user_id == current_user.id, Conversation.is_archived == False)
        .order_by(Conversation.updated_at.desc())
        .offset(skip)
        .limit(limit)
    )
    conversations = result.scalars().all()
    return conversations


@router.post("/conversations", response_model=ConversationResponse)
async def create_conversation(
    conversation_data: ConversationCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Create a new conversation."""
    conversation = Conversation(
        user_id=current_user.id,
        title=conversation_data.title,
        model=conversation_data.model or current_user.default_model,
        system_prompt=conversation_data.system_prompt,
    )
    db.add(conversation)
    await db.commit()
    await db.refresh(conversation)
    return conversation


@router.get("/conversations/{conversation_id}", response_model=ConversationResponse)
async def get_conversation(
    conversation_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get a specific conversation."""
    result = await db.execute(
        select(Conversation).where(
            Conversation.id == conversation_id,
            Conversation.user_id == current_user.id,
        )
    )
    conversation = result.scalar_one_or_none()
    
    if not conversation:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Conversation not found",
        )
    
    return conversation


@router.put("/conversations/{conversation_id}", response_model=ConversationResponse)
async def update_conversation(
    conversation_id: int,
    conversation_data: ConversationUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Update a conversation."""
    result = await db.execute(
        select(Conversation).where(
            Conversation.id == conversation_id,
            Conversation.user_id == current_user.id,
        )
    )
    conversation = result.scalar_one_or_none()
    
    if not conversation:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Conversation not found",
        )
    
    if conversation_data.title is not None:
        conversation.title = conversation_data.title
    if conversation_data.is_archived is not None:
        conversation.is_archived = conversation_data.is_archived
    
    await db.commit()
    await db.refresh(conversation)
    return conversation


@router.delete("/conversations/{conversation_id}")
async def delete_conversation(
    conversation_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Delete a conversation."""
    result = await db.execute(
        select(Conversation).where(
            Conversation.id == conversation_id,
            Conversation.user_id == current_user.id,
        )
    )
    conversation = result.scalar_one_or_none()
    
    if not conversation:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Conversation not found",
        )
    
    # Delete messages first
    await db.execute(
        Message.__table__.delete().where(Message.conversation_id == conversation_id)
    )
    
    # Delete conversation
    await db.delete(conversation)
    await db.commit()
    
    return {"message": "Conversation deleted successfully"}


@router.get("/conversations/{conversation_id}/messages", response_model=List[MessageResponse])
async def get_conversation_messages(
    conversation_id: int,
    skip: int = 0,
    limit: int = 100,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get messages for a specific conversation."""
    # Verify conversation belongs to user
    result = await db.execute(
        select(Conversation).where(
            Conversation.id == conversation_id,
            Conversation.user_id == current_user.id,
        )
    )
    conversation = result.scalar_one_or_none()
    
    if not conversation:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Conversation not found",
        )
    
    # Get messages
    result = await db.execute(
        select(Message)
        .where(Message.conversation_id == conversation_id)
        .order_by(Message.created_at)
        .offset(skip)
        .limit(limit)
    )
    messages = result.scalars().all()
    return messages
