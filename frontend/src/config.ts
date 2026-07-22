// Now that the frontend and backend are separate apps (possibly on
// different domains/ports), every backend call needs a full URL instead of
// a same-origin relative path like "/api/...".
//
// Set VITE_API_BASE_URL in frontend/.env (see .env.example) to point at
// your backend, e.g. http://localhost:3000 for local dev, or your Elastic
// Beanstalk backend URL in production.
//
// NOTE: Vite bakes VITE_* variables into the build at build time. If you
// change this value, you must re-run `npm run build` for it to take effect
// in a production build.
const rawBaseUrl = import.meta.env.VITE_API_BASE_URL || "";

// Strip any trailing slash so callers can safely do `${API_BASE_URL}/api/...`
export const API_BASE_URL = rawBaseUrl.replace(/\/+$/, "");

/** Build a full URL to an HTTP(S) backend endpoint, e.g. apiUrl("/api/text-chat") */
export function apiUrl(path: string): string {
  return `${API_BASE_URL}${path}`;
}

/** Build a full ws:// or wss:// URL to a backend WebSocket endpoint. */
export function apiWsUrl(path: string): string {
  if (API_BASE_URL) {
    return API_BASE_URL.replace(/^http/, "ws") + path;
  }
  // Fallback: no base URL configured, assume same-origin (e.g. if the
  // frontend build is ever served from the same domain as the backend).
  const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
  return `${protocol}//${window.location.host}${path}`;
}
