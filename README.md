# EventHub — Event Ticket Booking System

A full-stack **Event Ticket Booking System** built with **Test-Driven Development (Red-Green-Refactor)**, **Clean Architecture**, **SOLID principles**, transactional seat integrity in **PostgreSQL (Prisma ORM)**, and a responsive **React + TypeScript + Tailwind CSS v4** single-page application supporting **Light & Dark themes**.

> **Live Application (Render + Supabase PostgreSQL):**
> - **Frontend:** https://eventhub-web-7ex3.onrender.com
> - **Backend API:** https://eventhub-event-ticket-booking-system.onrender.com (`/api/health`)
>
> **Verified Full-Stack Status:** **158 automated tests passing** (`97` backend unit + live Supabase PostgreSQL integration tests; `61` frontend unit + component integration tests) plus live desktop & mobile E2E verification.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 18, TypeScript, Vite 6, Tailwind CSS v4, React Router v6, Lucide React, Context API |
| **Backend** | Node.js, Express, TypeScript (`strict`), Zod validation, `jsonwebtoken` (JWT), `bcryptjs`, Helmet, CORS |
| **Database & ORM** | PostgreSQL (Supabase), Prisma ORM (`$transaction`, parameterized SQL, migrations, RLS & check constraints, seed) |
| **Testing & QA** | Vitest, Supertest, React Testing Library, `@testing-library/user-event`, jsdom, `@vitest/coverage-v8` |
| **Deployment** | Render ([`render.yaml`](./render.yaml) Web Service + Static Site with SPA rewrite) & Supabase PostgreSQL |

---

## System Architecture

```mermaid
flowchart TB
  Client["React 18 SPA (Vite + Tailwind CSS v4)\nContext (Auth / Theme) • Domain Rules • Fetch JWT Client"]
  Router["Render Routing / Vite Proxy\n/* -> SPA Static Site | /api/* -> Express REST API"]
  Pres["Presentation Layer\nRoutes -> Auth & RBAC Middleware -> Zod -> Controllers -> ErrorHandler"]
  App["Application Services\nAuthService • EventService • BookingService"]
  Dom["Domain Layer (SOLID / DIP)\nEntities • DomainError Hierarchy • Repository & Security Interfaces"]
  Infra["Infrastructure Layer\nPrisma Repositories ($transaction) • BcryptPasswordHasher • JwtTokenService"]
  DB[("Supabase PostgreSQL\nusers • events • bookings (RLS + Checks)")]

  Client -->|"HTTPS / JSON + Bearer JWT"| Router
  Router --> Pres
  Pres --> App
  App --> Dom
  App --> Infra
  Infra -->|"Parameterized SQL"| DB
```

### Key Design Guarantees
- **Atomic Concurrency & Data Integrity:** Booking (`POST /api/events/:id/book`) and cancellation (`POST /api/bookings/:id/cancel`) execute inside Prisma `$transaction` boundaries with conditional row checks (`seatsAvailable >= tickets`, `dateTime > NOW()`, `status = 'CONFIRMED'`), preventing overselling and double cancellation.
- **Historical Price Snapshot:** Confirmed bookings persist `totalPrice` at booking time so later price edits do not alter past receipts.
- **Validation, Auth & RBAC:** Zod validates requests at HTTP boundaries; JWT protects `/api/events*` and `/api/bookings*`; registration always assigns `USER`; `EventFormModal` and `EventService` enforce `ticketPrice > 0` and `seatsAvailable >= 1`.
- **Editorial Visual Design & Light-Default Theme:** Clean neutral surfaces (`#F8F9FA` light / `#0B0D11` dark) paired with royal blue (`blue-600`) primary actions, category-curated event photography (`public/images/`), underline category tabs, split-screen auth layout, and Tailwind v4 class-based `.dark` theme toggle.

---

## Project Structure

