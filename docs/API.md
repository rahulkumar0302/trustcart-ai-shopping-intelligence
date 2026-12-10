# TrustCart REST API Documentation

Base URL: `http://localhost:5000/api`  
Interactive JSON OpenAPI summary is also served at `GET /api/docs`.

---

## Health & Docs

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/health` | Public | Returns DB connection state, uptime, and AI/OAuth/SMTP provider capabilities. |
| `GET` | `/docs` | Public | Returns OpenAPI 3.0.3 JSON specification. |

---

## Authentication (`/api/auth`)

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/auth/providers` | Public | Reports whether Google OAuth, SMTP, and Gemini API are configured. |
| `POST` | `/auth/register` | Public | Register a new user (`name`, `email`, `password`). Returns JWT + user. |
| `POST` | `/auth/login` | Public | Authenticate user and receive JWT. |
| `POST` | `/auth/forgot-password` | Public | Generates a 30-min reset token and sends email when SMTP is configured. |
| `POST` | `/auth/reset-password` | Public | Resets password with `{ token, password }`. |
| `GET` | `/auth/google` | Public | Initiates Google OAuth 2.0 flow (returns `501` if unconfigured). |
| `GET` | `/auth/google/callback` | Public | Google OAuth callback redirecting to client with JWT. |
| `GET` | `/auth/me` | Bearer | Returns authenticated user profile. |
| `PATCH` | `/auth/profile` | Bearer | Updates name, avatar, shopping priorities, and email notification toggle. |
| `PATCH` | `/auth/password` | Bearer | Updates password for local accounts. |

---

## Products, Reviews & Price Intelligence (`/api/products`)

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/products/meta` | Public | Lists active categories and distinct brands. |
| `GET` | `/products` | Public | Supports `search`, `category`, `brand`, `minPrice`, `maxPrice`, `minRating`, `dataSource`, `sort`, `page`, `limit`. |
| `GET` | `/products/:id` | Optional | Returns product details, approved/flagged reviews, and up to 4 similar products. |
| `GET` | `/products/:id/price-intelligence` | Public | Returns 90-day price history, low/avg/high stats, seller offers, and data-source disclaimer. |
| `POST` | `/products` | Admin | Creates a new product. |
| `PATCH` | `/products/:id` | Admin | Updates product fields, appends price history if price changed, and evaluates wishlist price alerts. |
| `DELETE` | `/products/:id` | Admin | Deletes product and associated reviews. |
| `POST` | `/products/:id/reviews` | Bearer | Publishes a customer review and recomputes product rating. |
| `POST` | `/products/reviews/:reviewId/flag` | Bearer | Flags a review for admin moderation. |
| `GET` | `/products/amazon/status` | Public | Returns Amazon India Creators API configuration status (`enabled`, `marketplace`). |
| `GET` | `/products/amazon/search` | Bearer | Live `SearchItems` query (`keywords`, `searchIndex`, `minPrice`, `maxPrice`, `sortBy`, `page`, `limit`). |
| `GET` | `/products/amazon/items/:asin` | Bearer | Live `GetItems` lookup for a 10-character Amazon.in ASIN. |
| `POST` | `/products/amazon/items/:asin/import` | Admin | Imports/updates a live Amazon.in ASIN into the TrustCart catalog and evaluates price alerts. |

---

## AI Intelligence (`/api/ai`)

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/ai/reviews/:productId/analyze` | Optional | Runs Gemini AI (or heuristic fallback) review analysis; caches by review state unless `?refresh=true`. |
| `GET` | `/ai/reviews/:productId/history` | Public | Lists saved review analyses for a product. |
| `GET` | `/ai/analyses` | Bearer | Lists the signed-in user's saved analysis history. |
| `POST` | `/ai/compare` | Optional | Compares 2–4 `productIds` weighted by `priorities` and generates an AI comparison report + personalized winner. |
| `GET` | `/ai/compare/history` | Bearer | Lists the user's saved comparison reports. |
| `GET` | `/ai/assistant/sessions` | Bearer | Lists saved AI Shopping Assistant conversation sessions. |
| `GET` | `/ai/assistant/sessions/:id` | Bearer | Retrieves full message history for a session. |
| `DELETE` | `/ai/assistant/sessions/:id` | Bearer | Deletes a chat session. |
| `POST` | `/ai/assistant/chat` | Bearer | Sends a natural-language query with optional `budgetMax` & `preferredCategory`; returns catalog-grounded recommendations and alternatives. |

---

## Wishlist, Notifications & User Dashboard

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/wishlist` | Bearer | Lists user wishlist items populated with product details. |
| `POST` | `/wishlist` | Bearer | Adds/updates a product with `targetPrice`, `notifyOnDrop`, and `notes`. |
| `PATCH` | `/wishlist/:id` | Bearer | Updates target price or notification settings. |
| `DELETE` | `/wishlist/:id` | Bearer | Removes item from wishlist. |
| `POST` | `/wishlist/check-alerts` | Bearer | Evaluates all wishlist items against current prices and creates alerts if targets are met. |
| `GET` | `/notifications` | Bearer | Paginated notifications and `unreadCount`. |
| `PATCH` | `/notifications/read-all` | Bearer | Marks all notifications read. |
| `PATCH` | `/notifications/:id/read` | Bearer | Marks single notification read. |
| `DELETE` | `/notifications/:id` | Bearer | Deletes notification. |
| `GET` | `/dashboard` | Bearer | Returns shopping stats, price tracking, recent activity, saved analyses, comparisons, and personalized suggestions. |

---

## Admin Control Center (`/api/admin`)

All endpoints require `Bearer` token with `role === "admin"`.

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/admin/analytics` | Platform counts, category distribution, AI usage & latency metrics, and recent AI logs. |
| `GET` | `/admin/users` | Lists users with optional `?search=`. |
| `PATCH` | `/admin/users/:id` | Updates user `role` (`user`/`admin`) or `isActive`. |
| `GET` | `/admin/products` | Lists all products including inactive ones. |
| `GET` | `/admin/categories` | Lists all categories. |
| `POST` | `/admin/categories` | Creates a category. |
| `PATCH` | `/admin/categories/:id` | Updates a category. |
| `DELETE` | `/admin/categories/:id` | Deletes an unused category. |
| `GET` | `/admin/reviews` | Lists reviews (`?status=suspicious` or moderation status). |
| `PATCH` | `/admin/reviews/:id/moderate` | Sets `moderationStatus` (`approved`, `flagged`, `hidden`) and recomputes product rating. |
