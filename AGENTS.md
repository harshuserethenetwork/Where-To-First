<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Where To First — AI Project Context

This is the persistent project knowledge file for AI coding sessions. Read it before changing code. It records verified implementation only; keep it concise and update it after each meaningful phase. Setup, environment, and the public route table live in `README.md` — do not duplicate them here.

Last verified: 2026-12-18, branch `v0/home-dashboard-redesign` (Home-only dashboard redesigned; lint, typecheck, and tests pass; local preview blocked by missing development environment values).

## 1. Project Overview

- **Project name:** Where To First.
- **Purpose:** A private trip planner for Vrindavan and nearby areas. Users create trips and save tourist locations with coordinates, categories, timezones, and weekly opening hours.
- **Target users:** Individual travellers and visitors planning a Vrindavan itinerary. Data is private per account; there are no shared or public itineraries yet.
- **Current scope:** Account registration and login, trip CRUD, and place CRUD nested under trips. A location list is shown inside each trip with live open/closed status computed from each place's weekly schedule and IANA timezone, and can optionally use the browser's current location for straight-line distance display and nearest-first sorting. Each place can open Google Maps driving, walking, bicycling, or transit directions in a new tab, using the place as the destination and the current in-memory location as the origin when available. In-app maps, route planning, search, and pagination are not implemented.
- **Product direction:** Plain CSS with a calm, editorial travel-planning interface. In-app maps and itinerary planning remain out of backend scope; these tabs are clearly marked as coming soon. Search remains unimplemented unless explicitly requested.

## 2. Technology Stack

Versions below are the installed versions observed during this audit.

| Area | Technology |
| --- | --- |
| Framework | Next.js `16.5.1` with the App Router and Turbopack builds |
| UI runtime | React `19.2.0`, React DOM `19.2.0` |
| Language | TypeScript `5.9.3`, `strict: true`, path alias `@/*` → `src/*` |
| Database | MongoDB Atlas through Mongoose `9.13.4` |
| Authentication | Auth.js (NextAuth) `5.0.0-beta.32`, Credentials provider, JWT sessions |
| Password hashing | `bcryptjs` `3.0.3`, cost factor 12 |
| Forms | React Hook Form `7.93.0` with `@hookform/resolvers` `7.0.13` |
| Validation | Zod `4.6.7` |
| Icons | `lucide-react` `0.552.0` |
| Styling | Plain CSS, colocated per feature; no Tailwind, CSS-in-JS, or UI kit |
| Server-only guard | `server-only` `0.0.1` |
| Tests | Vitest `5.1.2` (declared `^5.1.2`, installed) |
| UI tests | `@testing-library/react` `16.3.3`, `@testing-library/dom` `10.4.2`, `jsdom` `29.1.1` (per-file `// @vitest-environment jsdom`) |
| Linting | ESLint `9.39.0` with `eslint-config-next` `16.5.1` |
| Runtime | Node.js 20.9+ recommended by `README.md` |

## 3. Architecture

### Application architecture

- Next.js App Router owns routing and server rendering.
- React Server Components are the default. `'use client'` is used only for forms, dialogs, cards with local state, error boundaries, and the header.
- Route handlers under `src/app/api` are the backend boundary. Shared business logic lives in `src/services`, persistence in `src/models`, and cross-cutting helpers in `src/lib`.
- Feature-specific UI, client API helpers, formatting, and Zod schemas live under `src/features`.
- There is one Server Action, `logoutAction` in `src/features/auth/actions.ts`; all other mutations go through REST route handlers.

### Folder structure

```text
src/
├─ app/                 App Router routes, layouts, CSS, API route handlers
│  ├─ (auth)/           /login and /register
│  ├─ (dashboard)/      /, /trips, /trips/[tripId]
│  └─ api/              auth, register, health, trips, places
├─ auth.ts              Auth.js runtime configuration
├─ auth.config.ts       Session/JWT callbacks shared with the proxy
├─ proxy.ts             Protected-route matcher for /, /trips, /trips/*
├─ components/          layout/ (AppShell, SiteHeader) and shared/ (Dialog, states)
├─ features/            auth/, trips/, trip-places/ (components, lib, validations)
├─ lib/                 api/, auth/, db/, errors/, security/, validations/, env.ts, logger.ts
├─ models/              User, Trip, Place, RateLimit
├─ services/            user, trip, place, health
└─ types/               API envelope, auth, trip, place DTOs, next-auth augmentation
tests/                  Vitest suites and the server-only mock
```

### Frontend conventions

