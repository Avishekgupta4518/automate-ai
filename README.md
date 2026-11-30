# AutoMate AI

```{=html}
<p align="center">
```
`<strong>`{=html}Your AI-powered workspace for intelligent task
automation.`</strong>`{=html}
```{=html}
</p>
```
```{=html}
<p align="center">
```
Create specialized AI agents, connect your everyday apps, and turn
natural-language requests into useful workflows.
```{=html}
</p>
```

------------------------------------------------------------------------

## Overview

**AutoMate AI** is a full-stack AI-powered automation assistant. It
brings AI conversations, configurable agents, web search, image
understanding, email, calendar, and Instagram publishing into one
workspace.

Users can chat with the default assistant or create specialized agents
with their own instructions, knowledge-base text, and selected tools.
LangGraph coordinates model and tool execution, while the Model Context
Protocol (MCP) connects agents to external services.

For sensitive external actions, the workflow can pause and present an
approval card before execution.

> **Image analysis and publishing are separate capabilities.** Uploading
> or analyzing an image does not, by itself, publish or share it.

## Highlights

-   **Google sign-in** --- Firebase Authentication with Firebase Admin
    token verification.
-   **Custom AI agents** --- Create agents with custom instructions,
    knowledge-base text, and selectable tools.
-   **Context-aware conversations** --- LangGraph workflows with
    checkpoint state stored in MongoDB.
-   **Web search** --- Retrieve current online information through
    Tavily.
-   **Image analysis** --- Inspect images and answer questions about
    their visible content using Google Gemini 2.5 Flash.
-   **Gmail** --- Search and retrieve messages, and compose and send
    emails through a connected Google account.
-   **Google Calendar** --- Retrieve events and create calendar events.
-   **Instagram** --- Connect an account and publish image posts through
    Instagram Graph API.
-   **Human approval** --- Review supported external actions before they
    are executed.
-   **Image uploads** --- Use Cloudinary to host images for supported
    workflows.
-   **Pricing page** --- Present Starter, Pro, and Team credit plans.

## Technology

  -----------------------------------------------------------------------
  Layer                               Technologies
  ----------------------------------- -----------------------------------
  Frontend                            React, Vite, JavaScript, Tailwind
                                      CSS, React Router, Redux Toolkit,
                                      Axios

  Backend                             Node.js, Express, MongoDB, Mongoose

  Authentication                      Firebase Authentication, Firebase
                                      Admin, JWT cookies

  AI and orchestration                Groq, LangChain, LangGraph, Google
                                      Gemini 2.5 Flash

  Tool integration                    Model Context Protocol (MCP),
                                      Tavily, Gmail API, Google Calendar
                                      API, Instagram Graph API

  Image hosting                       Cloudinary
  -----------------------------------------------------------------------

## Architecture

The frontend sends authenticated requests to the Express API. The
backend authenticates the user and loads the relevant agent and
conversation state. LangGraph coordinates the Groq chat model with the
tools enabled for that agent. The MCP adapter exposes registered MCP
tools to the graph.

``` text
                         USER
                           |
                           v
                  React + Vite frontend
                           |
                           v
                      Express API
                 Firebase identity / JWT
                           |
                           v
                LangGraph agent workflow
                 MongoDB checkpoint state
                           |
                           v
                    Groq chat model
                  Tools enabled per agent
                           |
                           v
                       MCP server
          +----------------+----------------+
          |                |                |
          v                v                v
      Tavily search   Gemini image       Google APIs
                       analysis          Gmail / Calendar
                                             |
          +----------------------------------+
          |
          v
     Instagram Graph API

     Cloudinary-hosted image URLs support image workflows.
```

### Agent execution flow

1.  The user sends a message from the chat interface.
2.  The backend authenticates the request and, for agent chats, loads an
    agent owned by that user.
3.  LangGraph receives the agent instructions and conversation context.
4.  The model responds directly or calls a tool enabled for that agent.
5.  LangGraph executes the selected tool and returns its result to the
    model.
6.  Actions requiring approval pause and wait for the user's
    approve/reject response.
7.  The workflow resumes as appropriate, and the result is returned to
    the frontend.
8.  Conversation checkpoint state is stored in MongoDB.