### Backend (`backend/`)
```text
backend/
├── tsconfig.build.json                       # Production TypeScript config (compiles src/ only -> dist/)
├── prisma/
│   ├── schema.prisma                         # PostgreSQL models: User, Event, Booking (DATABASE_URL + DIRECT_URL)
│   ├── migrations/                           # Versioned Prisma SQL migrations (init + RLS & check constraints)
│   └── seed.ts                               # Idempotent seed (Admin, Demo Users, 17 events, bookings)
├── src/
│   ├── domain/
│   │   ├── entities/                         # User, Event, Booking entities
│   │   ├── errors/                           # DomainError hierarchy (400/401/403/404/409)
│   │   ├── repositories/                     # IUserRepository, IEventRepository, IBookingRepository
│   │   └── security/                         # IPasswordHasher, ITokenService
│   ├── services/                             # AuthService, EventService, BookingService
│   ├── infrastructure/
│   │   ├── db/                               # Prisma client singleton
│   │   ├── repositories/                     # Prisma repository implementations
│   │   └── security/                         # BcryptPasswordHasher, JwtTokenService
│   ├── presentation/
│   │   ├── app.ts                            # Composition root, CORS, Helmet, production JWT check, /api/health
│   │   ├── controllers/                      # AuthController, EventController, BookingController
│   │   ├── middlewares/                      # JWT auth, ADMIN role check, centralized errorHandler
│   │   ├── routes/                           # authRoutes, eventRoutes, bookingRoutes
│   │   ├── utils/                            # asyncHandler
│   │   └── validators/                       # Zod schemas (auth, events, bookings)
│   └── server.ts                             # HTTP server bootstrap (0.0.0.0) & graceful shutdown
└── tests/
    ├── unit/                                 # Auth, Events, Bookings, ErrorHandler, CORS/Health unit suites
    └── integration/                          # Live Supabase PostgreSQL & concurrency integration tests
```

### Frontend (`frontend/`)
```text
frontend/
├── index.html                                # Inter & JetBrains Mono fonts, inline SVG favicon
├── vite.config.ts                            # Vite dev server (:5173) + /api proxy to :5000
├── public/images/                            # Curated hero & category event photography
│   ├── hero-events.jpg
│   └── cat-{concert,conference,sports,theatre,comedy,workshop}.jpg
└── src/
    ├── domain/
    │   ├── types/                            # Auth, Event, Booking interfaces
    │   ├── events/eventRules.ts              # Pure canBookEvent rule
    │   └── bookings/bookingRules.ts          # Pure canCancelBooking rule
    ├── application/context/
    │   ├── AuthContext.tsx                   # Session state, JWT persistence, isAdmin, logout
    │   └── ThemeContext.tsx                  # Light-default class-based dark theme toggle
    ├── infrastructure/api/
    │   ├── httpClient.ts                     # Fetch client, Bearer JWT header, ApiError, 401 handler
    │   ├── authApi.ts                        # /auth/register, /auth/login
    │   ├── eventsApi.ts                      # /events, /events/search, admin CRUD & add-seats
    │   └── bookingsApi.ts                    # /events/:id/book, /bookings/me, /bookings/:id/cancel
    ├── presentation/
    │   ├── theme/eventTheme.ts               # Category indicator dots & curated cover photography
    │   ├── components/                       # Navbar, ProtectedRoute, EventCard, SearchFilterBar,
    │   │                                     # BookTicketsModal, BookingCard, EventFormModal,
    │   │                                     # AddSeatsModal, ModalShell, AlertBanner, AuthCard
    │   └── pages/                            # LoginPage, RegisterPage, EventsPage,
    │                                         # MyBookingsPage, AdminEventsPage
    ├── index.css                             # Tailwind v4 dark variant, Inter/JetBrains Mono fonts, transitions
    ├── App.tsx                               # Routing shell, user-scoped state reset, booking modal/banner
    └── main.tsx
```

---

## Local Setup Instructions

### Prerequisites
- **Node.js** v20+ (tested on Node.js `v24.13.0`) and **npm** v10+
- A **Supabase PostgreSQL** project (or any PostgreSQL database)

### 1. Configure Backend & Database (`backend/`)
```bash
git clone https://github.com/Msjariwala/EventHub-Event-Ticket-Booking-System.git
cd EventHub-Event-Ticket-Booking-System/backend
npm install
cp .env.example .env
```

Update `backend/.env` with your Supabase PostgreSQL connection strings (`DATABASE_URL` pooler + `DIRECT_URL` session) and a strong `JWT_SECRET`:
```env
PORT=5000
NODE_ENV=development
CORS_ORIGIN=http://localhost:5173

DATABASE_URL="postgresql://postgres.[PROJECT_REF]:[PASSWORD]@aws-0-[REGION].pooler.supabase.com:6543/postgres?pgbouncer=true&sslmode=require"
DIRECT_URL="postgresql://postgres.[PROJECT_REF]:[PASSWORD]@aws-0-[REGION].pooler.supabase.com:5432/postgres?sslmode=require"

JWT_SECRET="replace-with-a-long-random-secret-key"
JWT_EXPIRES_IN="1d"

ADMIN_NAME="System Admin"
ADMIN_EMAIL="admin@eventhub.local"
ADMIN_PASSWORD="AdminPassword123!"
```