- Server components fetch data through services and pass plain DTOs to client components.
- Client mutations use small fetch wrappers (`src/features/*/lib/*-api.ts`) that unwrap `{ ok, data }` and throw an `Error` with the server message on failure. After success, local state is updated and `router.refresh()` re-syncs server data.
- Forms use React Hook Form with `zodResolver`; inline field errors use `aria-invalid`/`aria-describedby`.
- Dialogs use the shared `src/components/shared/Dialog.tsx` with `open`, `title`, `description`, `onClose`, and optional `panelClassName`.
- Use `lucide-react` icons and preserve class naming (`trip-*`, `place-*`, `auth-*`, `app-*`); add plain CSS beside each feature. The application UI uses the forest, paper, white, ink, and citrus palette defined in `src/app/globals.css`.
- Loading, error, and not-found states use `src/components/shared/LoadingState.tsx`, `ErrorState.tsx`, and route-level `loading.tsx`, `error.tsx`, `not-found.tsx`.
- Browser geolocation is requested only after an explicit user action in `PlacesSection`. Coordinates stay in client component memory, are used only for the current view, and are never logged or sent to the API/database.
- Distance ranking is a pure utility in `src/features/trip-places/lib/distance.ts`; the trip places UI defaults to the server's newest-first order.
- Opening status is computed client-side by the pure `getOpeningStatus()` in `src/features/trip-places/lib/opening-status.ts` from the place's weekly schedule and IANA timezone. One `useNow()` ticker in `PlacesSection` (60s, visibility-change refresh, manual refresh after save) drives all cards; there is no live-status API and status is never persisted.
- Status colors are always paired with text and an icon; nearest-first sorting must remain independent of status.
- Google Maps directions use a pure URL builder in `src/features/trip-places/lib/google-maps-directions.ts` (no API key, SDK, or network request). The destination always comes from the server `PlaceDto`; the origin is only the in-memory Phase 5 location, omitted when unavailable. The toolbar travel-mode selector is shared by all cards and defaults to driving.
- Do not add a global state library or data-fetching library without an explicit requirement.

### Backend conventions

- API route handlers export `runtime = 'nodejs'` and `dynamic = 'force-dynamic'`, call `requireApiAuth()`, validate input, delegate to a service, and return a response helper.
- Services own database access, ownership checks, DTO mapping, and cascade behavior. Route handlers stay thin.
- Mongoose models are server-only and guard against model recompilation during hot reload using `models.X ?? model(...)`.
- DTOs use string ids and ISO date strings; Mongoose documents are never sent directly to clients.
- Normalize optional text to `null` before persistence. Trim and normalize emails to lowercase.

### Database connection strategy

`src/lib/db/mongoose.ts` caches one connection and one in-flight promise on `globalThis` so development hot reload and multiple requests reuse it. Options: `bufferCommands: false`, `serverSelectionTimeoutMS: 5000`, `maxPoolSize: 10`. Missing configuration raises `DATABASE_NOT_CONFIGURED`; connection failure raises `DATABASE_CONNECTION_FAILED`. `getDatabaseStatus()` maps Mongoose ready state for the health endpoint.

### Authentication architecture

- Auth.js v5 Credentials provider in `src/auth.ts`; JWT session strategy with a seven-day max age in `src/auth.config.ts`.
- Login and registration are rate limited in MongoDB (`src/lib/security/rate-limit.ts`, policies in `src/features/auth/lib/rate-limit-policy.ts`): login per IP 10/15 min, login per email 5/15 min, register per IP 5/hour. Email identifiers are SHA-256 hashed.
- `src/proxy.ts` redirects unauthenticated requests for `/`, `/trips`, and `/trips/*` to `/login` with a sanitized `callbackUrl`.
- `requireAuth()` in `src/lib/auth/session.ts` redirects unauthenticated page requests. `requireApiAuth()` throws `UNAUTHORIZED` (401) for API requests.
- `sanitizeCallbackUrl()` prevents open redirects and rejects auth routes.
- Passwords are hashed with bcrypt cost 12. Login performs a dummy hash comparison for unknown emails to reduce timing differences. `passwordHash` is `select: false`.

### API and Server Action conventions

- Endpoints (see `README.md` for the full table): `/api/auth/[...nextauth]`, `/api/auth/register`, `/api/health`, `/api/trips`, `/api/trips/[tripId]`, `/api/trips/[tripId]/places`, `/api/places/[placeId]`.
- Success: `{ "ok": true, "data": ... }`. Failure: `{ "ok": false, "error": { "code": "...", "message": "..." } }`.
- Status codes used: `200`, `201` on create, `400` malformed ids/input, `401` missing session, `404` missing or foreign-owned resources, `409` duplicate email, `429` rate limited, `500` unexpected, `503` database unavailable.
- The session user id is always authoritative; never read `userId` from a request body or query string.
- `logoutAction` is the only Server Action and calls `signOut({ redirectTo: '/login' })`.

