# AutoMate AI

AutoMate AI is a full-stack AI-powered automation assistant. Users can chat with an assistant, create specialized agents, connect Google and Instagram accounts, analyze images, search the web, manage email, schedule calendar events, and automate social media publishing.

## Features

- Google sign-in using Firebase Authentication and Firebase Admin token verification.
- AI chat and configurable agents with custom instructions, knowledge-base text, and selectable tools.
- Context-aware, multi-step conversations with LangGraph checkpoint state stored in MongoDB.
- Selectable agent tools, including web search, image analysis, Gmail, Google Calendar, and Instagram publishing.
- Google OAuth integration for Gmail and Google Calendar.
- Instagram account connection and image publishing.
- Approval cards for external actions before they are executed.
- Image upload support through Cloudinary.
- A pricing page that presents Starter, Pro, and Team plans.

Image analysis is separate from Instagram publishing. An image upload or analysis request does not, by itself, publish or share that image.

## Technology stack

| Area | Technologies |
| --- | --- |
| Frontend | React, Vite, JavaScript, Tailwind CSS, React Router, Redux Toolkit, Axios |
| Backend | Node.js, Express, MongoDB, Mongoose |
| Authentication | Firebase Authentication, Firebase Admin, JWT cookies |
| AI and orchestration | Groq, LangChain, LangGraph, Google Gemini 2.5 Flash |
| Tool integration | Model Context Protocol (MCP), Gmail API, Google Calendar API, Tavily, Instagram Graph API |
| Image hosting | Cloudinary |

## Project layout

```text
.
├── backend/
│   ├── config/          # MongoDB, Firebase Admin, OAuth, and encryption setup
│   ├── controllers/     # Authentication, agents, chat, and integrations
│   ├── middleware/      # Authentication middleware
│   ├── mcp/             # MCP server and LangChain MCP adapter
│   ├── models/          # Mongoose models
│   ├── routes/          # Express API routes
│   └── utils/           # Agent graph, email formatting, retry logic, and tests
└── frontend/
    └── src/
        ├── components/  # Shared and UI components
        ├── features/    # API calls
        ├── pages/       # Login, chat, agents, integrations, and pricing
        └── redux/       # Application state
```

## Architecture

The frontend sends authenticated requests to the Express API. The backend loads the user's agent and conversation checkpoint, then LangGraph coordinates the Groq model and the tools enabled for that agent. MCP tools connect workflows to external services. For approval-gated actions, the graph pauses, the frontend presents an approval card, and the backend resumes the workflow after the user responds.

```text
User
  |
React + Vite frontend
  |
Express API -- Firebase identity / JWT session
  |
Agent graph (LangGraph) -- MongoDB checkpoint storage
  |
Groq chat model -- tools enabled for this agent
  |
MCP server
  +-- Tavily web search
  +-- Google Gemini image analysis
  +-- Gmail
  +-- Google Calendar
  +-- Instagram Graph API
  +-- Cloudinary-hosted image URLs
```

### Agent workflow

1. The user sends a message from the chat interface.
2. The backend authenticates the user and, for agent chats, loads an agent owned by that user.
3. LangGraph uses the recent conversation context and the agent's instructions.
4. The model responds directly or calls one of the tools available to that agent.
5. LangGraph runs the tool and returns its result to the model.
6. Actions that require approval pause and wait for an approve/reject response.
7. The final result is returned to the frontend. Checkpoint state is stored in MongoDB.

## Requirements

- Node.js 20.19+ (or a compatible newer LTS release)
- npm
- MongoDB connection string (local or hosted)
- Firebase project for Google sign-in
- Groq API key for chat and agent responses

Additional provider credentials are only needed for their respective features:

- Google OAuth for Gmail and Calendar
- Tavily for web search
- Google AI API key for image analysis
- Meta/Instagram app credentials for Instagram integration
- Cloudinary account for image uploads

## Installation

Install dependencies in both projects:

```powershell
cd backend
npm install

cd ..\frontend
npm install
```

## Configuration

Create `backend/.env`:

```dotenv
# Server and database
port=5000
FRONTEND_URL=http://localhost:5173
MONGODB_URI=mongodb://127.0.0.1:27017/automate-ai

# Authentication and encrypted integration tokens
JWT_SECRET=replace-with-a-long-random-secret
MCP_AUTH_SECRET=replace-with-another-long-random-secret
ENCRYPTION_KEY=replace-with-64-hexadecimal-characters

# AI and search providers
GROQ_API_KEY=your-groq-api-key
TAVILY_API_KEY=your-tavily-api-key
GOOGLE_API_KEY=your-google-ai-api-key

# Google OAuth (Gmail and Calendar)
GOOGLE_CLIENT_ID=your-google-oauth-client-id
GOOGLE_CLIENT_SECRET=your-google-oauth-client-secret
GOOGLE_REDIRECT_URI=http://localhost:5000/api/integrations/google/callback

# Instagram / Meta (optional)
INSTAGRAM_APP_ID=your-meta-app-id
INSTAGRAM_APP_SECRET=your-meta-app-secret
INSTAGRAM_CONFIG_ID=your-instagram-login-config-id
INSTAGRAM_REDIRECT_URI=http://localhost:5000/api/integrations/instagram/callback
INSTAGRAM_GRAPH_VERSION=v23.0
```

Generate a 32-byte encryption key encoded as 64 hexadecimal characters, for example:

```powershell
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

The backend also imports Firebase Admin credentials from `backend/serviceAccountKey.json`. Download a service-account JSON file from Firebase Console and place it at that path. This file is ignored by Git; do not commit it.

Create `frontend/.env.local`:

```dotenv
# The backend listens on port 5000 by default; set this explicitly because
# the frontend's built-in fallback URL uses port 8000.
VITE_SERVER_URL=http://localhost:5000

# Firebase Web API key
VITE_FIREBASE_API_KEY=your-firebase-web-api-key

# Optional: needed to upload images for Instagram workflows
VITE_CLOUDINARY_CLOUD_NAME=your-cloudinary-cloud-name
VITE_CLOUDINARY_UPLOAD_PRESET=your-unsigned-upload-preset
```

The remaining Firebase web configuration is currently defined in `frontend/src/firebase.js`. Configure the Firebase project with the correct authorized domains. Set up Google OAuth redirect URIs and Instagram callback URLs to match the backend URLs above. For production, use HTTPS and production callback/origin URLs.

## Run locally

Start the backend in one terminal:

```powershell
cd backend
npm start
```

Start the frontend in another terminal:

```powershell
cd frontend
npm run dev
```

Open the Vite URL shown in the frontend terminal (normally `http://localhost:5173`). The backend defaults to port `5000`.

## Using the application

1. Sign in with Google.
2. Use the chat page for the default assistant, or create an agent from the Agents page.
3. Select the tools the agent should be allowed to use.
4. Connect Google or Instagram from Integrations before using those provider tools.
5. Review and approve actions in the application when an approval card appears.

Email and calendar actions require a connected Google account. Instagram publishing requires a connected account and a publicly accessible image URL; image uploads require the Cloudinary configuration. Keep provider integrations disconnected if you do not intend to use those actions.

### Available agent tools

| Tool ID | Capability |
| --- | --- |
| `web_search` | Search for current online information using Tavily |
| `analyze_image` | Inspect an image and answer questions about its visible content |
| `send_email` | Compose and send email through connected Gmail |
| `create_calendar_event` | Create an event in connected Google Calendar |
| `list_emails` | Search and retrieve Gmail messages |
| `read_email` | Retrieve the content of a Gmail message |
| `list_calendar_events` | Retrieve calendar events |
| `publish_instagram_post` | Publish an image post through the connected Instagram account |

Tools are only exposed to an agent when enabled for that agent and available from the backend MCP server. Email sending, calendar event creation, and Instagram publishing use approval steps. The model must not claim an action succeeded unless the tool confirms it.

## Pricing and credits

The pricing page currently presents these plans:

| Plan | Displayed price | Credits |
| --- | --- | --- |
| Starter | Free | 100 |
| Pro |  रु299 (one-time) | 500 |
| Team |  रु799 (one-time) | 2,000 |

These are frontend display values. Payment processing and automatic credit management are not implemented by the API at this time.

## API routes

Protected routes require the authentication cookie created after login.

| Method | Route | Purpose |
| --- | --- | --- |
| `POST` | `/api/auth/login` | Verify a Firebase ID token and create a login session |
| `GET` | `/api/auth/me` | Return the current authenticated user |
| `GET` | `/api/auth/logout` | Clear the login cookie |
| `POST` | `/api/chat` | Send a message to the default assistant |
| `POST` | `/api/chat/agent` | Send a message to an agent |
| `POST` | `/api/chat/agent/resume` | Approve or reject a pending action |
| `POST` | `/api/agent` | Create an agent |
| `GET` | `/api/agent/all` | List the current user's agents |
| `GET` | `/api/agent/:id` | Get one of the current user's agents |
| `DELETE` | `/api/agent/:id` | Delete one of the current user's agents |
| `GET` | `/api/integrations/all` | List connected integrations |
| `GET` | `/api/integrations/google/connect` | Start Google OAuth |
| `GET` | `/api/integrations/google/callback` | Handle Google OAuth callback |
| `DELETE` | `/api/integrations/google/disconnect` | Disconnect Google |
| `GET` | `/api/integrations/instagram/connect` | Start Instagram OAuth |
| `GET` | `/api/integrations/instagram/callback` | Handle Instagram OAuth callback |
| `DELETE` | `/api/integrations/instagram/disconnect` | Disconnect Instagram |

Agent chat and approval request bodies are implemented in `backend/controllers/chat.controller.js`; integration and agent request handling is implemented in their respective controllers.

## LangGraph and MCP

The agent graph uses tool binding to limit model actions to the tools enabled for the current agent. MongoDB-backed LangGraph checkpoints maintain state between requests and allow approval-interrupted workflows to resume. The MCP adapter starts the backend MCP server as a child process and exposes its registered tools to the graph.

## Scripts and tests

Frontend:

```powershell
npm run dev
npm run build
npm run lint
npm run preview
```

Backend:

```powershell
npm start
node --test utils/emailBody.test.js utils/rateLimitRetry.test.js
```

## Security notes

- Never commit `.env` files, Firebase service-account JSON files, OAuth secrets, API keys, or encryption keys.
- Use strong, distinct values for `JWT_SECRET`, `MCP_AUTH_SECRET`, and `ENCRYPTION_KEY`.
- Keep the Firebase service-account JSON on the backend only. Never put server secrets in `frontend/.env.local`; Vite exposes `VITE_` variables to the browser.
- Configure production OAuth redirects and CORS origins to exact HTTPS URLs.
- External actions are approval-gated in the application; do not bypass the approval flow.


## Author

Avishek Kumar Gupta

## License

No `LICENSE` file is currently included in this repository. Add an appropriate license before redistributing the project.
