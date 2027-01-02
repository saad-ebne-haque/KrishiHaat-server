# KrishiHaat Server

KrishiHaat's REST API, authentication, marketplace operations, payment integration, and AI endpoint are implemented here with Express, TypeScript, MongoDB, Better Auth, and SSLCommerz.

- Live API: https://krishihaat-server-eulh.onrender.com
- Client: [../client](../client)

## Assignment requirements covered

- Account registration with profile information, email/password authentication, optional Google OAuth, and role-based API access.
- MongoDB-backed crop, batch, order, and payment domain models; Better Auth stores user and authentication records.
- Public crop and batch browsing, with server-side batch search/filter/sort and pagination.
- Role-protected buyer ordering, operator batch management, and administrator management endpoints.
- Atomic batch-stock updates to prevent overselling under concurrent orders.
- SSLCommerz payment initiation, callback/IPN handling, and payment validation.
- Dashboard summary and aggregation endpoints.
- Authenticated Gemini-powered KrishiHaat AI with per-user conversation history.

Live payment, production credentials, and external-service behavior must be verified in the corresponding deployed environments; having an integration in code does not by itself confirm a successful live transaction.

## Requirements

- Node.js 20 or later
- npm
- MongoDB connection string

## Local setup

From this directory:

```bash
npm ci
```

Copy `.env.example` to `.env` and replace its placeholders with your own values:

```env
PORT=5000
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>/<database>

STORE_ID=<sslcommerz-sandbox-store-id>
STORE_PASSWORD=<sslcommerz-sandbox-store-password>
SSL_PAYMENT_URL=https://sandbox.sslcommerz.com
SSL_VALIDATION_URL=https://sandbox.sslcommerz.com/validator/api/validationserverAPI.php

CLIENT_URL=http://localhost:3000
BACKEND_URL=http://localhost:5000
BETTER_AUTH_URL=http://localhost:5000
BETTER_AUTH_SECRET=<long-random-secret>
GOOGLE_CLIENT_ID=<optional-google-oauth-client-id>
GOOGLE_CLIENT_SECRET=<optional-google-oauth-client-secret>

GEMINI_API_KEY=<gemini-api-key>
GEMINI_MODEL=gemini-3.8-flash
IMGBB_API_KEY=<imgbb-api-key>

JWT_SECRET=<long-random-secret>
JWT_ISSUER=krishihaat
JWT_AUDIENCE=krishihaat-client
```

Keep `.env` private and configure production values in the deployment platform's secret/environment settings. Never put server credentials in the client or commit them to source control. Google sign-in is enabled only when both Google OAuth values are configured.

Start the development server:

```bash
npm run dev
```

The API root is http://localhost:5000 and the versioned API base is http://localhost:5000/api/v1. Health check: `GET /api/v1/health`.

## API overview

| Prefix | Purpose |
| --- | --- |
| `/api/auth` | Better Auth account and session endpoints |
| `/api/v1/registration` | Account registration |
| `/api/v1/auth/token` | Issue an API JWT for an authenticated session |
| `/api/v1/crops` | Crop browsing and role-protected management |
| `/api/v1/batches` | Batch browsing, query, and role-protected management |
| `/api/v1/orders` | Buyer orders and operator order views |
| `/api/v1/payments` | SSLCommerz payment, callbacks, and payment history |
| `/api/v1/users` | User/profile and role management |
| `/api/v1/admin` | Admin dashboard and approval operations |
| `/api/v1/ai/chat` | Authenticated Gemini chat; accepts an optional `conversationId` |
| `/api/v1/ai/history` | List the authenticated user's recent conversations |
| `/api/v1/ai/history/:id` | Load one of the authenticated user's conversations |

Protected endpoints require a bearer JWT. Operator and administrator routes also enforce their respective roles.

AI conversations are stored in MongoDB and scoped to the authenticated user. Gemini receives the latest conversation turns as context; history is not shared between accounts.

## Data model

The marketplace uses Mongoose models for `Crop`, `Batch`, `Order`, and `Payment`. Better Auth uses MongoDB for user and authentication records. Orders and payments reference batches; batch stock is adjusted atomically to guard against overselling.

## Scripts and verification

| Command | Description |
| --- | --- |
| `npm run dev` | Run the API with TypeScript watch mode |
| `npm run build` | Type-check and compile TypeScript into `dist/` |
| `npm start` | Start the compiled server |
| `npm run test:overselling` | Run the overselling test script; configure its required database/test data before use |

The client expects `NEXT_PUBLIC_API_URL` to point to this server's `/api/v1` base and `NEXT_PUBLIC_BETTER_AUTH_URL` to point to `/api/auth`.

Administrators can change other users' roles through `PATCH /api/v1/users/:id/role`, selecting buyer (`user`), operator, or admin. Operators still require verification before they can manage harvest batches. An admin cannot change their own role or demote the last administrator.

Image uploads are sent to the authenticated `POST /api/v1/uploads/image` endpoint as binary data. The server forwards each image to ImgBB and returns its hosted URL; crop, batch, and profile forms save that URL in their existing image fields. Set `IMGBB_API_KEY` in `server/.env` for local development and in the server deployment's environment settings for production. Do not add the key to the client or use a `NEXT_PUBLIC_` variable.