### Validation approach

- Zod schemas live in `src/features/*/validations` and are the source of inferred input types.
- `parseOrThrow()` in `src/lib/validations/common.ts` converts Zod failures into `ValidationError` (400). `objectIdSchema` rejects malformed ids before database access.
- Trip dates are strict `YYYY-MM-DD` strings and must be ordered; stored as UTC midnight dates.
- Place coordinates accept numeric strings or numbers, then must be finite and in range. Timezones must pass `Intl.DateTimeFormat` validation. Opening hours use 24-hour `HH:mm`, Sunday `0` through Saturday `6`, and unique weekdays. Each day is closed, 24 hours, or has one or more non-overlapping periods; times cannot match, and overnight periods (close at or before open) span midnight.
- Mongoose schemas repeat key validation as a second line of defense and enforce date/opening-hours rules in `pre('validate')` hooks.

### Error-handling approach

- `AppError` carries a stable `code`, public message, HTTP `statusCode`, optional details/cause; `ValidationError` is the 400 specialization (`src/lib/errors/app-error.ts`).
- `handleRouteError()` logs server errors and maps `AppError` to the public envelope; unexpected errors become `INTERNAL_SERVER_ERROR` without leaking driver details.
- Foreign resources return `404` rather than `403` so existence is not disclosed. Malformed ids return `400` at the route boundary.
- `src/lib/logger.ts` emits JSON in production and human-readable lines in development; never log secrets or connection strings.

### Styling and UI

Plain CSS imported by the owning layout/component. Shared dialogs and state screens have their own CSS; auth, trips, places, and the Home dashboard have feature CSS. `/` has a fixed desktop sidebar with responsive mobile drawer navigation, compact welcome and create-trip actions, a local Vrindavan travel banner, and up to three recent trips rendered from the authenticated user’s real trip DTOs. Home trip cards show destination, dates, status, imagery, and a View Trip link. Overview, My Trips, Create Trip, and Logout are functional; Profile and Settings are intentionally marked Soon because account settings routes do not exist. The existing top navigation and page behavior remain in place for `/trips` and trip details. Trip details use accessible Places/Map/Trip planner tabs; only Places is implemented, while Map and Trip planner explicitly show coming-soon states. Auth screens share the same local photo and visual system. Metadata title/description are set in `src/app/layout.tsx`. The CSS tokens live in `globals.css`; no UI framework, API, schema, auth, or trip business logic was introduced.

### Testing

Vitest defaults to the Node environment, aliases `server-only` to `tests/mocks/server-only.ts`, and opts individual files into jsdom with `// @vitest-environment jsdom`. Existing suites mock Mongoose models:

- `tests/auth-session.test.ts` — session helpers and API authorization.
- `tests/distance.test.ts` — Haversine calculations, nearest-first ranking/stability, and distance formatting.
- `tests/opening-status.test.ts` — open/closed/soon status, overnight and multiple periods, 24-hour days, timezones/DST, and unavailable hours.
- `tests/place-validation.test.ts` — place, opening-hours, timezone, and ObjectId validation.
- `tests/place.service.test.ts` — place CRUD scoping, normalization, and legacy-schedule backfill.
- `tests/place-card.test.tsx` — status badge rendering, directions URL/anchor behavior, and destination copy fallback.
- `tests/travel-mode-selector.test.tsx` — rendered modes, active state, and change callback.
- `tests/google-maps-directions.test.ts` — URL building, travel modes, origin omission, coordinate rounding, and invalid destinations.
- `tests/trip-deletion.test.ts` — transaction cascade and no-transaction fallback.
- `tests/use-now.test.tsx` — ticker interval, visibility refresh, and manual refresh.

There are no automated tests for trip CRUD routes/UI, registration/login flows, or health. Current `npm test` result is 10 files / 103 tests passing.

## 4. Database Design

### Models

