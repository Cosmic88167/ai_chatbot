import { useState, useEffect } from 'react'
import { ChatProvider } from './context/ChatContext'
import Sidebar from './components/Sidebar'
import ChatInterface from './components/ChatInterface'
import Login from './pages/Login'
import './styles/index.css'

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // Check for existing token
    const token = localStorage.getItem('nexusai_token')
    if (token) {
      setIsAuthenticated(true)
    }
    setLoading(false)
  }, [])

  const handleLogin = () => {
    setIsAuthenticated(true)
  }

  const handleLogout = () => {
    localStorage.removeItem('nexusai_token')
    setIsAuthenticated(false)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="spinner"></div>
      </div>
    )
  }

return (
    <ChatProvider>
      {isAuthenticated ? (
        <div className="flex h-screen w-screen overflow-hidden">
          <Sidebar onLogout={handleLogout} />
          <ChatInterface />
        </div>
      ) : (
        <Login onLogin={handleLogin} />
      )}
    </ChatProvider>
  )
}

export default App
