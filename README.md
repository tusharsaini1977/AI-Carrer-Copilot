# CareerPilot AI 🚀

> Your AI-Powered Career Intelligence Platform
> CareerPilot AI is an intelligent career guidance platform that helps students and professionals improve their resumes, prepare for interviews, identify skill gaps, and receive personalized career roadmaps using Google's Gemini AI.

---

## ✨ Features

- 🔐 Secure Authentication (Firebase)
- 📄 AI Resume Analysis
- 📊 ATS Score Evaluation
- 🎯 Skill Gap Analysis
- 🗺 Personalized Career Roadmap
- 💬 AI Career Assistant
- 🎤 AI Mock Interview Coach
- 📈 Personalized Learning Recommendations
- ☁ Cloud Deployment on AWS Elastic Beanstalk

---

## 🛠 Tech Stack

Frontend
- React
- TypeScript
- Tailwind CSS

Backend
- Node.js / Express
- WebSocket (live voice coach)
- Firebase / Firestore

AI
- Google Gemini API

Deployment
- AWS Elastic Beanstalk

---

## 🏗 Architecture

```
User
   │
   ▼
React Frontend  (frontend/, its own app)
   │  HTTP + WebSocket, cross-origin (CORS)
   ▼
Express Backend  (backend/, its own app)
   │
   ▼
Gemini API
```

Firebase Auth/Firestore are called directly from the React frontend, not
through the backend.

---

## Future Improvements

- Multi-LLM Support
- Resume Version History
- Job Recommendation Engine
- Vector Database
- AI Career Analytics

---

## Author

Tushar Saini

---

## What changed in this version

Your original zip was a single combined project (one `package.json`, one
`server.ts` that both ran the API **and** hosted the Vite dev server for the
React frontend in the same process). That structure works fine for a
platform like Google AI Studio / Cloud Run, but it doesn't map cleanly onto
Elastic Beanstalk, and it's genuinely awkward to run and deploy the two
halves independently.

This version splits it into two completely independent apps that each have
their own `package.json`, dependencies, and can be run, built, and deployed
on their own:

```
CareerPilot-AI/
├── backend/    Express API + WebSocket server (Gemini calls live here)
└── frontend/   React + Vite + TypeScript UI
```

Specifically:
- **`backend/`** — has the Gemini-facing Express server. Previously it
  imported Vite as *middleware* to serve the frontend; that's removed, and it
  is now a pure JSON/WebSocket API with CORS enabled so a separately-hosted
  frontend can call it.
- **`frontend/`** — has the React UI. Every place it used to call a
  same-origin path like `fetch("/api/...")` now calls a full URL built from
  a `VITE_API_BASE_URL` environment variable, since the frontend and backend
  can now live on different domains/ports. A tiny `server.js` was added so
  the built frontend can also be served as its own app in production (e.g.
  on Elastic Beanstalk) — see `frontend/README.md`.
- I dropped `assets/.aistudio/` and `metadata.json` — those are Google AI
  Studio–specific scaffolding with no role outside that platform. Everything
  else from your zip is preserved.
- `firebase-applet-config.json`, `firebase-blueprint.json`, and
  `firestore.rules` moved into `frontend/`, since Firebase Auth/Firestore are
  used entirely from the client side in this app.

I tested both apps end-to-end in a sandbox before handing this back: clean
installs, `tsc` type-checks, a production build of the frontend, and the two
servers talking to each other over CORS all work.

## Quick start (local)

You'll run two servers in two terminals.

**Terminal 1 — backend:**
```bash
cd backend
cp .env.example .env
# edit .env and add your real GEMINI_API_KEY
npm install
npm run dev
```
Runs at `http://localhost:3000`.

**Terminal 2 — frontend:**
```bash
cd frontend
cp .env.example .env   # already points at http://localhost:3000, no edit needed
npm install
npm run dev
```
Runs at `http://localhost:5173` — open that in your browser.

Full details, environment variables, and troubleshooting are in
[`backend/README.md`](backend/README.md) and
[`frontend/README.md`](frontend/README.md).

## Deploying to AWS Elastic Beanstalk

Both `backend/` and `frontend/` are set up to deploy to their own Elastic
Beanstalk environment (each has a `Procfile`, and the backend has a
`.ebextensions/` config for WebSocket support). The short version:

1. Deploy `backend/` first, note its EB URL, and set `GEMINI_API_KEY` +
   `CORS_ORIGIN` as environment properties in the EB console.
2. Put that backend URL into `frontend/.env` as `VITE_API_BASE_URL`, then
   deploy `frontend/`.

Order matters here because Vite bakes `VITE_API_BASE_URL` into the build at
build time — see `frontend/README.md` for why and exactly how.

**A free-tier cost note:** an EB "load balanced" environment provisions an
Application Load Balancer, which isn't part of the free tier. Each subfolder's
README shows how to pick a **single-instance** environment instead. Also,
running two EC2 instances (one per environment) 24/7 for a full month adds up
to more hours than the 750/month free-tier allowance covers for one instance
— fine for testing and demos, just something to watch, and easy to avoid by
stopping environments you're not actively using.

Happy to walk through the actual Elastic Beanstalk console steps with you
when you're ready — just say the word.


## Quick start (local)

You'll run two servers in two terminals.

**Terminal 1 — backend:**
```bash
cd backend
cp .env.example .env
# edit .env and add your real GEMINI_API_KEY
npm install
npm run dev
```
Runs at `http://localhost:3000`.

**Terminal 2 — frontend:**
```bash
cd frontend
cp .env.example .env   # already points at http://localhost:3000, no edit needed
npm install
npm run dev
```
Runs at `http://localhost:5173` — open that in your browser.

Full details, environment variables, and troubleshooting are in
[`backend/README.md`](backend/README.md) and
[`frontend/README.md`](frontend/README.md).

## Deploying to AWS Elastic Beanstalk

Both `backend/` and `frontend/` are set up to deploy to their own Elastic
Beanstalk environment (each has a `Procfile`, and the backend has a
`.ebextensions/` config for WebSocket support). The short version:

1. Deploy `backend/` first, note its EB URL, and set `GEMINI_API_KEY` +
   `CORS_ORIGIN` as environment properties in the EB console.
2. Put that backend URL into `frontend/.env` as `VITE_API_BASE_URL`, then
   deploy `frontend/`.

Order matters here because Vite bakes `VITE_API_BASE_URL` into the build at
build time — see `frontend/README.md` for why and exactly how.

**A free-tier cost note:** an EB "load balanced" environment provisions an
Application Load Balancer, which isn't part of the free tier. Each subfolder's
README shows how to pick a **single-instance** environment instead. Also,
running two EC2 instances (one per environment) 24/7 for a full month adds up
to more hours than the 750/month free-tier allowance covers for one instance
— fine for testing and demos, just something to watch, and easy to avoid by
stopping environments you're not actively using.

Happy to walk through the actual Elastic Beanstalk console steps with you
when you're ready — just say the word.