| Model | File | Key fields and rules |
| --- | --- | --- |
| `User` | `src/models/User.ts` | `name` (2–80), `email` (unique, lowercase, trimmed, max 254), `passwordHash` (`select: false`). Timestamps. |
| `Trip` | `src/models/Trip.ts` | `userId` (ObjectId ref User), `name` (2–120), `destination` (2–200), `description` (max 2000, nullable), `status` (`upcoming`/`active`/`completed`, default `upcoming`), `startDate`/`endDate` (nullable). `pre('validate')` requires end ≥ start. Timestamps. |
| `Place` | `src/models/Place.ts` | `userId`, `tripId` (ObjectId refs), `name` (2–150), `description` (max 2000), `latitude` (−90..90), `longitude` (−180..180), `address` (max 300), `category` (max 80), `imageUrl` (max 2048), `timezone` (max 64), `openingHours` subdocuments. Timestamps. |
| `RateLimit` | `src/models/RateLimit.ts` | `key` (unique), `count` (min 0), `expiresAt` with TTL index. Window id is embedded in `key`. |

`openingHours` subdocuments omit `_id` and contain `dayOfWeek` (0–6), `isClosed`, `is24Hours`, `periods` (`openTime`/`closeTime` `HH:mm`), plus legacy `openTime`/`closeTime` (`HH:mm` or `null`) for documents saved before periods. The model rejects duplicate weekdays, missing periods on open days, matching times, and overlapping periods. `place.service.ts` backfills legacy single-period documents into `periods` on read without a migration.

### Relationships and ownership

- One `User` owns many `Trip` records through `Trip.userId`.
- One `User` owns many `Place` records through `Place.userId`; one `Trip` has many `Place` records through `Place.tripId`.
- `Place.userId` is deliberately denormalized so every place query can be scoped by both owner and trip without a join.
- No `populate` calls are used. IDs are returned as strings in DTOs.
- Ownership rule: every read, update, and delete filters by the session `userId` plus the resource id (and `tripId` for trip-scoped place listing/creation). Another user's resource is reported as not found.
- Deleting a trip deletes its places in the same transaction; deployments without transaction support use the documented ordered fallback in `trip.service.ts` (places first, then trip).

### Indexes

- `User`: unique index on `email`.
- `Trip`: `{ userId: 1, createdAt: -1 }`, `{ userId: 1, status: 1, startDate: 1 }`.
- `Place`: `{ tripId: 1, userId: 1 }`, `{ userId: 1, createdAt: -1 }`, `{ tripId: 1, name: 1 }`.
- `RateLimit`: unique index on `key`, TTL index on `expiresAt` (`expireAfterSeconds: 0`).

## 5. Development Phases

Status reflects verified code, not the existence of a prompt or branch name.

| Phase | Feature | Status |
| --- | --- | --- |
| Phase 1 | Project Foundation | Verified complete |
| Phase 2 | Authentication | Verified complete |
| Phase 3 | Dashboard and Trip CRUD | Verified complete |
| Phase 4 | Tourist Location Management | Verified complete |
| Phase 5 | Geolocation and Distance Sorting | Verified complete |
| Phase 6 | Opening Hours and Live Status | Verified complete |
| Phase 7 | Google Maps Navigation and Directions | Verified complete |
| Phase 8 | Test Coverage and Hardening | Not started |

### Phase 1 — Project Foundation (verified complete)

- **Features:** Next.js App Router migration with React 19 and strict TypeScript; environment validation; cached MongoDB connection; health check; authenticated app shell and shared loading/error/not-found states; consistent API envelopes and centralized errors; plain-CSS foundation.
- **Important files:** `package.json`, `tsconfig.json`, `next.config.ts`, `vitest.config.ts`, `eslint.config.mjs`, `.env.example`, `src/app/layout.tsx`, `src/app/globals.css`, `src/app/not-found.tsx`, `src/components/layout/*`, `src/components/shared/*`, `src/lib/env.ts`, `src/lib/logger.ts`, `src/lib/db/mongoose.ts`, `src/lib/errors/app-error.ts`, `src/lib/api/*`, `src/services/health.service.ts`, `src/app/api/health/route.ts`, `src/types/api.ts`.
- **Database changes:** Connection helper and health status only; collections are defined by the models introduced in later phases.
- **API changes:** `GET /api/health` with `200 ok` or `503 degraded`, no infrastructure details.
- **Technical decisions:** App Router and Server Components by default; strict TypeScript; cached global Mongoose connection; server-only modules; no UI framework; no new dependencies beyond those declared.
- **Tests:** No phase-specific tests were added; verification after Phase 6 covers lint, typecheck, tests, and the production build.
- **Known issues:** Root metadata still says `Location Tracker`; unused legacy filter CSS remains in `globals.css`; `next.config.ts` is intentionally empty.

### Phase 2 — Authentication (verified complete)

