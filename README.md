<h1 align="center">AutoMate AI</h1>

<p align="center">
  Your AI-powered workspace for intelligent task automation.
</p>

<p align="center">
  Create AI agents, connect your apps, and automate tasks using simple chat instructions.
</p>

---

## Overview

**AutoMate AI** is a full-stack AI assistant that brings chat, custom agents, web search, image analysis, Gmail, Google Calendar, and Instagram into one workspace.

Agents use their instructions and selected tools to complete tasks. Sensitive actions can pause for user approval before execution.

> Image analysis and Instagram publishing are separate. An image is never published just because it was uploaded or analyzed.

## Features

- **Google Sign-in** – Secure Firebase authentication.
- **AI Agents** – Create agents with custom instructions and tools.
- **AI Chat** – Context-aware conversations powered by LangGraph.
- **Web Search** – Find current information using Tavily.
- **Image Analysis** – Understand images using Gemini 2.5 Flash.
- **Gmail** – Search, read, and send emails.
- **Google Calendar** – View and create events.
- **Instagram** – Connect an account and publish image posts.
- **Action Approval** – Review selected actions before they run.
- **Image Uploads** – Host images with Cloudinary.

## Tech Stack

| Area | Technologies |
|---|---|
| Frontend | React, Vite, Tailwind CSS, Redux Toolkit |
| Backend | Node.js, Express, MongoDB |
| Authentication | Firebase Authentication, JWT |
| AI | Groq, LangChain, LangGraph, Gemini |
| Integrations | MCP, Tavily, Gmail, Google Calendar, Instagram |
| Image Hosting | Cloudinary |

## How It Works

1. Sign in and open the chat.
2. Use the default assistant or create a custom agent.
3. Give the agent instructions and choose its tools.
4. Send a request in natural language.
5. The agent responds or uses an enabled tool.
6. Review and approve actions when requested.

LangGraph manages the conversation and tool flow. MongoDB stores conversation checkpoint data.

## Project Structure

```text
AutoMate-AI/
├── backend/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── mcp/
│   ├── models/
│   ├── routes/
│   └── utils/
├── frontend/
│   └── src/
│       ├── components/
│       ├── features/
│       ├── pages/
│       └── redux/
└── README.md
```

## Getting Started

### Requirements

- Node.js 20.19 or newer
- npm
- MongoDB
- Firebase project
- Groq API key

Other services need their own credentials: Google OAuth for Gmail and Calendar, Tavily for web search, Google AI for image analysis, Meta credentials for Instagram, and Cloudinary for image uploads.

### 1. Install dependencies

```powershell
cd backend
npm install

cd ..\frontend
npm install
```

### 2. Configure the backend

Create `backend/.env`:

```env
port=5000
FRONTEND_URL=http://localhost:5173
MONGODB_URI=mongodb://127.0.0.1:27017/automate-ai

JWT_SECRET=your-jwt-secret
MCP_AUTH_SECRET=your-mcp-secret
ENCRYPTION_KEY=your-64-character-hex-key

GROQ_API_KEY=your-groq-api-key
TAVILY_API_KEY=your-tavily-api-key
GOOGLE_API_KEY=your-google-ai-api-key

GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret
GOOGLE_REDIRECT_URI=http://localhost:5000/api/integrations/google/callback

# Optional: Instagram
INSTAGRAM_APP_ID=your-meta-app-id
INSTAGRAM_APP_SECRET=your-meta-app-secret
INSTAGRAM_CONFIG_ID=your-instagram-config-id
INSTAGRAM_REDIRECT_URI=http://localhost:5000/api/integrations/instagram/callback
INSTAGRAM_GRAPH_VERSION=v23.0
```

Generate a secure encryption key:

```powershell
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Add your Firebase Admin service account file at:

`backend/serviceAccountKey.json`

### 3. Configure the frontend

Create `frontend/.env.local`:

```env
VITE_SERVER_URL=http://localhost:5000
VITE_FIREBASE_API_KEY=your-firebase-web-api-key

# Optional: Cloudinary
VITE_CLOUDINARY_CLOUD_NAME=your-cloud-name
VITE_CLOUDINARY_UPLOAD_PRESET=your-upload-preset
```

Configure the remaining Firebase web settings in `frontend/src/firebase.js`.

### 4. Run the project

Start the backend:

```powershell
cd backend
npm start
```

Start the frontend in a second terminal:

```powershell
cd frontend
npm run dev
```

Open the local URL shown by Vite (usually `http://localhost:5173`).

## Available Agent Tools

| Tool | What it does |
|---|---|
| `web_search` | Search the web |
| `analyze_image` | Analyze an image |
| `send_email` | Send an email |
| `list_emails` | Search Gmail |
| `read_email` | Read an email |
| `create_calendar_event` | Create a calendar event |
| `list_calendar_events` | View calendar events |
| `publish_instagram_post` | Publish an Instagram image post |

An agent can use only tools enabled for it and available on the backend. Email sending, event creation, and Instagram publishing include approval steps.

## Main API Routes

| Method | Route | Purpose |
|---|---|---|
| POST | `/api/auth/login` | Sign in |
| GET | `/api/auth/me` | Get current user |
| GET | `/api/auth/logout` | Sign out |
| POST | `/api/chat` | Chat with default assistant |
| POST | `/api/chat/agent` | Chat with an agent |
| POST | `/api/chat/agent/resume` | Approve or reject an action |
| POST | `/api/agent` | Create an agent |
| GET | `/api/agent/all` | List agents |
| GET | `/api/integrations/all` | List integrations |

Google and Instagram connect, callback, and disconnect routes are also available under `/api/integrations/`.

## Pricing

| Plan | Displayed Price | Credits |
|---|---:|---:|
| Starter | Free | 100 |
| Pro | ₹299 one-time | 500 |
| Team | ₹799 one-time | 2,000 |

**Note:** These plans are currently displayed in the frontend. Payment processing and automatic credit deduction are not implemented.

## Useful Commands

**Frontend**

```powershell
npm run dev
npm run build
npm run lint
npm run preview
```

**Backend**

```powershell
npm start
node --test utils/emailBody.test.js utils/rateLimitRetry.test.js
```

Run each command from its respective `frontend` or `backend` directory.

## Security Notes

- Never commit `.env`, API keys, OAuth secrets, or Firebase service-account files.
- Use strong, unique secrets.
- Keep private credentials on the backend.
- Use HTTPS callback URLs in production.
- Keep provider tokens encrypted.
- Do not bypass approval steps for external actions.

## Author

**Avishek Kumar Gupta**  
Computer Engineering Student · Full-Stack Developer · AI Enthusiast

## License

No license file is currently included.