## Repository layout

``` text
.
├── backend/
│   ├── config/          # MongoDB, Firebase Admin, OAuth, encryption setup
│   ├── controllers/     # Authentication, agents, chat, integrations
│   ├── middleware/      # Authentication middleware
│   ├── mcp/             # MCP server and LangChain MCP adapter
│   ├── models/          # Mongoose models
│   ├── routes/          # Express API routes
│   └── utils/           # Agent graph, email formatting, retry logic, tests
│
├── frontend/
│   └── src/
│       ├── components/  # Shared and UI components
│       ├── features/    # API calls
│       ├── pages/       # Login, chat, agents, integrations, pricing
│       └── redux/       # Application state
│
└── README.md
```

## Requirements

-   Node.js **20.19+** (or a compatible newer LTS release)
-   npm
-   MongoDB connection string (local or hosted)
-   Firebase project for Google sign-in
-   Groq API key for chat and agent responses

Provider credentials are only required for the corresponding features:

  -----------------------------------------------------------------------
  Feature                             Required configuration
  ----------------------------------- -----------------------------------
  Gmail and Google Calendar           Google OAuth credentials and
                                      enabled APIs

  Web search                          Tavily API key

  Image analysis                      Google AI API key

  Instagram publishing                Meta/Instagram app credentials

  Image uploads                       Cloudinary account and upload
                                      preset
  -----------------------------------------------------------------------

## Getting started

### 1. Install dependencies

From the repository root, install dependencies in both applications:

``` powershell
cd backend
npm install

cd ..\frontend
npm install
```

### 2. Configure the backend

Create `backend/.env`:

``` dotenv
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

Generate a 32-byte encryption key encoded as 64 hexadecimal characters:

``` powershell
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

The backend also expects Firebase Admin credentials at
`backend/serviceAccountKey.json`. Download a service-account JSON file
from Firebase Console and place it at that path. Keep this file private;
it is ignored by Git and must not be committed.

### 3. Configure the frontend

Create `frontend/.env.local`:

``` dotenv
# Backend API
VITE_SERVER_URL=http://localhost:5000

# Firebase Web API key
VITE_FIREBASE_API_KEY=your-firebase-web-api-key

# Optional: image upload support
VITE_CLOUDINARY_CLOUD_NAME=your-cloudinary-cloud-name
VITE_CLOUDINARY_UPLOAD_PRESET=your-unsigned-upload-preset
```

The remaining Firebase web configuration is currently defined in
`frontend/src/firebase.js`. Configure the Firebase project with the
correct authorized domains.

Set Google OAuth redirect URIs and Instagram callback URLs to match the
backend URLs above. For production, use HTTPS and production
callback/origin URLs.

### 4. Start the backend

In a terminal:

``` powershell
cd backend
npm start
```

The backend defaults to `http://localhost:5000`.

### 5. Start the frontend

In a second terminal:

``` powershell
cd frontend
npm run dev
```

Open the Vite URL shown in the terminal (normally
`http://localhost:5173`).

## Using AutoMate AI

1.  Sign in with Google.
2.  Open the chat page to use the default assistant, or create an agent
    from the Agents page.
3.  Configure the agent's instructions, knowledge-base text, and
    available tools.
4.  Connect Google or Instagram from Integrations before using tools
    that depend on those services.
5.  Send a natural-language request in chat.
6.  Review and approve an action when an approval card is presented.

Email and calendar actions require a connected Google account. Instagram
publishing requires a connected account and a publicly accessible image
URL. Image uploads require Cloudinary configuration.

## Agent tools

Tools are exposed to an agent only when they are enabled for that agent
and available from the backend MCP server.

  -----------------------------------------------------------------------
  Tool ID                             Capability
  ----------------------------------- -----------------------------------
  `web_search`                        Search current online information
                                      using Tavily

  `analyze_image`                     Inspect an image and answer
                                      questions about its visible content

  `send_email`                        Compose and send email through
                                      connected Gmail

  `create_calendar_event`             Create an event in connected Google
                                      Calendar

  `list_emails`                       Search and retrieve Gmail messages

  `read_email`                        Retrieve the content of a Gmail
                                      message

  `list_calendar_events`              Retrieve calendar events

  `publish_instagram_post`            Publish an image post through the
                                      connected Instagram account
  -----------------------------------------------------------------------