- **Features:** Email/password registration, credentials login, logout, JWT session (7 days), bcrypt hashing (cost 12), duplicate-email handling, rate limiting per IP/email, protected-route proxy, safe callback URLs, and session-aware header.
- **Important files:** `src/auth.ts`, `src/auth.config.ts`, `src/proxy.ts`, `src/app/(auth)/layout.tsx`, `src/app/(auth)/login/page.tsx`, `src/app/(auth)/register/page.tsx`, `src/app/api/auth/[...nextauth]/route.ts`, `src/app/api/auth/register/route.ts`, `src/features/auth/*`, `src/lib/auth/*`, `src/lib/security/*`, `src/models/User.ts`, `src/models/RateLimit.ts`, `src/services/user.service.ts`, `src/types/auth.ts`, `src/types/next-auth.d.ts`.
- **Database changes:** `User` collection with unique lowercase email and hidden password hash; `RateLimit` collection with TTL expiry and hashed identifiers.
- **API changes:** Auth.js handlers plus `POST /api/auth/register` returning `201 { user }`; duplicate email `409 EMAIL_IN_USE`; rate limited `429 RATE_LIMITED`; trip APIs return `401` without a session.
- **Technical decisions:** Credentials + JWT rather than database sessions; session user id propagated through JWT/session callbacks; server-side session is the only source of identity; no email verification or password reset yet.
- **Tests:** `tests/auth-session.test.ts` covers missing sessions, sessions without a user id, and authenticated user mapping; it passes as part of the current 83-test suite.
- **Known issues:** No email verification, password reset, account settings, or OAuth providers; rate-limit checks require MongoDB, so authentication depends on database availability.

### Phase 3 — Dashboard and Trip CRUD (verified complete)

- **Features:** Authenticated dashboard at `/` and `/trips`; trip list ordered newest first; create/edit/delete dialogs; name, destination, optional description, status, and optional date range; per-trip detail page at `/trips/[tripId]`; route-level loading/error/not-found states; owned-only queries.
- **Important files:** `src/app/(dashboard)/layout.tsx`, `src/app/(dashboard)/page.tsx`, `src/app/(dashboard)/trips/page.tsx`, `src/app/(dashboard)/trips/[tripId]/page.tsx`, related `loading.tsx`/`error.tsx`/`not-found.tsx`, `src/app/api/trips/route.ts`, `src/app/api/trips/[tripId]/route.ts`, `src/features/trips/*`, `src/services/trip.service.ts`, `src/models/Trip.ts`, `src/types/trip.ts`.
- **Database changes:** `Trip` collection, date-range validation, and the two compound indexes listed above.
- **API changes:** `GET/POST /api/trips` and `GET/PATCH/DELETE /api/trips/[tripId]`; `201` on create; `400` malformed ids; `404` missing/foreign trips; trip delete returns the deleted trip.
- **Technical decisions:** DTO mapping with ISO strings; `YYYY-MM-DD` dates stored as UTC midnight; `force-dynamic` dashboard pages; `/` is a separate overview and `/trips` is the full trip manager; cascade delete with transaction fallback.
- **Tests:** `tests/trip-deletion.test.ts` covers transactional cascade, foreign-trip no-op, ordered fallback, and unexpected-error propagation; it passes as part of the current 83-test suite.
- **Known issues:** No search, filtering controls, or pagination; no optimistic rollback beyond error messages.

### Phase 4 — Tourist Location Management (verified complete)

- **Features:** Places nested per trip with create/edit/delete dialogs; name, description, category, address, image URL, required latitude/longitude, IANA timezone, and weekly opening hours; image fallback; empty state; recent-first list; trip-scoped and owner-scoped CRUD; trip deletion cascades to places.
- **Important files:** `src/app/api/trips/[tripId]/places/route.ts`, `src/app/api/places/[placeId]/route.ts`, `src/features/trip-places/components/*`, `src/features/trip-places/lib/*`, `src/features/trip-places/validations/place.ts`, `src/services/place.service.ts`, `src/models/Place.ts`, `src/types/place.ts`, `src/app/(dashboard)/trips/[tripId]/page.tsx`, `src/features/trips/components/TripDetails.tsx`.
- **Database changes:** `Place` collection with opening-hours subdocuments and the three indexes listed above; trip-delete cascade extended to places.
- **API changes:** `GET/POST /api/trips/[tripId]/places` and `GET/PATCH/DELETE /api/places/[placeId]`; `201` on create; `400` malformed ids; `404` missing/foreign trip or place; create/list verify trip ownership.
- **Technical decisions:** Both `tripId` and `userId` are stored on each place; opening hours are normalized, sorted by weekday, and converted to `null` times on closed days; timezone validity is checked with `Intl`; image URLs are restricted to http(s); remote images use a plain `<img>` with an error fallback; no geocoding or map dependency.
- **Tests:** `tests/place-validation.test.ts` and `tests/place.service.test.ts` cover validation, normalization, ownership scoping, and CRUD behavior; both pass as part of the current 83-test suite.
- **Known issues:** At Phase 4 completion opening hours were persisted but not shown or evaluated; Phase 6 later added live status. No map, geocoding, image upload, or duplicate-place detection.

