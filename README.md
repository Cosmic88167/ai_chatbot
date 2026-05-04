# NexusAI Chatbot

A Gemini-like advanced AI chatbot with high accuracy for solving real-world problems. Features include multi-model support, streaming responses, conversation history, and tool integration.

## 🚀 Features

- **Real-time Streaming**: Get AI responses as they're generated
- **Multi-model Support**: Google Gemini API integration
- **Conversation Management**: Create, search, and manage chat history
- **Modern UI**: Dark theme with glassmorphism effects
- **Authentication**: Secure JWT-based auth system
- **RESTful API**: Full API access for developers
- **Docker Ready**: Easy deployment with Docker

## 📋 Prerequisites

- Python 3.12+
- Node.js 20+
- Docker & Docker Compose (for deployment)
- Google API Key (for AI features)

## 🛠️ Local Development Setup

### Backend

```bash
# Navigate to backend directory
cd backend

# Create virtual environment
python -m venv venv

# Activate virtual environment
# On Windows:
venv\Scripts\activate
# On Mac/Linux:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Run the backend server
uvicorn app.main:app --reload

# The API will be available at http://localhost:8000
# API documentation at http://localhost:8000/docs
```

### Frontend

```bash
# Navigate to frontend directory
cd frontend

# Install dependencies
npm install

# Start development server
npm run dev

# The frontend will be available at http://localhost:5173
```

## 🐳 Docker Deployment

```bash
# Navigate to docker directory
cd docker

# Build and run with Docker Compose
docker-compose up --build

# The frontend will be at http://localhost
# The API will be at http://localhost:8000
```

## 🔧 Environment Variables

Create a `.env` file in the backend directory:

```env
# Required - Get from https://aistudio.google.com/app/apikey
GOOGLE_API_KEY=your_google_api_key_here

# Required - Generate a secure random key
SECRET_KEY=your_secret_key_minimum_32_characters_long

# Optional - Database URL (default: SQLite)
DATABASE_URL=sqlite:///./nexusai.db
```

## 📁 Project Structure

```
ai_chatbot/
├── backend/
│   ├── app/
│   │   ├── api/routes/     # API endpoints
│   │   ├── core/           # Configuration
│   │   ├── models/         # Database models
│   │   ├── services/       # Business logic
│   │   └── utils/          # Utilities
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── components/    # React components
│   │   ├── context/       # State management
│   │   ├── pages/         # Page components
│   │   ├── services/      # API client
│   │   └── styles/        # CSS styles
│   └── package.json
├── docker/
│   ├── Dockerfile.backend
│   ├── Dockerfile.frontend
│   ├── docker-compose.yml
│   └── nginx.conf
├── SPEC.md
└── README.md
```

## 📱 API Endpoints

### Authentication

- `POST /api/auth/register` - Create account
- `POST /api/auth/login` - Login
- `GET /api/auth/me` - Get current user

### Chat

- `POST /api/chat/conversations` - Create conversation
- `GET /api/chat/conversations` - List conversations
- `POST /api/chat/completions` - Send message (non-streaming)
- `POST /api/chat/completions/stream` - Send message (streaming)

### Settings

- `GET /api/settings` - Get user settings
- `PUT /api/settings` - Update settings

## 🎨 Tech Stack

### Backend

- FastAPI (Python web framework)
- Google Gemini API (AI model)
- SQLAlchemy (ORM)
- JWT Authentication

### Frontend

- React 18 + TypeScript
- Vite (Build tool)
- Lucide React (Icons)
- Custom CSS (Dark theme)

## 🔐 Security

- JWT-based authentication
- Password hashing with bcrypt
- Input validation with Pydantic
- Rate limiting
- CORS configuration

## 📄 License

MIT License - Feel free to use this project for any purpose.

## 🙏 Acknowledgments

- [FastAPI](https://fastapi.tiangolo.com/) - The web framework
- [Google Gemini](https://gemini.google.com/) - AI model
- [React](https://react.dev/) - UI library

## ⚠️ Notes

1. You'll need a Google API key to use the AI features
2. The default database is SQLite (file-based)
3. For production, use a proper database like PostgreSQL
4. Always generate a unique SECRET_KEY for production

## 🆘 Troubleshooting

### API Key Error

If you get an error about the API key, make sure:

1. You've set the GOOGLE_API_KEY in your .env file
2. The key is valid and has the necessary permissions

### CORS Errors

If you see CORS errors, the backend is likely not accepting requests from your frontend origin. Check the CORS configuration in `backend/app/core/config.py`.

### Database Errors

If you have database issues, delete the SQLite file and restart:

```bash
rm backend/nexusai.db
```