The model is restricted to tools supplied through `bindTools()`. If a
requested capability is not available to the agent, it should explain
that it cannot perform the action rather than claiming to have done so.

Email sending, calendar event creation, and Instagram publishing use
approval steps. The model should only report that an action succeeded
after the relevant tool confirms success.

## API routes

Protected routes require the authentication cookie created after login.

  ------------------------------------------------------------------------------------------
  Method                  Route                                      Purpose
  ----------------------- ------------------------------------------ -----------------------
  `POST`                  `/api/auth/login`                          Verify a Firebase ID
                                                                     token and create a
                                                                     login session

  `GET`                   `/api/auth/me`                             Return the current
                                                                     authenticated user

  `GET`                   `/api/auth/logout`                         Clear the login cookie

  `POST`                  `/api/chat`                                Send a message to the
                                                                     default assistant

  `POST`                  `/api/chat/agent`                          Send a message to an
                                                                     agent

  `POST`                  `/api/chat/agent/resume`                   Approve or reject a
                                                                     pending action

  `POST`                  `/api/agent`                               Create an agent

  `GET`                   `/api/agent/all`                           List the current user's
                                                                     agents

  `GET`                   `/api/agent/:id`                           Get one of the current
                                                                     user's agents

  `DELETE`                `/api/agent/:id`                           Delete one of the
                                                                     current user's agents

  `GET`                   `/api/integrations/all`                    List connected
                                                                     integrations

  `GET`                   `/api/integrations/google/connect`         Start Google OAuth

  `GET`                   `/api/integrations/google/callback`        Handle Google OAuth
                                                                     callback

  `DELETE`                `/api/integrations/google/disconnect`      Disconnect Google

  `GET`                   `/api/integrations/instagram/connect`      Start Instagram OAuth

  `GET`                   `/api/integrations/instagram/callback`     Handle Instagram OAuth
                                                                     callback

  `DELETE`                `/api/integrations/instagram/disconnect`   Disconnect Instagram
  ------------------------------------------------------------------------------------------

Agent chat and approval request bodies are implemented in
`backend/controllers/chat.controller.js`. Agent and integration request
handling is implemented in their respective controllers.

## Pricing display

The pricing page currently displays the following plans:

  Plan        Displayed price   Credits
  --------- ----------------- ---------
  Starter                Free       100
  Pro         ₹299 (one-time)       500
  Team        ₹799 (one-time)     2,000

**Current implementation note:** These are frontend display values.
Payment processing and automatic credit management are not currently
implemented by the API.

## Scripts and tests

### Frontend

``` powershell
npm run dev
npm run build
npm run lint
npm run preview
```

### Backend

``` powershell
npm start
node --test utils/emailBody.test.js utils/rateLimitRetry.test.js
```

Run commands from the relevant `frontend` or `backend` directory.

## Security

-   Never commit `.env` files, Firebase service-account JSON files,
    OAuth secrets, API keys, or encryption keys.
-   Use strong, distinct values for `JWT_SECRET`, `MCP_AUTH_SECRET`, and
    `ENCRYPTION_KEY`.
-   Keep Firebase Admin credentials on the backend. Never expose server
    secrets through frontend `VITE_` variables.
-   Configure production OAuth redirect URIs and CORS origins to exact
    HTTPS URLs.
-   Keep provider tokens encrypted and restrict access to authenticated
    users.
-   Preserve the approval flow for external actions; do not bypass it.
-   Do not report an external action as completed unless the relevant
    tool confirms success.

## Current implementation notes

-   The pricing page presents plans, but payment processing and
    automatic credit deduction are not implemented by the API.
-   Provider integrations require their own credentials and user
    authorization.
-   Image analysis does not publish images. Instagram publishing is a
    separate, explicit action.
-   Tool availability depends on both the agent's selected tools and the
    tools exposed by the backend MCP server.

## Author

**Avishek Kumar Gupta**\
Computer Engineering Student · Full-Stack Developer · AI Enthusiast

## License

No `LICENSE` file is currently included in this repository. Add an
appropriate license before redistributing the project.
