# CareerPilot AI — Backend

Express API + WebSocket server. Wraps the Gemini API for resume parsing,
skill-gap analysis, roadmap generation, mock interview questions/evaluation,
a RAG-backed career knowledge search, a text chat endpoint, and a live audio
voice-coach WebSocket.

## Requirements

- Node.js 20+ (Node 22 recommended, matches `@types/node` in package.json)

## Local development

```bash
cp .env.example .env
```
Open `.env` and set `GEMINI_API_KEY` to a real key from
https://aistudio.google.com/apikey. Leave `PORT` as `3000` and `CORS_ORIGIN`
as `http://localhost:5173` (the frontend's default dev port) unless you've
changed either.

```bash
npm install
npm run dev
```

This starts the server at `http://localhost:3000` with auto-reload on file
changes. Verify it's up:
```bash
curl http://localhost:3000/api/health
```

## Environment variables

| Variable         | Required | Description                                                                 |
|------------------|----------|-------------------------------------------------------------------------------|
| `GEMINI_API_KEY` | Yes      | Your Gemini API key. Without it, endpoints fall back to mock/placeholder data instead of failing outright. |
| `PORT`           | No       | Port to listen on locally. In production, the hosting platform sets this for you — don't set it yourself on Elastic Beanstalk. |
| `CORS_ORIGIN`    | No       | Comma-separated list of allowed frontend origins. Unset = allow any origin (fine for local dev, tighten for production). |

## API endpoints

All under `http://localhost:3000` locally:

- `GET  /api/health` — status check
- `POST /api/rag/search` — semantic search over the built-in career knowledge base
- `POST /api/resume/parse` — resume analysis (upload as base64)
- `POST /api/skills/assess` — skill-gap analysis
- `POST /api/roadmap/generate` — personalized career roadmap
- `POST /api/interview/questions` — generate mock interview questions
- `POST /api/interview/evaluate` — evaluate interview answers
- `POST /api/text-chat` — AI career assistant chat (supports streaming via `stream: true`)
- `WS   /api/live-coach` — live audio voice coaching (Gemini Live API)

## Production build

```bash
npm run build   # bundles src/index.ts -> dist/index.cjs with esbuild
npm start       # runs dist/index.cjs
```

## Deploying to AWS Elastic Beanstalk

This folder is ready to zip and upload as-is (minus `node_modules` and
`dist`, which EB generates itself — your `.gitignore` already excludes both).

1. **Zip it.** From inside `backend/`:
   ```bash
   zip -r ../careerpilot-backend.zip . -x "node_modules/*" "dist/*" ".env"
   ```
2. **Create the environment.** In the Elastic Beanstalk console: *Create
   application* → platform **Node.js** → for environment type, pick
   **Single instance** (skips the Application Load Balancer, which isn't
   covered by the free tier) → upload `careerpilot-backend.zip` as your
   application code.
3. **Set environment variables.** After the environment is created, go to
   *Configuration → Updates, monitoring, and logging → Environment
   properties* and add:
   - `GEMINI_API_KEY` = your real key
   - `CORS_ORIGIN` = your frontend's URL once you know it (comma-separate
     multiple origins if needed). You can leave this unset initially and
     add it after the frontend is deployed.
   Don't set `PORT` — Elastic Beanstalk manages that.
4. **Deploy and wait.** EB runs `npm install` automatically, which triggers
   this project's `postinstall` script to build it, then runs `npm start`
   (from the included `Procfile`).
5. **Test it:** `https://<your-env-domain>.elasticbeanstalk.com/api/health`
   should return `{"status":"ok",...}`.

### About the WebSocket voice-coach feature

Elastic Beanstalk puts nginx in front of your app, and nginx needs to be
told to pass through WebSocket upgrade headers or the `/api/live-coach`
connection will fail to handshake. This is already handled for you via
`.ebextensions/websockets.config` — no action needed, it just explains why
that file is there if you're curious.

### Troubleshooting

- **Frontend gets CORS errors calling the API** — double check `CORS_ORIGIN`
  on the backend matches the frontend's actual URL exactly (including
  `https://`, no trailing slash).
- **`/api/health` shows `"hasApiKey": false`** — the `GEMINI_API_KEY`
  environment property isn't set, or the environment hasn't finished
  redeploying since you added it.
- **Voice coach won't connect** — check the browser console for the
  WebSocket URL it's trying to reach; it should be `wss://` against your
  backend's domain, not the frontend's.
