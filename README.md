# Where To First

A trip planner for Vrindavan and nearby areas. Create an account, manage your trips, and save the tourist locations you want to visit in each trip with coordinates, categories, timezones, and weekly opening hours.

## Tech Stack

- Next.js 16 (App Router)
- React 19
- TypeScript
- Plain CSS (existing styles preserved)
- lucide-react icons
- MongoDB Atlas
- Mongoose
- Auth.js v5 (credentials)
- React Hook Form
- Zod
- Vitest
- bcryptjs

## Getting Started

### Prerequisites

- Node.js 20.9 or newer (22+ recommended)
- npm
- A MongoDB Atlas account and cluster

### Install

```bash
npm install
```

### Environment Setup

Copy the example environment file:

```bash
cp .env.example .env.local
```

On Windows PowerShell:

```powershell
Copy-Item .env.example .env.local
```

Fill in `MONGODB_URI` and `AUTH_SECRET` in `.env.local`. `AUTH_URL` is optional and defaults to the request host. Never commit `.env.local`; it is already excluded by `.gitignore`.

### MongoDB Atlas Setup

1. Create a free cluster in [MongoDB Atlas](https://www.mongodb.com/atlas).
2. Create a database user under **Database Access**.
3. Add your current IP address under **Network Access**. For deployed environments, add the deployment provider's outbound IPs.
4. Open the cluster and choose **Connect** > **Drivers**.
5. Copy the connection string and replace `<password>` with the database user's password. Add a database name before the query string, for example:

   ```text
   mongodb+srv://<username>:<password>@<cluster>.mongodb.net/where-to-first?retryWrites=true&w=majority
   ```

6. URL-encode special characters in the password before placing it in the URI.
7. Set the value in `.env.local`:

   ```dotenv
   MONGODB_URI=mongodb+srv://...
   ```

Generate a required `AUTH_SECRET` with:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

Set `AUTH_URL` to the application URL, for example `http://localhost:3000`. `NEXTAUTH_URL` is accepted as a fallback. Use a strong, unique secret in every environment.

### Development

```bash
npm run dev
```

Open http://localhost:3000.

## Available Scripts

| Script | Description |
| --- | --- |
| `npm run dev` | Start the Next.js development server |
| `npm run build` | Create an optimized production build |
| `npm run start` | Start the production server (after build) |
| `npm run lint` | Run ESLint |
| `npm run typecheck` | Run the TypeScript compiler without emitting files |
| `npm test` | Run the Vitest suite once |

## Routes

| Route | Description |
| --- | --- |
| `/login` | Sign in with email and password |
| `/register` | Create an account |
| `/` | Authenticated home page with the user's trips |
| `/trips` | Authenticated trip dashboard with create, edit, and delete |
| `/trips/[tripId]` | Authenticated trip details with place management |
| `/api/auth/[...nextauth]` | Auth.js session and callback endpoints |
| `/api/auth/register` | Account registration API, rate limited |
| `/api/trips` | List or create trips for the signed-in user |
| `/api/trips/[tripId]` | Get, update, or delete a trip owned by the signed-in user |
| `/api/trips/[tripId]/places` | List or create places for an owned trip |
| `/api/places/[placeId]` | Get, update, or delete a place owned by the signed-in user |
| `/api/health` | Application and MongoDB connectivity health check |

`/` and `/trips` are protected by the proxy and dashboard layout. Unknown URLs render the shared not-found page.

## Authentication

- Credentials-based Auth.js v5 sessions using JWT cookies valid for seven days.
- Passwords are hashed with bcrypt using cost factor 12.
- Login and registration attempts are rate limited with MongoDB-backed counters.
- Unauthenticated page requests redirect to `/login` with a safe `callbackUrl`.
- Trip API requests without a session return `401 UNAUTHORIZED`.

## Trip Management

Trips are scoped to the authenticated user. A trip contains a name, destination, optional description, status (`upcoming`, `active`, or `completed`), and optional start and end dates. Every query includes both the trip id and the session user id, and another user's trip is reported as not found.

```text
GET    /api/trips
POST   /api/trips
GET    /api/trips/:tripId
PATCH  /api/trips/:tripId
DELETE /api/trips/:tripId
```

Successful responses use `{ "ok": true, "data": { "trip": ... } }` or `{ "ok": true, "data": { "trips": [...] } }`. Errors use `{ "ok": false, "error": { "code": "...", "message": "..." } }`.

## Place Management

Each place belongs to exactly one trip and one authenticated user. A place stores a name, optional description, category, address, and image URL, required latitude and longitude, an IANA timezone, and an optional weekly opening-hours schedule (Sunday = `0` through Saturday = `6`, matching `Date#getDay()`). Each weekday is either closed, open 24 hours, or has one or more non-overlapping `HH:mm` periods; overnight periods cross midnight, matching times and duplicate weekdays are rejected, and legacy single-period records are normalized on read.

```text
GET    /api/trips/:tripId/places
POST   /api/trips/:tripId/places
GET    /api/places/:placeId
PATCH  /api/places/:placeId
DELETE /api/places/:placeId
```

Every request requires a session. The user id always comes from the server-side session, never the request body. Listing or creating places verifies that the trip belongs to the signed-in user, and every place read, update, or delete is matched against both the place id and the user id. Malformed ObjectIds return `400 VALIDATION_ERROR`; foreign resources return `404` so their existence is not disclosed.

Places use a compound `{ tripId: 1, userId: 1 }` index plus indexes for owner listing and trip/name lookup. Deleting a trip cascades to its places inside a MongoDB transaction. If the deployment does not support transactions (for example a standalone local MongoDB), the service falls back to deleting places first and then the trip, so orphaned place records are never left behind.

The trip details page shows the place list with image fallbacks, an empty state, and create, edit, and delete dialogs. Each card shows a live open/closed status computed in the place's timezone from the saved weekly schedule; it refreshes about once a minute, when the tab becomes visible, and after saving hours. After an explicit user action, the list can also request the browser's current location, show the straight-line distance on each place card, and sort nearest-first. Coordinates are held only in client memory for the current view and are never sent to the API, logged, or stored.

Each place card also links to Google Maps directions in a new tab, with driving, walking, bicycling, or transit selected from the shared toolbar. The place is always the destination; the temporary browser location is used as the origin when available and omitted otherwise. When no origin is available, the card offers a copy-coordinates fallback. Directions use a plain URL with no API key, SDK, backend request, in-app map, or stored route data.

## Health Check

The health endpoint is available at:

```text
GET /api/health
```

A healthy response returns HTTP `200`:

```json
{
  "ok": true,
  "data": {
    "status": "ok",
    "database": "connected",
    "checkedAt": "2026-01-01T00:00:00.000Z"
  }
}
```

If MongoDB is unavailable, the endpoint returns HTTP `503` with `status: "degraded"` and `database: "disconnected"`. It never returns connection strings, credentials, hostnames, or driver errors.

Example:

```bash
curl http://localhost:3000/api/health
```

## Project Structure

```text
src/
├─ app/
│  ├─ (dashboard)/
│  │  ├─ layout.tsx           # Authenticated app shell
│  │  ├─ page.tsx             # "/" trips overview (same dashboard)
│  │  └─ trips/
│  │     ├─ page.tsx          # "/trips" trip dashboard
│  │     ├─ loading.tsx
│  │     ├─ error.tsx
│  │     └─ [tripId]/
│  │        ├─ page.tsx       # "/trips/[tripId]" trip details
│  │        ├─ loading.tsx
│  │        ├─ error.tsx
│  │        └─ not-found.tsx
│  ├─ api/
│  │  ├─ auth/[...nextauth]/route.ts
│  │  ├─ auth/register/route.ts
│  │  ├─ trips/route.ts       # GET/POST /api/trips
│  │  ├─ trips/[tripId]/route.ts
│  │  ├─ trips/[tripId]/places/route.ts  # GET/POST trip places
│  │  ├─ places/[placeId]/route.ts       # GET/PATCH/DELETE place
│  │  └─ health/route.ts
│  ├─ login/page.tsx
│  ├─ register/page.tsx
│  ├─ layout.tsx
│  ├─ not-found.tsx
│  └─ globals.css
├─ auth.ts                    # Auth.js credentials provider
├─ auth.config.ts             # Session and proxy-safe config
├─ proxy.ts                   # Protected route matcher
├─ components/
│  ├─ layout/
│  │  ├─ AppShell.tsx
│  │  └─ SiteHeader.tsx
│  └─ shared/
│     ├─ Dialog.tsx
│     ├─ Dialog.css
│     ├─ ErrorState.tsx
│     ├─ LoadingState.tsx
│     └─ states.css
├─ features/
│  ├─ auth/
│  │  ├─ actions.ts
│  │  ├─ components/
│  │  ├─ lib/rate-limit-policy.ts
│  │  └─ validations/auth.ts
│  ├─ trip-places/
│  │  ├─ components/
│  │  ├─ lib/
│  │  └─ validations/place.ts
│  └─ trips/
│     ├─ components/
│     ├─ lib/
│     └─ validations/trip.ts
├─ lib/
│  ├─ api/
│  ├─ auth/session.ts
│  ├─ db/mongoose.ts
│  ├─ errors/app-error.ts
│  ├─ security/
│  ├─ validations/common.ts
│  ├─ env.ts
│  └─ logger.ts
├─ models/
│  ├─ Place.ts
│  ├─ Trip.ts
│  ├─ User.ts
│  └─ RateLimit.ts
├─ services/
│  ├─ health.service.ts
│  ├─ place.service.ts
│  ├─ trip.service.ts
│  └─ user.service.ts
├─ types/
│  ├─ api.ts
│  ├─ auth.ts
│  ├─ place.ts
│  └─ trip.ts
```

## Environment Variables

| Variable | Required | Description |
| --- | --- | --- |
| `MONGODB_URI` | Yes | MongoDB Atlas connection string. Server-only. |
| `AUTH_SECRET` | Yes | Auth.js signing secret, at least 32 characters. Server-only. |
| `AUTH_URL` | No | Canonical application URL. Defaults to the request host. |
| `NEXTAUTH_URL` | No | Backwards-compatible fallback for `AUTH_URL`. |

Rules:

- Never commit `.env.local`.
- Never expose server secrets through `NEXT_PUBLIC_` variables.
- Add only browser-safe values with the `NEXT_PUBLIC_` prefix.
- Required environment variables are validated on first server use with a meaningful error.

## Data

Users, rate-limit counters, trips, and places are persisted in MongoDB. Places are stored in their own collection and are always scoped by trip and user. No location data is bundled with the application.

## Architecture Notes

- Server Components are the default. Client Components are used for forms, dialogs, and interactive views.
- The App Router owns routing and composition; feature code lives under `src/features`.
- Database and environment configuration are server-only.
- The Mongoose connection is cached globally to reuse connections and survive development hot reloads.
- Trip and place data access is centralized in `trip.service.ts` and `place.service.ts`, scoped by session user id. Deleting a trip removes its places transactionally, with a documented fallback for deployments without transactions.
- Place CRUD UI lives in `src/features/trip-places`; the home page and `/trips` both render the trip dashboard from MongoDB.
- Google Maps directions are built client-side by `buildGoogleMapsDirectionsUrl()` as a plain deep link; no API key, Maps SDK, network call, or in-app map is used.
- Unit tests use Vitest with mocked Mongoose models; `server-only` is aliased to a no-op in `vitest.config.ts`.
- API routes return consistent `{ ok, data }` or `{ ok, error }` responses.
- Errors are centralized and mapped to safe public messages.

## Production

```bash
npm run build
npm run start
```

Set `MONGODB_URI`, `AUTH_SECRET`, and `AUTH_URL` in the production environment before starting the server. Use HTTPS in production so Auth.js issues secure session cookies.
