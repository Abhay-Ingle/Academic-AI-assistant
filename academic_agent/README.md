# Scholar — AI study companion

Scholar is a student workspace with account registration and login, a personal academic profile, a dashboard, and saved AI conversations. The web client is React, the application API and MongoDB models are Express/Mongoose, and the existing Python academic agent remains a separate, private AI service.

## Live deployment

Visit [Scholar](https://academic-ai-assistant-beta.vercel.app/).

## Requirements

- Node.js 18.11 or newer
- Python 3.10 or newer
- A MongoDB database (local or MongoDB Atlas)
- A model provider key configured for the Python agent

## Configure

1. Copy the settings from `.env.example` into the existing `.env` file in this directory. Do not commit `.env` or paste database credentials into source code.
2. Set `MONGODB_URI` to your rotated MongoDB connection string and `MONGODB_DATABASE=academic_ai`. URL-encode any reserved characters in the connection-string password. Keep a long random `JWT_SECRET` and a different long random `AI_SERVICE_TOKEN` (at least 32 characters each) in `.env`.
3. Configure the AI provider in `.env`, for example `LLM_PROVIDER=groq` and `GROQ_API_KEY=...`. `USE_DENSE=false` skips the first-run embedding-model download.
4. Install the dependencies:

   ```powershell
   .\.venv\Scripts\python.exe -m pip install -r requirements.txt
   Set-Location .\web
   npm install
   ```

## Run locally

From the project directory, start all three services in one terminal:

```powershell
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
Set-Location .\web
npm run dev
```

Open the Vite URL printed in the terminal (usually `http://127.0.0.1:5173`). The command starts:

- React/Vite at `http://127.0.0.1:5173`
- Express/MongoDB API at `http://127.0.0.1:4000`
- Python AI service at `http://127.0.0.1:8000`

The Express API will not start until `MONGODB_URI`, `JWT_SECRET`, and `AI_SERVICE_TOKEN` are configured. The AI service accepts chat requests only from the API when the shared token matches. Production builds can be served by Express after `npm run build`.

## Features

- Registration and sign-in with bcrypt password hashing and an HTTP-only JWT cookie.
- Profile editing for school, program, year, and study interests.
- Personal dashboard and saved, user-owned conversations.
- AI chat powered by the existing Python planner, tools, guardrails, and retrieval code.
- Per-user AI memory, note index, and generated-file directories.

## Tests

```powershell
.\.venv\Scripts\python.exe -m unittest discover -s tests -t . -v
```

The old `app.py` file is retained as legacy source only; it is not used by the React/Express application.

## Deploy to Render

The root `render.yaml` Blueprint creates the Node web app and Python AI service. Set `MONGODB_URI` and `GROQ_API_KEY` when prompted by Render; the Blueprint generates the JWT and service-to-service secrets. Configure MongoDB Atlas network access to allow connections from the deployed services before testing registration or chat.

## Deploy to Vercel

The repository-root `vercel.json` deploys the Vite frontend, Express API, and FastAPI AI service together. Create or import the Vercel project from the repository root so all three services and their shared routing are included.

Configure these environment variables in the Vercel project settings:

- `MONGODB_URI`: a rotated MongoDB connection string.
- `JWT_SECRET` and `AI_SERVICE_TOKEN`: different random values, each at least 32 characters. The same `AI_SERVICE_TOKEN` must be available to both backend services.
- `GROQ_API_KEY`: the API key for the configured Groq provider.
- `MONGODB_DATABASE=academic_ai` is optional.

The AI service writes temporary per-user memory and generated files under `/tmp`; Vercel does not guarantee that this data persists between function instances. MongoDB-backed accounts and conversations remain persistent.