Apply migrations, seed sample data, and start the API:
```bash
npm run prisma:generate
npx prisma migrate deploy
npm run prisma:seed
npm run dev        # Development server (http://localhost:5000)
# Or production: npm run build && npm start
```
The backend runs at `http://localhost:5000` (`GET /api/health`).

### 2. Configure & Run Frontend (`frontend/`)
Open a second terminal:
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173` (Vite proxies `/api/*` requests to `http://localhost:5000`).  
- **Production build:** `npm run build` (`tsc --noEmit && vite build`).
- **Live deployment override (optional):** Set `VITE_API_URL="https://<your-backend-host>/api"` and configure `CORS_ORIGIN` on the backend.

### 3. Deploy on Render (Blueprint [`render.yaml`](./render.yaml) or Manual)
1. Create a **New Blueprint Instance** in Render from this GitHub repository (Render reads `render.yaml` automatically) or configure the two services manually:
2. **`eventhub-api` (Web Service, `rootDir: backend`):**
   - **Build Command:** `npm install --include=dev && npm run build`
   - **Pre-Deploy Command:** `npx prisma migrate deploy`
   - **Start Command:** `npm start`
   - **Health Check Path:** `/api/health`
   - **Env Vars:** `NODE_ENV=production`, `DATABASE_URL` (Supabase Transaction Pooler port `6543`), `DIRECT_URL` (Session Pooler port `5432`), `JWT_SECRET` (random >= 16 chars), `CORS_ORIGIN` (e.g. `https://eventhub-web-7ex3.onrender.com`).
3. **`eventhub-web` (Static Site, `rootDir: frontend`):**
   - **Build Command:** `npm install --include=dev && npm run build`
   - **Publish Directory:** `dist`
   - **Env Var:** `VITE_API_URL=https://eventhub-event-ticket-booking-system.onrender.com/api`
   - **Redirects/Rewrites:** `/* -> /index.html` (`Rewrite`) for client-side routing.

---

## Seeded Test Accounts & Sample Data

Running `npm run prisma:seed` idempotently creates ready-to-test accounts, **17 events** (`15` upcoming across `concert`, `conference`, `sports`, `theatre`, `comedy`, `workshop` + `2` past events), and sample bookings:

| Role | Name | Email | Password | Intended Testing Scope |
| :--- | :--- | :--- | :--- | :--- |
| **ADMIN** | System Admin | `admin@eventhub.local` | `AdminPassword123!` | Create/Edit/Delete events, add seats (`/admin`), test booking-conflict delete protection |
| **USER** | Demo User | `user@eventhub.local` | `UserPassword123!` | Search/filter upcoming events, book tickets, view upcoming/past/cancelled bookings & cancel |
| **USER** | Alex Rivera | `alex@eventhub.local` | `UserPassword123!` | Verify owner-only booking/cancellation isolation (`403 Forbidden`) |

---

## API Endpoints Reference

Full request payloads, query parameters, success JSON responses, and error codes are documented in **[backend/API_DOCS.md](./backend/API_DOCS.md)**.

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Health check (`{ "status": "ok" }`) |
| `POST` | `/api/auth/register` | Public | Register a new `USER` account and receive JWT |
| `POST` | `/api/auth/login` | Public | Authenticate user and receive JWT |
| `GET` | `/api/events` | Authenticated | List upcoming events ordered by `dateTime` |
| `GET` | `/api/events/search` | Authenticated | Filter upcoming events by `name`, `venue`, `category`, `startDate`, `endDate`, `minPrice`, `maxPrice` |
| `POST` | `/api/events` | `ADMIN` only | Create event (`eventCode` unique, `ticketPrice > 0`, `seatsAvailable >= 1`) |
| `PUT` | `/api/events/:id` | `ADMIN` only | Update event details |
| `DELETE` | `/api/events/:id` | `ADMIN` only | Delete event (`409` if bookings exist) |
| `POST` | `/api/events/:id/add-seats` | `ADMIN` only | Atomically increment `seatsAvailable` |
| `POST` | `/api/events/:id/book` | Authenticated | Atomically book integer tickets `>= 1`, snapshot `totalPrice` |
| `GET` | `/api/bookings/me` | Authenticated | List logged-in user's bookings |
| `POST` | `/api/bookings/:id/cancel` | Owner only | Cancel booking before event start and restore seats atomically |

---

## Test Reports & Coverage

| Suite | Command | Result | Coverage (Stmts / Branch / Funcs / Lines) | Full Report |
| :--- | :--- | :--- | :--- | :--- |
| **Backend** | `cd backend && npm run test:coverage` | **14 / 14 files**, **97 / 97 tests** (`85` unit + `12` Supabase PostgreSQL integration) | **96.38%** / **89.53%** / **99.04%** / **96.38%** | [Backend Report](./reports/backend-test-report.md) |
| **Frontend** | `cd frontend && npm run test:coverage` | **23 / 23 files**, **61 / 61 tests** | **95.31%** / **89.37%** / **90.67%** / **95.31%** | [Frontend Report](./reports/frontend-test-report.md) |

---

## Screenshots (Light & Dark Themes — User & Admin)

### Authentication (Login — Light & Dark)
| Light Mode (Default) | Dark Mode |
| :---: | :---: |
| ![Login Light](./docs/screenshots/01-login-light.png) | ![Login Dark](./docs/screenshots/02-login-dark.png) |

### User Dashboard — Upcoming Events & Search Filters
| Light Mode | Dark Mode |
| :---: | :---: |
| ![Events Light](./docs/screenshots/03-user-events-light.png) | ![Events Dark](./docs/screenshots/04-user-events-dark.png) |

### User Bookings & Cancellations
| Light Mode | Dark Mode |
| :---: | :---: |
| ![My Bookings Light](./docs/screenshots/05-user-bookings-light.png) | ![My Bookings Dark](./docs/screenshots/06-user-bookings-dark.png) |

### Admin Event Portal & Validation
| Admin Portal (Light Mode) | Admin Portal (Dark Mode) |
| :---: | :---: |
| ![Admin Portal Light](./docs/screenshots/07-admin-portal-light.png) | ![Admin Portal Dark](./docs/screenshots/08-admin-portal-dark.png) |

![Admin Create/Edit Validation Alert](./docs/screenshots/09-admin-modal-validation-light.png)

---

## My AI Usage

### AI Tools Used
- **Google Antigravity (`Antigravity Agentic AI`)** integrated directly into the local workspace for architecture design, Red-Green-Refactor TDD execution, full-stack debugging, browser verification, and documentation.

### How AI Was Used
1. **Requirements Analysis & Clean Architecture:** Mapped assessment requirements into separated domain entities/rules, repository & security abstractions, service classes, and modular React presentation/infrastructure layers following SOLID boundaries.
2. **Strict Single-Test TDD Workflow:** Authored failing tests (`[RED]`) one behavior at a time before minimal implementations (`[GREEN]`) and structural cleanups (`[REFACTOR]`), using semantic commit scopes and AI co-authorship trailers.
3. **Edge-Case Hardening & Full-Stack Fixes:** Collaborated with Antigravity to implement concurrent `$transaction` seat reservation checks in PostgreSQL, malformed JSON `400` handling, date-range normalization, responsive Light/Dark UI design, client/server price & seat (`> 0`) validation, layout-shift elimination, row deletion spinners, and user-switch state cleanup.
4. **Live Verification & Neon Troubleshooting:** Diagnosed Neon serverless connection timeouts (`connect_timeout=15`), transaction timeouts, and verified all 7 end-to-end user/admin browser workflows visually.

### Reflection on AI Impact
Antigravity accelerated TypeScript boilerplate, comprehensive unit/integration test coverage, and responsive Tailwind CSS implementation. Human review remained essential at every step: enforcing strict single-test commit discipline rather than batched edits, spotting subtle live UX bugs (admin `0`-price/seat form gaps, tab-switching navbar shift, stale post-logout booking banners, and delete button feedback), verifying against real PostgreSQL transactions, and sanitizing secrets before committing.

### Unedited AI Chat History
In accordance with the assessment transparency policy, the verbatim, unsummarized session history (with only database credentials and local home paths redacted) is stored in [`prompts/`](./prompts/):
- [prompts/prompts.md](./prompts/prompts.md) — Complete chronological prompt/response log.
- [prompts/session-01-antigravity.jsonl](./prompts/session-01-antigravity.jsonl) — Complete raw Antigravity JSONL session log.
