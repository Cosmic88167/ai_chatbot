import { createContext, useContext, useState, useEffect, ReactNode } from 'react'
import { api } from '../services/api'

export interface Message {
  id: number
  conversation_id: number
  role: 'user' | 'assistant' | 'system' | 'tool'
  content: string
  model?: string
  metadata?: Record<string, unknown>
  created_at: string
}

export interface Conversation {
  id: number
  user_id: number
  title: string
  model: string
  system_prompt?: string
  is_archived: boolean
  created_at: string
  updated_at: string
}

interface ChatContextType {
  conversations: Conversation[]
  currentConversation: Conversation | null
  messages: Message[]
  isLoading: boolean
  isStreaming: boolean
  error: string | null
  setCurrentConversation: (conv: Conversation | null) => void
  createConversation: (title?: string, model?: string) => Promise<Conversation>
  sendMessage: (message: string, stream?: boolean) => Promise<void>
  deleteConversation: (id: number) => Promise<void>
  updateConversation: (id: number, data: Partial<Conversation>) => Promise<void>
  loadConversations: () => Promise<void>
  loadMessages: (conversationId: number) => Promise<void>
  clearError: () => void
}

const ChatContext = createContext<ChatContextType | undefined>(undefined)

export function ChatProvider({ children }: { children: ReactNode }) {
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [currentConversation, setCurrentConversation] = useState<Conversation | null>(null)
  const [messages, setMessages] = useState<Message[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [isStreaming, setIsStreaming] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const loadConversations = async () => {
    try {
      const data = await api.getConversations()
      setConversations(data)
    } catch (err) {
      console.error('Failed to load conversations:', err)
    }
  }

  const createConversation = async (title?: string, model?: string): Promise<Conversation> => {
    const conversation = await api.createConversation(title, model)
    setConversations(prev => [conversation, ...prev])
    setCurrentConversation(conversation)
    setMessages([])
    return conversation
  }

  const loadMessages = async (conversationId: number) => {
    try {
      const data = await api.getMessages(conversationId)
      setMessages(data)
    } catch (err) {
      console.error('Failed to load messages:', err)
    }
  }

  const sendMessage = async (message: string, stream = true) => {
    if (!message.trim()) return

    setIsLoading(true)
    if (stream) setIsStreaming(true)
    setError(null)

    try {
      let conversationId = currentConversation?.id

      // Create new conversation if none exists
      if (!conversationId) {
        const newConv = await createConversation()
        conversationId = newConv.id
      }

      // Add user message to UI immediately
      const tempUserMessage: Message = {
        id: Date.now(),
        conversation_id: conversationId,
        role: 'user',
        content: message,
        created_at: new Date().toISOString()
      }
      setMessages(prev => [...prev, tempUserMessage])

      if (stream) {
        // Handle streaming response
        const response = await api.sendMessageStream(message, conversationId)
        
        let fullResponse = ''
        const assistantMessage: Message = {
          id: 0,
          conversation_id: conversationId,
          role: 'assistant',
          content: '',
          created_at: new Date().toISOString()
        }
        
        // Process stream
        const reader = response.body?.getReader()
        if (reader) {
          const decoder = new TextDecoder()
          let done = false

          while (!done) {
            const { value, done: doneReading } = await reader.read()
            done = doneReading
            const chunk = decoder.decode(value)
            const lines = chunk.split('\n')

            for (const line of lines) {
              if (line.startsWith('data: ')) {
                try {
                  const data = JSON.parse(line.slice(5))
                  if (data.text) {
                    fullResponse += data.text
                    setMessages(prev => {
                      const newMessages = [...prev]
                      if (newMessages[newMessages.length - 1]?.role === 'assistant') {
                        newMessages[newMessages.length - 1].content = fullResponse
                      } else {
                        newMessages.push({ ...assistantMessage, content: fullResponse })
                      }
                      return newMessages
                    })
                  } else if (data.done) {
                    // Update conversation with actual data from server
                    if (data.conversation_id && data.message_id) {
                      const conv = conversations.find(c => c.id === conversationId)
                      if (conv) {
                        setCurrentConversation({ ...conv })
                      }
                    }
                  }
                } catch {
                  // Ignore parsing errors
                }
              }
            }
          }
        }
      } else {
        // Non-streaming response
        const response = await api.sendMessage(message, conversationId)
        
        const assistantMessage: Message = {
          id: response.message_id,
          conversation_id: conversationId,
          role: 'assistant',
          content: response.message,
          model: response.model,
          created_at: new Date().toISOString()
        }
        setMessages(prev => [...prev, assistantMessage])
      }

      // Reload conversations to get updated title
      await loadConversations()

    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to send message'
      setError(message)
      console.error('Send message error:', err)
    } finally {
      setIsLoading(false)
      setIsStreaming(false)
    }
  }

  const deleteConversation = async (id: number) => {
    await api.deleteConversation(id)
    setConversations(prev => prev.filter(c => c.id !== id))
    if (currentConversation?.id === id) {
      setCurrentConversation(null)
      setMessages([])
    }
  }

  const updateConversation = async (id: number, data: Partial<Conversation>) => {
    await api.updateConversation(id, data)
    setConversations(prev => prev.map(c => c.id === id ? { ...c, ...data } : c))
    if (currentConversation?.id === id) {
      setCurrentConversation(prev => prev ? { ...prev, ...data } : null)
    }
  }

  const clearError = () => setError(null)

  // Load conversations on mount
  useEffect(() => {
    const token = localStorage.getItem('nexusai_token')
    if (token) {
      loadConversations()
    }
  }, [])

  // Load messages when conversation changes
  useEffect(() => {
    if (currentConversation) {
      loadMessages(currentConversation.id)
    }
  }, [currentConversation?.id])

  return (
    <ChatContext.Provider value={{
      conversations,
      currentConversation,
      messages,
      isLoading,
      isStreaming,
      error,
      setCurrentConversation,
      createConversation,
      sendMessage,
      deleteConversation,
      updateConversation,
      loadConversations,
      loadMessages,
      clearError
    }}>
      {children}
    </ChatContext.Provider>
  )
}

export function useChat() {
  const context = useContext(ChatContext)
  if (context === undefined) {
    throw new Error('useChat must be used within a ChatProvider')
  }
  return context
}