### Phase 5 — Geolocation and Distance Sorting (verified complete)

- **Features:** Places are newest-first by default, with a `Newest first` / `Nearest first` sort control on the trip details list. Selecting `Nearest first` requests the browser's current location only after that click, sorts places by Haversine straight-line distance, and shows a distance badge on each card. Permission denial, unsupported browsers, unavailable positions, and timeouts return to newest-first with an accessible message. Coordinates stay in `PlacesSection` component memory and are never persisted, transmitted, or logged.
- **Important files:** `src/features/trip-places/lib/distance.ts`, `tests/distance.test.ts`, `src/features/trip-places/components/PlacesSection.tsx`, `src/features/trip-places/components/PlaceCard.tsx`, `src/features/trip-places/components/TripPlaces.css`.
- **Database/API changes:** None. Distance and coordinates are client-only; no fields, endpoints, or payloads were added.
- **Technical decisions:** Pure `haversineDistanceKm`, stable `rankPlacesByDistance` (distance, then original order), and `formatDistanceKm`. Geolocation options: low accuracy, 10-second timeout, 5-minute cached maximum age. The server-provided newest-first order remains the default and the fallback. UI additions reuse the existing trip/place CSS language.
- **Tests:** `tests/distance.test.ts` covers known coordinate pairs, zero distance, antipodal points, nearest-first ordering, input immutability, equal-distance stability, empty input, and distance formatting. `npm test` passes 8 files / 83 tests; lint, typecheck, and the production build pass.
- **Known issues:** Geolocation generally requires HTTPS or localhost and can be denied by the user. Distances are straight-line/air distance, not travel distance or routes. There is no map, nearest badge across trips, or distance persistence.

### Phase 6 — Opening Hours and Live Status (verified complete)

- **Features:** Each place card shows `Open`, `Closed`, `Closing soon`, `Opens soon`, or `Hours unavailable`, computed from the place's weekly schedule and IANA timezone. Status refreshes from a single 60-second ticker, on tab visibility, and after saving hours. The form supports closed days, 24-hour days, and multiple non-overlapping periods per day, including overnight periods that cross midnight.
- **Important files:** `src/features/trip-places/lib/opening-status.ts`, `src/features/trip-places/lib/use-now.ts`, `src/features/trip-places/components/PlacesSection.tsx`, `src/features/trip-places/components/PlaceCard.tsx`, `src/features/trip-places/components/PlaceFormDialog.tsx`, `src/features/trip-places/components/OpeningHoursEditor.tsx`, `src/features/trip-places/components/TripPlaces.css`, `src/features/trip-places/validations/place.ts`, `src/models/Place.ts`, `src/services/place.service.ts`, `src/types/place.ts`.
- **Database changes:** `openingHours` gains `is24Hours` and `periods[]`; legacy `openTime`/`closeTime` stay optional and are normalized into `periods` on read. No migration is required. Mongoose rejects matching times and overlapping periods.
- **API changes:** None beyond the extended place payload/DTO shape; there is no live-status endpoint.
- **Technical decisions:** Pure `getOpeningStatus(place, now)` using cached `Intl.DateTimeFormat` `formatToParts`; half-open intervals `[open, close)`; exact open is `Open`, exact close is `Closed`; "soon" means within 60 minutes; intervals touching across days merge so continuous 24-hour coverage is not reported as closing. Locally computed only—never persisted or logged. Status is independent of distance sorting.
- **Tests:** `tests/opening-status.test.ts`, `tests/place-card.test.tsx`, and `tests/use-now.test.tsx` cover status rules, overnight/multiple/24-hour days, timezones/DST, missing hours, badge rendering, and ticker refresh. `tests/place-validation.test.ts` and `tests/place.service.test.ts` were updated for the new schedule shape. `npm test` passes 8 files / 83 tests; lint, typecheck, and the production build pass.
- **Known issues:** Weekly schedule details are still not listed on cards, only current status. Status text updates at most once a minute, so a boundary change can be up to a minute late. Timezones/geolocation still depend on browser capabilities.

### Phase 7 — Google Maps Navigation and Directions (verified complete)

