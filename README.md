# TrustCart — AI Shopping Intelligence SaaS

TrustCart is a full-stack MERN + Gemini AI shopping intelligence platform designed to help shoppers make evidence-based purchasing decisions. It combines customer review synthesis, suspicious pattern indicators, historical price intelligence, multi-product comparison, budget-aware AI shopping consultation, target-price wishlist alerts, and a role-protected admin control center.

---

## Architecture Overview

- **Frontend (`client/`)**: React 18, Vite, Tailwind CSS, Redux Toolkit, React Router, Axios, Recharts, Lucide React, Zod.
- **Backend (`server/`)**: Node.js, Express, MongoDB (Mongoose with indexes), Zod validation, JWT authentication, bcrypt password hashing, Helmet, CORS, rate limiting, `express-mongo-sanitize`, Nodemailer, Google OAuth (`google-auth-library`), and Gemini AI (`@google/genai`).

```text
TrustCart/
├── client/                 # Vite + React + Tailwind + Redux Toolkit SPA
│   └── src/
│       ├── components/     # Layout, ProductCard, ProtectedRoute, Skeletons, StateBlocks, Toasts
│       ├── pages/          # Home, Products, ProductDetail, Compare, Assistant, Wishlist, Notifications, Dashboard, Admin, Auth
│       ├── services/       # Axios client with JWT interceptor
│       └── store/          # Redux store & slices (auth, products, wishlist, notifications, compare, ui)
├── server/                 # Modular Express + MongoDB MVC Backend
│   ├── src/
│   │   ├── config/         # Zod-validated env config, MongoDB connection, logger
│   │   ├── controllers/    # Auth, Product, AI, Wishlist, Notification, Dashboard, Admin
│   │   ├── middleware/     # JWT auth & RBAC, Zod validation, rate limiters, error handler
│   │   ├── models/         # 10 Mongoose schemas with indexes
│   │   ├── routes/         # Modular Express routers + /api/docs
│   │   ├── seeds/          # Realistic sample catalog & review seeders (explicitly labeled Sample Data)
│   │   ├── services/       # Gemini AI service (with Zod validation & fallback), Price Alert, Email, OAuth
│   │   └── validators/     # Zod request schemas
│   └── tests/              # Node native integration test suite
└── docs/
    └── API.md              # REST API reference
```

---

## Implemented Modules

1. **Authentication & Security (`Module 1 & 10`)**: Registration, login, JWT Bearer authentication, `bcryptjs` hashing, forgot/reset password tokens, optional Google OAuth 2.0, user profile & priority preferences, role-based authorization (`user` / `admin`), Helmet, CORS, rate limiting, NoSQL injection sanitization, and centralized error handling.
2. **Product Management (`Module 2`)**: Full CRUD (admin), catalog search, category & brand filtering, price/rating filters, sorting, pagination, specifications, customer reviews, review flagging, and similar products.
3. **AI Review Analyzer (`Module 3`)**: Server-side Gemini API integration (`@google/genai`) with Zod schema validation, caching, timeout/quota handling, and transparent deterministic fallback (`heuristic_fallback`). Extracts summary, sentiment breakdown, pros/cons, common complaints, buying verdict, and suspicious pattern indicators (explicitly disclaimed as pattern indicators, never definitive proof of fake reviews).
4. **Product Comparison (`Module 4`)**: Compare 2–4 products side by side across price, specs, ratings, and pros/cons, with an AI comparison report and personalized winner based on user priorities.
5. **AI Shopping Assistant (`Module 5`)**: Persistent multi-session chat grounded strictly in the TrustCart catalog, with budget filtering, natural language search, recommendations, and alternatives.
6. **Price Intelligence (`Module 6`)**: Interactive 90-day price history area charts (Recharts), lowest/average/highest recorded prices, seller comparisons, and explicit `Sample Data` vs `Live Data` labeling.
7. **Wishlist & Notifications (`Module 7`)**: Wishlist CRUD, target price alerts, automatic price-drop notification generation, optional SMTP email alerts, and notification center.
8. **User Dashboard (`Module 8`)**: Shopping statistics, wishlist price tracking, recent activity feed, AI review analysis history, recent comparisons, and personalized suggestions.
9. **Admin Dashboard (`Module 9`)**: Platform analytics, category distribution & AI usage charts, user role/status management, product CRUD + price-drop trigger, category management, and review moderation queue.

---

## Setup & Running Locally

### Prerequisites
- Node.js `>= 20`
- MongoDB running locally (default `mongodb://127.0.0.1:27017/trustcart`) or a MongoDB Atlas URI

### 1. Configure Environment
Copy the example environment files and fill in your secrets locally:

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

Key `server/.env` variables:
- `MONGODB_URI`: MongoDB connection string
- `JWT_SECRET`: Strong random string (`>= 32` chars in production)
- `GEMINI_API_KEY`: Optional server-side Google Gemini API key (when omitted, AI features run cleanly in `heuristic_fallback` mode without crashing)
- `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET`: Optional Google OAuth 2.0 credentials
- `SMTP_HOST` / `SMTP_USER` / `SMTP_PASS`: Optional SMTP credentials for price-drop and reset emails
- `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD`: Optional local-only env vars if you want `npm run seed` to create an admin account

### 2. Install Dependencies

```bash
npm run install:all
```

### 3. Seed Sample Catalog (Optional — server also auto-seeds empty DB on boot)

```bash
npm run seed
```

### 4. Start Backend & Frontend

In separate terminals from `e:\TrustCart`:

```bash
npm run dev:server   # Starts API on http://localhost:5000
npm run dev:client   # Starts Vite UI on http://localhost:5173
```

### 5. Run Automated Tests & Production Build

```bash
npm run test:server
npm run build:client
```

### 6. Documentation & Deployment
- REST API Reference: [docs/API.md](docs/API.md)
- Production Deployment Guide: [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)
