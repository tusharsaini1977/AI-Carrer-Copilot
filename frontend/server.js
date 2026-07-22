// Minimal static file server for the built frontend (frontend/dist).
//
// Used in production (e.g. on Elastic Beanstalk) after `npm run build`.
// For local development with hot-reload, use `npm run dev` instead — this
// server does not rebuild or watch files.
import express from "express";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distPath = path.join(__dirname, "dist");

const app = express();

// Elastic Beanstalk (and most PaaS hosts) assign the port dynamically.
const PORT = Number(process.env.PORT) || 3000;

app.use(express.static(distPath));

// SPA fallback: any route that isn't a static file goes to index.html.
app.get("*", (req, res) => {
  res.sendFile(path.join(distPath, "index.html"));
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`CareerPilot AI frontend (static build) running on http://localhost:${PORT}`);
});
