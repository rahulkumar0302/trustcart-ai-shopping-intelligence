# TrustCart Production Deployment Guide

## 1. Pre-Deployment Checklist

1. **Secrets & Environment Isolation**:
   - Confirm `.env`, `server/.env`, and `client/.env` are excluded from version control (`.gitignore` already ignores `.env` and `.env.*` while tracking `!.env.example`).
   - Copy `server/.env.example` and `client/.env.example` as templates—never commit real secrets.
2. **Required Server Environment Variables (`NODE_ENV=production`)**:
   - `NODE_ENV=production`
   - `PORT=5000` (or platform-assigned port)
   - `CLIENT_URL=https://app.yourdomain.com` (supports comma-separated origins for CORS; server refuses to boot in production if omitted)
   - `MONGODB_URI=mongodb+srv://...` (server refuses to boot in production if omitted)
   - `JWT_SECRET` (cryptographically random string `>= 32` characters; server refuses to boot in production if shorter or missing)
   - `GEMINI_API_KEY` (server-side only; if omitted or quota-limited, TrustCart falls back safely to deterministic heuristic mode)
   - `GEMINI_MODEL=gemini-3.5-flash-lite`
3. **Optional Production Integrations**:
   - **Google OAuth 2.0**: `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_CALLBACK_URL=https://api.yourdomain.com/api/auth/google/callback`
   - **SMTP Email Alerts**: `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`
   - **Amazon India Creators API (`www.amazon.in`)**: `AMAZON_CREATORS_CREDENTIAL_ID`, `AMAZON_CREATORS_CREDENTIAL_SECRET`, `AMAZON_CREATORS_VERSION` (`3.2` for LwA or `2.2` for Cognito), `AMAZON_PARTNER_TAG`, `AMAZON_MARKETPLACE=www.amazon.in`, `AMAZON_CACHE_TTL_SECONDS=3600`
4. **Required Client Environment Variables**:
   - `VITE_API_URL=https://api.yourdomain.com/api` (or `/api` when served behind a same-origin reverse proxy)

---

## 2. Build & Start Steps

### Backend (`server/`)
```bash
cd server
npm ci --omit=dev
npm start
```
Ensure `server/vendor/creatorsapi-nodejs-sdk/dist/` remains tracked in Git (while `node_modules/` stays ignored) so `npm ci --omit=dev` resolves `superagent` without requiring Babel devDependencies on Render.
On first boot against an empty MongoDB database, `seedCatalogIfEmpty()` seeds sample categories, products, and reviews (`dataSource: 'sample'`). To create an initial admin account without hardcoding credentials, set `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` temporarily in the server environment or promote an account directly in MongoDB (`role: 'admin'`).

### Frontend (`client/`)
```bash
cd client
npm ci
npm run build
```
Serve `client/dist/` via CDN / Nginx / static host with SPA fallback (`try_files $uri /index.html;`).

---

## 3. Security & Verification Checks
- **Headers & Sanitization**: `helmet`, `cors` (origin allowlist via `CLIENT_URL`), `express-mongo-sanitize`, and `express-rate-limit` (global, auth, AI limiters) are enabled in `server/src/app.js`.
- **Trust Proxy**: `app.set('trust proxy', 1)` is configured for reverse proxies (Nginx, Render, Railway, Cloud Run, ALB) so client IPs and rate limits work accurately.
- **Health Check**: Configure platform health probes against `GET /api/health` (`200 OK` when MongoDB is connected).
