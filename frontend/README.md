# CareerPilot AI — Frontend

React + TypeScript + Tailwind UI, built with Vite. Talks to the backend in
`../backend` over HTTP and WebSocket.

## Requirements

- Node.js 20+

## Local development

The backend needs to be running first (see `../backend/README.md`).

```bash
cp .env.example .env
```
The default `VITE_API_BASE_URL=http://localhost:3000` already matches the
backend's default local port, so you typically don't need to edit anything
here for local dev.

```bash
npm install
npm run dev
```

Opens at `http://localhost:5173`.

## Environment variables

| Variable              | Description                                                                                     |
|------------------------|---------------------------------------------------------------------------------------------------|
| `VITE_API_BASE_URL`    | Full URL of the backend (no trailing slash), e.g. `http://localhost:3000` or your deployed backend's URL. |

**Important:** Vite inlines `VITE_*` variables into the JavaScript bundle
*at build time*, not at server runtime. That means:
- For local dev (`npm run dev`), changing `.env` takes effect on the next
  page load — no rebuild needed, Vite's dev server reads it live.
- For a production build (`npm run build`), the value in `.env` **at the
  moment you build** is permanently baked into the output. Changing `.env`
  afterwards does nothing until you rebuild.

This is why, when deploying, you need your backend's real URL in `.env`
*before* running the build — see below.

## Production build

```bash
npm run build   # outputs static files to dist/
npm start       # serves dist/ via server.js on $PORT (or 3000 locally)
```

`npm start` is a plain static file server — useful for sanity-checking a
production build locally, and it's what Elastic Beanstalk runs.

## Deploying to AWS Elastic Beanstalk

Deploy the **backend first** (see `../backend/README.md`) so you have its
URL, then:

1. Put the backend's real URL into this folder's `.env`:
   ```
   VITE_API_BASE_URL=https://your-backend-env.elasticbeanstalk.com
   ```
2. **Zip it.** From inside `frontend/`:
   ```bash
   zip -r ../careerpilot-frontend.zip . -x "node_modules/*" "dist/*" ".env"
   ```
   (Yes, `.env` is excluded from the zip — see step 3. The build happens
   *on* Elastic Beanstalk, so what matters is the environment property, not
   the local `.env` file, once you're deploying rather than developing.)
3. **Create the environment.** Same as the backend: platform **Node.js**,
   environment type **Single instance**, upload `careerpilot-frontend.zip`.
4. **Set the environment variable.** *Configuration → Updates, monitoring,
   and logging → Environment properties*:
   - `VITE_API_BASE_URL` = your backend's URL (same value as step 1)
5. **Deploy.** The included `Procfile` runs `npm run build && npm start`,
   so the build happens fresh on Elastic Beanstalk using that environment
   property.
6. Once it's live, go back to the **backend's** environment properties and
   set `CORS_ORIGIN` to this frontend's URL, so the backend accepts requests
   from it.

### A simpler/cheaper alternative for the frontend

Since this is just a static build (HTML/CSS/JS, no server logic), hosting it
on **S3 + CloudFront** instead of a second EC2-backed EB environment is more
typical for production and is effectively free at this scale (S3's free tier
is far more generous than running a second EC2 instance). The `server.js` +
Elastic Beanstalk path above is provided because you asked for everything on
Elastic Beanstalk, and it's a fine way to learn the platform — just know it's
not the only option if AWS costs become a concern later. Ask if you'd like
help setting up the S3/CloudFront route instead.

### Troubleshooting

- **Blank page / network errors in the browser console** — check
  `VITE_API_BASE_URL` was set correctly *before* the build ran (see the note
  above); open dev tools → Network tab and confirm requests are going to the
  right backend URL.
- **CORS errors** — the backend's `CORS_ORIGIN` needs to include this exact
  frontend URL (step 6 above).
