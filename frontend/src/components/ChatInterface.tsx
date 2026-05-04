import { useState, useRef, useEffect } from 'react'
import { useChat, Message } from '../context/ChatContext'
import { 
  Send, 
  StopCircle, 
  Copy, 
  Check, 
  Sparkles, 
  Bot, 
  User,
  Code,
  FileText,
  AlertCircle,
  Loader2,
  Paperclip,
  X
} from 'lucide-react'

// Simple markdown-like rendering
function MessageContent({ content }: { content: string }) {
  const [copied, setCopied] = useState(false)
  
  const handleCopy = async () => {
    await navigator.clipboard.writeText(content)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  // Parse basic markdown
  const renderContent = () => {
    const lines = content.split('\n')
    const elements: React.ReactNode[] = []
    
    lines.forEach((line, index) => {
      if (line.startsWith('```')) {
        // Code block - skip the markers
        return
      }
      
      // Headers
      if (line.startsWith('### ')) {
        elements.push(<h3 key={index} className="text-lg font-semibold mt-4 mb-2 text-white">{line.slice(4)}</h3>)
        return
      }
      if (line.startsWith('## ')) {
        elements.push(<h2 key={index} className="text-xl font-bold mt-4 mb-2 text-white">{line.slice(3)}</h2>)
        return
      }
      if (line.startsWith('# ')) {
        elements.push(<h1 key={index} className="text-2xl font-bold mt-4 mb-2 text-white">{line.slice(2)}</h1>)
        return
      }
      
      // Code inline
      const parts = line.split(/(`[^`]+`)/g)
      const renderedParts = parts.map((part, i) => {
        if (part.startsWith('`') && part.endsWith('`')) {
          return <code key={i} className="px-1.5 py-0.5 bg-[#2d2d30] text-[#e06c75] rounded text-sm font-mono">{part.slice(1, -1)}</code>
        }
        return <span key={i}>{part}</span>
      })
      
      // List items
      if (line.match(/^[-*] /)) {
        elements.push(
          <div key={index} className="flex items-start gap-2 ml-4">
            <span className="text-[#c586a0] mt-1">•</span>
            <span>{renderedParts}</span>
          </div>
        )
        return
      }
      
      // Numbered list
      if (line.match(/^\d+\. /)) {
        const match = line.match(/^(\d+)\. (.+)$/)
        if (match) {
          elements.push(
            <div key={index} className="flex items-start gap-2 ml-4">
              <span className="text-[#dcdcaa] min-w-[20px]">{match[1]}.</span>
              <span>{match[2]}</span>
            </div>
          )
          return
        }
      }
      
      // Empty line
      if (line.trim() === '') {
        elements.push(<div key={index} className="h-2" />)
        return
      }
      
      elements.push(<p key={index} className="leading-relaxed">{renderedParts}</p>)
    })
    
    return elements
  }
  
  return (
    <div className="relative group">
      <div className="message-content">{renderContent()}</div>
      <button
        onClick={handleCopy}
        className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity p-1.5 rounded-md bg-[#2d2d30] hover:bg-[#3d3d40] text-gray-400 hover:text-white"
        title={copied ? "Copied!" : "Copy"}
      >
        {copied ? <Check size={14} /> : <Copy size={14} />}
      </button>
    </div>
  )
}

export default function ChatInterface() {
  const { messages, currentConversation, sendMessage, isLoading, isStreaming, error, clearError } = useChat()
  const [input, setInput] = useState('')
  const [attachedFiles, setAttachedFiles] = useState<File[]>([])
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isStreaming])

  useEffect(() => {
    // Auto-resize textarea
    if (inputRef.current) {
      inputRef.current.style.height = 'auto'
      inputRef.current.style.height = Math.min(inputRef.current.scrollHeight, 150) + 'px'
    }
  }, [input])

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || [])
    setAttachedFiles(prev => [...prev, ...files])
  }

  const removeFile = (index: number) => {
    setAttachedFiles(prev => prev.filter((_, i) => i !== index))
  }

  const handleSend = async () => {
    if (!input.trim() && attachedFiles.length === 0 || isLoading) return
    const message = input
    setInput('')
    setAttachedFiles([])
    if (inputRef.current) {
      inputRef.current.style.height = 'auto'
    }
    await sendMessage(message, true)
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  const getFileIcon = (file: File) => {
    if (file.type.startsWith('image/')) return '🖼️'
    if (file.type.includes('pdf')) return '📄'
    if (file.name.endsWith('.txt') || file.name.endsWith('.md')) return '📝'
    if (file.name.endsWith('.js') || file.name.endsWith('.ts') || file.name.endsWith('.py')) return '💻'
    return '📎'
  }

return (
    <div className="flex flex-col h-full w-full bg-[#0d0d0f]">
      {/* Header */}
      <header className="h-14 min-h-[56px] border-b border-[#27272a] flex items-center justify-between px-4 md:px-5 bg-[#161618] flex-shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-violet-500 flex items-center justify-center">
            <Sparkles size={16} className="text-white" />
          </div>
          <div className="min-w-0">
            <h2 className="font-semibold text-[#f4f4f5] truncate max-w-[200px] md:max-w-none">
              {currentConversation?.title || 'New Conversation'}
            </h2>
            {currentConversation?.model && (
              <p className="text-xs text-[#71717a] hidden sm:block">{currentConversation.model}</p>
            )}
          </div>
        </div>
      </header>

      {/* Messages */}
      <main className="flex-1 overflow-y-auto px-3 md:px-4 py-4 md:py-6">
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-500 flex items-center justify-center mb-4 shadow-lg shadow-indigo-500/20">
              <Bot size={32} className="text-white" />
            </div>
            <h2 className="text-2xl font-bold text-[#f4f4f5] mb-2">Welcome to NexusAI</h2>
            <p className="text-[#71717a] max-w-md mb-6">
              Your advanced AI assistant. Start a conversation and I'll help you with coding, analysis, writing, and solving complex problems.
            </p>
            <div className="flex flex-wrap gap-2 justify-center">
              <span className="px-3 py-1.5 bg-[#1e1e22] rounded-full text-xs text-[#a1a1aa]">Coding</span>
              <span className="px-3 py-1.5 bg-[#1e1e22] rounded-full text-xs text-[#a1a1aa]">Analysis</span>
              <span className="px-3 py-1.5 bg-[#1e1e22] rounded-full text-xs text-[#a1a1aa]">Writing</span>
              <span className="px-3 py-1.5 bg-[#1e1e22] rounded-full text-xs text-[#a1a1aa]">Research</span>
            </div>
          </div>
        ) : (
          <div className="max-w-3xl mx-auto space-y-4">
            {messages.map((message: Message) => (
              <div
                key={message.id}
                className={`flex gap-3 ${message.role === 'user' ? 'justify-end' : 'justify-start'} animate-in fade-in slide-in-from-bottom-2`}
              >
                {/* AI Avatar */}
                {message.role === 'assistant' && (
                  <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-violet-500 flex items-center justify-center flex-shrink-0 mt-1">
                    <Bot size={14} className="text-white" />
                  </div>
                )}
                
                <div className={`flex flex-col max-w-[80%] ${
                  message.role === 'user' ? 'items-end' : 'items-start'
                }`}>
                  {/* Message Bubble */}
                  <div className={`p-4 rounded-2xl ${
                    message.role === 'user' 
                      ? 'bg-gradient-to-br from-indigo-500 to-violet-500 text-white' 
                      : 'bg-[#161618] border border-[#27272a]'
                  }`}>
                    {message.role === 'user' ? (
                      <p className="whitespace-pre-wrap">{message.content}</p>
                    ) : (
                      <MessageContent content={message.content} />
                    )}
                  </div>
                  
                  {/* Timestamp */}
                  <span className="text-xs text-[#52525b] mt-1 px-1">
                    {message.role === 'user' ? 'You' : 'NexusAI'} • {
                      new Date(message.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                    }
                  </span>
                </div>
                
                {/* User Avatar */}
                {message.role === 'user' && (
                  <div className="w-8 h-8 rounded-lg bg-[#27272a] flex items-center justify-center flex-shrink-0 mt-1">
                    <User size={14} className="text-[#a1a1aa]" />
                  </div>
                )}
              </div>
            ))}

            {/* Loading Indicator */}
            {(isLoading || isStreaming) && (
              <div className="flex gap-3 justify-start">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-violet-500 flex items-center justify-center flex-shrink-0">
                  <Bot size={14} className="text-white" />
                </div>
                <div className="bg-[#161618] border border-[#27272a] px-4 py-3 rounded-2xl">
                  <div className="flex items-center gap-1">
                    <Loader2 size={16} className="text-indigo-500 animate-spin" />
                    <span className="text-[#71717a] text-sm">Thinking...</span>
                  </div>
                </div>
              </div>
            )}

            {/* Error Display */}
            {error && (
              <div className="flex gap-3 justify-start">
                <div className="w-8 h-8 rounded-lg bg-red-500/20 flex items-center justify-center flex-shrink-0">
                  <AlertCircle size={14} className="text-red-500" />
                </div>
                <div className="bg-red-500/10 border border-red-500/30 px-4 py-3 rounded-2xl">
                  <p className="text-red-400 text-sm">{error}</p>
                  <button 
                    onClick={clearError} 
                    className="text-xs text-red-400/70 hover:text-red-400 mt-1 underline"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
        <div ref={messagesEndRef} />
      </main>

{/* Input Area */}
      <footer className="p-3 md:p-4 border-t border-[#27272a] bg-[#161618]">
        <div className="max-w-3xl mx-auto">
          {/* Attached Files Display */}
          {attachedFiles.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-3">
              {attachedFiles.map((file, index) => (
                <div
                  key={index}
                  className="flex items-center gap-2 px-3 py-2 bg-[#27272a] rounded-lg text-sm"
                >
                  <span>{getFileIcon(file)}</span>
                  <span className="max-w-[150px] truncate">{file.name}</span>
                  <button
                    onClick={() => removeFile(index)}
                    className="p-0.5 hover:bg-[#3f3f46] rounded"
                  >
                    <X size={14} />
                  </button>
                </div>
              ))}
            </div>
          )}
          
<div className="relative bg-[#1e1e22] rounded-xl border border-[#27272a] focus-within:border-indigo-500/50 transition-colors flex items-end">
            {/* Hidden File Input */}
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileSelect}
              multiple
              className="hidden"
              accept="image/*,.pdf,.txt,.md,.js,.ts,.py,.json"
            />
            
            {/* Attach Button - Left */}
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={isLoading}
              className={`flex-shrink-0 p-3 text-[#71717a] hover:text-[#f4f4f5] transition-colors ${
                isLoading ? 'opacity-50 cursor-not-allowed' : ''
              }`}
              title="Attach file"
            >
              <Paperclip size={20} />
            </button>
            
            <textarea
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Message NexusAI..."
              rows={1}
              className="flex-1 px-2 py-3 bg-transparent text-[#f4f4f5] placeholder-[#52525b] resize-none outline-none min-h-[48px] max-h-[150px] text-base"
              disabled={isLoading}
            />
            
            {/* Send Button - Right */}
            <button
              onClick={handleSend}
              disabled={(!input.trim() && attachedFiles.length === 0) || isLoading}
              className={`flex-shrink-0 p-3 rounded-lg transition-all ml-2 ${
                (input.trim() || attachedFiles.length > 0) && !isLoading 
                  ? 'bg-gradient-to-br from-indigo-500 to-violet-500 text-white hover:shadow-lg hover:shadow-indigo-500/25' 
                  : 'bg-[#27272a] text-[#52525b] cursor-not-allowed'
              }`}
            >
              {isLoading ? (
                <StopCircle size={20} />
              ) : (
                <Send size={20} />
              )}
            </button>
          </div>
          <p className="text-xs text-[#52525b] mt-2 text-center hidden sm:block">
            Press <kbd className="px-1.5 py-0.5 bg-[#27272a] rounded text-[#71717a]">Enter</kbd> to send • <kbd className="px-1.5 py-0.5 bg-[#27272a] rounded text-[#71717a]">Shift + Enter</kbd> for new line
          </p>
        </div>
      </footer>
    </div>
  )
}