- **Features:** Every place card has a `Get Directions` action that opens Google Maps directions in a new tab. The place is always the destination; the Phase 5 in-memory browser location is used as the origin when available and omitted otherwise. A shared toolbar selector switches all cards between driving (default), walking, bicycling, and transit. When no location is available, a copy-coordinates fallback lets the user copy the destination. Invalid coordinates hide the directions link and show an accessible fallback message.
- **Important files:** `src/features/trip-places/lib/google-maps-directions.ts`, `src/features/trip-places/components/TravelModeSelector.tsx`, `src/features/trip-places/components/PlaceCard.tsx`, `src/features/trip-places/components/PlacesSection.tsx`, `src/features/trip-places/components/TripPlaces.css`, `tests/google-maps-directions.test.ts`, `tests/travel-mode-selector.test.tsx`, `tests/place-card.test.tsx`.
- **Database/API changes:** None. No models, services, endpoints, or payloads were added; directions are external links.
- **Technical decisions:** Pure `buildGoogleMapsDirectionsUrl()` using `URL`/`URLSearchParams` against `https://www.google.com/maps/dir/` with `api=1`, `destination`, optional `origin`, and `travelmode`. No API key, SDK, fetch, or backend proxy. Coordinates show up to six decimals with trailing zeros trimmed; invalid destinations return `null`. The link uses `target="_blank"` and `rel="noopener noreferrer"` with a descriptive accessible name.
- **Tests:** `tests/google-maps-directions.test.ts` covers URL shape, all travel modes, origin omission, rounding/encoding, and invalid destinations; `tests/travel-mode-selector.test.tsx` covers rendering, active state, and change events; `tests/place-card.test.tsx` covers the link anchor, origin/mode passthrough, invalid-coordinate fallback, and copy success/failure. `npm test` passes 10 files / 103 tests; lint, typecheck, and the production build pass.
- **Known issues:** Directions open externally in Google Maps, so their accuracy and regional mode support depend on Google. There is no in-app map, travel time, road distance, route optimization, or multi-stop planning. GPS origin is still opt-in via the Phase 5 nearest-first control.

## 6. Important Technical Decisions

These are verified conventions that future sessions must respect.

1. Use the Next.js App Router with React Server Components by default and client components only for interactivity.
2. Use strict TypeScript and the `@/*` alias; do not weaken `tsconfig.json` or use `any` as an escape hatch.
3. Use MongoDB Atlas with Mongoose, the cached global connection in `src/lib/db/mongoose.ts`, and server-only data modules.
4. Use Auth.js v5 Credentials with JWT sessions and bcrypt cost 12. Do not replace the auth stack without an explicit request.
5. Derive identity from the server session only. Never accept `userId` from the client, and keep every query scoped by the session user id.
6. Keep the API envelope and status-code conventions; use `handleRouteError()` instead of ad-hoc error JSON.
7. Validate at the boundary with Zod and again in Mongoose where invariants matter. Malformed ids are `400`; foreign resources are `404`.
8. Preserve plain CSS and the current visual language. Avoid adding Tailwind, component libraries, or a design-system rewrite.
9. Keep the user's GPS coordinates temporary and in-memory; they are never stored in MongoDB, sent in API payloads, or logged.
10. Compute distance with the Haversine formula in the pure, tested utility `src/features/trip-places/lib/distance.ts`; keep rank ordering stable for equal distances.
11. Avoid unnecessary dependencies and overengineering. Prefer existing helpers, services, and components.
12. Add or update tests for new business logic and run lint/typecheck/build when the toolchain is healthy.
13. Geolocation is opt-in through an explicit user action; preserve newest-first as the default and fall back to it on permission/availability errors.
14. Compute opening status client-side with the pure `getOpeningStatus()` utility and refresh with one shared ticker; do not add a live-status API or persist computed status.
15. Interpret opening periods as half-open `[open, close)` intervals in the place's IANA timezone. Empty schedules are `Hours unavailable`, status colors are always paired with text and an icon, and status must not affect distance sorting.
16. Open Google Maps directions through a plain URL built by the pure `buildGoogleMapsDirectionsUrl()` utility; do not add a Maps SDK, API key, backend proxy, or in-app map for this. Reuse the in-memory Phase 5 location as the origin only when available.

## 7. Development Rules for AI Agents

Every future AI agent working on this project must:

1. Read `AGENTS.md` before making changes.
2. Understand the existing architecture before proposing modifications.
3. Avoid recreating functionality that already exists.
4. Preserve established coding conventions.
5. Avoid unnecessary dependencies.
6. Use strict TypeScript.
7. Never compromise authentication or ownership checks.
8. Avoid modifying unrelated features.
9. Run relevant tests and production builds after implementation.
10. Update `AGENTS.md` after completing any meaningful implementation phase.

