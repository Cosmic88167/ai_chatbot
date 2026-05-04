import { useState } from 'react'
import { useChat, Conversation } from '../context/ChatContext'
import { Plus, MessageSquare, LogOut, Trash2, Search, Menu, X } from 'lucide-react'

interface SidebarProps {
  onLogout: () => void
}

export default function Sidebar({ onLogout }: SidebarProps) {
  const { conversations, currentConversation, setCurrentConversation, createConversation, deleteConversation } = useChat()
  const [isOpen, setIsOpen] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [contextMenu, setContextMenu] = useState<{ id: number; x: number; y: number } | null>(null)

  const filteredConversations = conversations.filter(conv =>
    conv.title.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const handleNewChat = async () => {
    await createConversation()
  }

  const handleDeleteConversation = async (id: number, e: React.MouseEvent) => {
    e.stopPropagation()
    if (window.confirm('Are you sure you want to delete this conversation?')) {
      await deleteConversation(id)
    }
    setContextMenu(null)
  }

  const handleContextMenu = (e: React.MouseEvent, id: number) => {
    e.preventDefault()
    setContextMenu({ id, x: e.clientX, y: e.clientY })
  }

  return (
    <>
      {/* Mobile Toggle */}
      <button
        className="md:hidden fixed top-4 left-4 z-50 p-2 rounded-lg bg-bg-tertiary border border-border"
        onClick={() => setIsOpen(!isOpen)}
      >
        {isOpen ? <X size={20} /> : <Menu size={20} />}
      </button>

      {/* Sidebar Container */}
      <div className={`
        ${isOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
        fixed md:relative z-40 h-full w-[280px] bg-bg-secondary border-r border-border 
        flex flex-col transition-transform duration-300
      `}>
        {/* Header */}
        <div className="p-4 border-b border-border">
          <div className="flex items-center justify-between mb-4">
            <h1 className="text-xl font-bold gradient-text">NexusAI</h1>
          </div>
          <button
            onClick={handleNewChat}
            className="w-full btn btn-primary"
          >
            <Plus size={18} />
            New Chat
          </button>
        </div>

        {/* Search */}
        <div className="p-4">
          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
            <input
              type="text"
              placeholder="Search conversations..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 text-sm"
            />
          </div>
        </div>

        {/* Conversations List */}
        <div className="flex-1 overflow-auto p-2">
          {filteredConversations.length === 0 ? (
            <div className="text-center text-text-muted py-8 text-sm">
              No conversations yet
            </div>
          ) : (
            <div className="space-y-1">
              {filteredConversations.map((conv: Conversation) => (
                <div
                  key={conv.id}
                  onClick={() => setCurrentConversation(conv)}
                  onContextMenu={(e) => handleContextMenu(e, conv.id)}
                  className={`
                    group flex items-center gap-3 p-3 rounded-lg cursor-pointer transition-colors
                    ${currentConversation?.id === conv.id 
                      ? 'bg-bg-tertiary border-l-2 border-accent-primary' 
                      : 'hover:bg-bg-tertiary'
                    }
                  `}
                >
                  <MessageSquare size={18} className="text-text-muted flex-shrink-0" />
                  <span className="flex-1 truncate text-sm">{conv.title}</span>
                  <button
                    onClick={(e) => handleDeleteConversation(conv.id, e)}
                    className="opacity-0 group-hover:opacity-100 p-1 hover:text-error transition-opacity"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-border">
          <button
            onClick={onLogout}
            className="w-full btn btn-ghost text-error justify-start"
          >
            <LogOut size={18} />
            Logout
          </button>
        </div>
      </div>

      {/* Context Menu */}
      {contextMenu && (
        <>
          <div
            className="fixed inset-0 z-50"
            onClick={() => setContextMenu(null)}
          />
          <div
            className="fixed z-50 bg-bg-tertiary border border-border rounded-lg shadow-lg py-1"
            style={{ left: contextMenu.x, top: contextMenu.y }}
          >
            <button
              onClick={(e) => {
                e.stopPropagation()
                handleDeleteConversation(contextMenu.id, e)
              }}
              className="w-full px-4 py-2 text-left text-sm hover:bg-bg-elevated flex items-center gap-2 text-error"
            >
              <Trash2 size={16} />
              Delete
            </button>
          </div>
        </>
      )}
    </>
  )
}
