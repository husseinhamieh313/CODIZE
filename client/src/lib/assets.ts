/** Base URL of the backend API. Empty (same origin / Vite dev proxy) by default; set VITE_API_URL
    (e.g. https://your-api.onrender.com) when the frontend is hosted separately, such as on Vercel. */
export const API_BASE = (import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '')

/** Uploaded images are stored by the backend and referenced as "/uploads/<id>.png". When the frontend lives on a
    different domain than the API, that path must point at the API. Anything else (the bundled /logo.png,
    full https:// URLs) is returned untouched. */
export const assetUrl = (u: string) => (u && u.startsWith('/uploads/') ? API_BASE + u : u)