## 8. Current Project Status

### What currently works

- Registration, login, logout, JWT sessions, protected pages, and authenticated API calls.
- Responsive editorial UI across auth, Home overview, trips, and trip details; the Home route has a fixed desktop sidebar/mobile drawer and uses real recent-trip data, while `/trips` keeps its existing navigation and trip-management UI; local Vrindavan imagery; unsupported trip tabs are marked coming soon.
- Health check with database connectivity reporting.
- Trip list/create/edit/delete, statuses, dates, and trip detail pages, all owner-scoped.
- Place list/create/edit/delete, coordinates, category, address, image URL, timezone, and opening-hours persistence, all owner- and trip-scoped.
- Live per-place `Open`/`Closed`/`Closing soon`/`Opens soon`/`Hours unavailable` status from the weekly schedule and IANA timezone, refreshed by one 60-second ticker, on tab visibility, and after saving hours.
- Multiple opening periods, 24-hour days, closed days, and overnight periods in the place form with backward-compatible legacy normalization.
- Opt-in `Nearest first` place sorting using temporary browser coordinates, Haversine distances, and per-card distance badges, with `Newest first` as the default.
- Per-place Google Maps directions in a new tab with driving/walking/bicycling/transit selection, using the in-memory location as origin when available and a copy-coordinates fallback otherwise.
- Cascade deletion of a trip's places with transaction fallback.
- Consistent API envelopes, validation errors, safe logging, and rate limiting.
- Lint, typecheck, tests, and the production build pass.

### Partially implemented

- Map and Trip planner are labeled coming soon; saved Places and existing directions remain the only implemented trip subview.
- Tests exist for auth sessions, distance logic, place logic, opening status, the now ticker, the status badge, Google Maps URL building, the travel-mode selector, and trip deletion, but not for trip routes/UI, auth routes, or full page flows.

### Not implemented

- Weekly schedule details on cards/details, next opening-closing time as a separate field, in-app maps, route planning, travel time, road distance, geocoding, image upload, search, filtering controls, pagination, sharing, or collaboration.
- Email verification, password reset, account settings, or OAuth providers.

### Known bugs and limitations

- Map and Trip planner panels are intentionally placeholders; no map SDK or itinerary-planning backend was added.
- Weekly schedule details are not listed on cards; only the current status and next change within 60 minutes are shown. Status text updates at most once a minute, so a boundary change can be up to a minute late.
- Browser geolocation generally requires HTTPS or localhost and may be denied or unavailable; the UI falls back to newest-first with an accessible message.
- Distances are straight-line air distances, not travel routes, and there is no map or persisted/origin history.
- Google Maps directions open externally; accuracy and travel-mode availability depend on Google, and no travel time or road distance is computed or stored.
- No API or UI tests cover trip CRUD routes, registration/login, health, or full page flows.
- Rate limiting depends on MongoDB; if the database is unavailable, login/registration rate-limit checks fail rather than degrade.

### Next recommended development phase

Implement **Phase 8 — Test Coverage and Hardening** without adding product features:

- Add route-handler tests for trip CRUD, registration/login, and health, plus UI/flow tests for trip and place creation and editing.
- Audit accessibility of dialogs, status badges, the schedule editor, and the directions/travel-mode controls.
- Do not add in-app maps, routing, geocoding, live-status APIs, or search unless explicitly requested.
- Preserve the existing architecture, plain CSS, and dependency-light approach.

## 9. Future Session Workflow

Every future AI coding session must:

1. Read `AGENTS.md` first.
2. Read only the source files relevant to the requested task.
3. Check whether the requested feature already exists.
4. Identify any mismatch between this document and the actual code.
5. Propose an implementation plan before making substantial changes.
6. Wait for approval when the user requests an audit-first workflow.
7. Implement only the requested scope.
8. Test the implementation.
9. Update `AGENTS.md` with verified changes.
10. Report what changed and what remains pending.

## 10. Verification Commands

```bash
npm run dev        # development server
npm run lint       # ESLint
npm run typecheck  # tsc --noEmit; requires installed dev dependencies
npm test           # Vitest one-shot; requires installed dev dependencies
npm run build      # production build; runs type checking
```

Verification on 2026-12-18 after the UI redesign: `npm run lint`, `npm run typecheck`, `npm test` (10 files / 103 tests), and `npm run build` pass when project environment values are sourced. Browser verification covers password visibility, registration navigation, and the mobile registration layout. Authenticated local dashboard verification remains blocked because the Vercel Development environment scope has no required MongoDB/Auth values; the Preview scope does.
