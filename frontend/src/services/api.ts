const API_BASE = '/api'

interface TokenResponse {
  access_token: string
  token_type: string
}

interface UserResponse {
  id: number
  email: string
  username: string
  full_name?: string
  is_active: boolean
  is_verified: boolean
  default_model: string
  temperature: number
  max_tokens: number
  system_prompt: string
}

interface Conversation {
  id: number
  user_id: number
  title: string
  model: string
  system_prompt?: string
  is_archived: boolean
  created_at: string
  updated_at: string
}

interface Message {
  id: number
  conversation_id: number
  role: 'user' | 'assistant' | 'system' | 'tool'
  content: string
  model?: string
  metadata?: Record<string, unknown>
  created_at: string
}

async function getToken(): Promise<string | null> {
  return localStorage.getItem('nexusai_token')
}

async function getHeaders(): Promise<HeadersInit> {
  const token = await getToken()
  return {
    'Content-Type': 'application/json',
    'Authorization': token ? `Bearer ${token}` : '',
  }
}

export const api = {
  // Auth
  async register(email: string, username: string, password: string): Promise<UserResponse> {
    const response = await fetch(`${API_BASE}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, username, password }),
    })
    if (!response.ok) {
      const error = await response.json()
      throw new Error(error.detail || 'Registration failed')
    }
    return response.json()
  },

  async login(email: string, password: string): Promise<TokenResponse> {
    const formData = new URLSearchParams()
    formData.append('username', email)
    formData.append('password', password)

    const response = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: formData,
    })
    if (!response.ok) {
      const error = await response.json()
      throw new Error(error.detail || 'Login failed')
    }
    const data = await response.json()
    localStorage.setItem('nexusai_token', data.access_token)
    return data
  },

  async getMe(): Promise<UserResponse> {
    const response = await fetch(`${API_BASE}/auth/me`, {
      headers: await getHeaders(),
    })
    if (!response.ok) {
      throw new Error('Failed to get user')
    }
    return response.json()
  },

  // Conversations
  async getConversations(): Promise<Conversation[]> {
    const response = await fetch(`${API_BASE}/chat/conversations`, {
      headers: await getHeaders(),
    })
    if (!response.ok) {
      throw new Error('Failed to get conversations')
    }
    return response.json()
  },

  async createConversation(title?: string, model?: string): Promise<Conversation> {
    const response = await fetch(`${API_BASE}/chat/conversations`, {
      method: 'POST',
      headers: await getHeaders(),
      body: JSON.stringify({ title: title || 'New Chat', model }),
    })
    if (!response.ok) {
      throw new Error('Failed to create conversation')
    }
    return response.json()
  },

  async getConversation(id: number): Promise<Conversation> {
    const response = await fetch(`${API_BASE}/chat/conversations/${id}`, {
      headers: await getHeaders(),
    })
    if (!response.ok) {
      throw new Error('Failed to get conversation')
    }
    return response.json()
  },

  async updateConversation(id: number, data: Partial<Conversation>): Promise<Conversation> {
    const response = await fetch(`${API_BASE}/chat/conversations/${id}`, {
      method: 'PUT',
      headers: await getHeaders(),
      body: JSON.stringify(data),
    })
    if (!response.ok) {
      throw new Error('Failed to update conversation')
    }
    return response.json()
  },

  async deleteConversation(id: number): Promise<void> {
    const response = await fetch(`${API_BASE}/chat/conversations/${id}`, {
      method: 'DELETE',
      headers: await getHeaders(),
    })
    if (!response.ok) {
      throw new Error('Failed to delete conversation')
    }
  },

  // Messages
  async getMessages(conversationId: number): Promise<Message[]> {
    const response = await fetch(`${API_BASE}/chat/conversations/${conversationId}/messages`, {
      headers: await getHeaders(),
    })
    if (!response.ok) {
      throw new Error('Failed to get messages')
    }
    return response.json()
  },

  // Chat
  async sendMessage(message: string, conversationId: number): Promise<{
    message: string
    conversation_id: number
    message_id: number
    model: string
    finish_reason: string
  }> {
    const response = await fetch(`${API_BASE}/chat/completions`, {
      method: 'POST',
      headers: await getHeaders(),
      body: JSON.stringify({
        message,
        conversation_id: conversationId,
        stream: false,
      }),
    })
    if (!response.ok) {
      const error = await response.json()
      throw new Error(error.detail || 'Failed to send message')
    }
    return response.json()
  },

  async sendMessageStream(message: string, conversationId: number): Promise<Response> {
    const response = await fetch(`${API_BASE}/chat/completions/stream`, {
      method: 'POST',
      headers: await getHeaders(),
      body: JSON.stringify({
        message,
        conversation_id: conversationId,
        stream: true,
      }),
    })
    if (!response.ok) {
      const error = await response.json()
      throw new Error(error.detail || 'Failed to send message')
    }
    return response
  },

  // Settings
  async getSettings(): Promise<{
    default_model: string
    temperature: number
    max_tokens: number
    system_prompt: string
    api_keys: Record<string, string>
  }> {
    const response = await fetch(`${API_BASE}/settings`, {
      headers: await getHeaders(),
    })
    if (!response.ok) {
      throw new Error('Failed to get settings')
    }
    return response.json()
  },

  async updateSettings(data: {
    default_model?: string
    temperature?: number
    max_tokens?: number
    system_prompt?: string
    api_keys?: Record<string, string>
  }): Promise<{
    default_model: string
    temperature: number
    max_tokens: number
    system_prompt: string
    api_keys: Record<string, string>
  }> {
    const response = await fetch(`${API_BASE}/settings`, {
      method: 'PUT',
      headers: await getHeaders(),
      body: JSON.stringify(data),
    })
    if (!response.ok) {
      throw new Error('Failed to update settings')
    }
    return response.json()
  },

  // Models
  async getModels(): Promise<Array<{
    id: string
    name: string
    description: string
    max_tokens: number
    supports_vision: boolean
    supports_streaming: boolean
  }>> {
    const response = await fetch(`${API_BASE}/models`, {
      headers: await getHeaders(),
    })
    if (!response.ok) {
      throw new Error('Failed to get models')
    }
    return response.json()
  },
}
