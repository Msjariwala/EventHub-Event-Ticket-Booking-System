# Backend Test & Coverage Report

- **Generated:** 2026-12-12
- **Command:** `cd backend && npm run test:coverage` (`vitest run --coverage`)
- **Database Target (Integration Tests):** Live Neon PostgreSQL via Prisma ORM
- **Result:** **14 / 14 test files passed**, **94 / 94 tests passed**

---

## Test Suite Breakdown

### Unit Tests (`tests/unit` — 11 files, 82 tests)

| Suite | File | Tests | Status |
| :--- | :--- | :---: | :---: |
| Auth Service | `backend/tests/unit/auth/AuthService.test.ts` | 14 | Passed |
| Auth Routes (HTTP) | `backend/tests/unit/auth/authRoutes.test.ts` | 6 | Passed |
| Auth Middleware | `backend/tests/unit/auth/authMiddleware.test.ts` | 5 | Passed |
| Bcrypt Password Hasher | `backend/tests/unit/auth/BcryptPasswordHasher.test.ts` | 2 | Passed |
| JWT Token Service | `backend/tests/unit/auth/JwtTokenService.test.ts` | 2 | Passed |
| Event Service | `backend/tests/unit/events/EventService.test.ts` | 22 | Passed |
| Event Routes (HTTP) | `backend/tests/unit/events/eventRoutes.test.ts` | 11 | Passed |
| Booking Service | `backend/tests/unit/bookings/BookingService.test.ts` | 11 | Passed |
| Booking Routes (HTTP) | `backend/tests/unit/bookings/bookingRoutes.test.ts` | 4 | Passed |
| Error Handler Middleware | `backend/tests/unit/common/errorHandler.test.ts` | 4 | Passed |
| App Health & 404 Fallback | `backend/tests/unit/common/appHealthAndNotFound.test.ts` | 1 | Passed |

### Integration Tests (`tests/integration` — 3 files, 12 tests against Neon PostgreSQL)

| Suite | File | Tests | Key Scenarios Verified |
| :--- | :--- | :---: | :--- |
| Auth Integration | `backend/tests/integration/auth.integration.test.ts` | 5 | Persistence on `POST /api/auth/register`, `409` duplicate email, `POST /api/auth/login`, `401` wrong password / unregistered email, prevention of client privilege escalation (`role: 'ADMIN'` ignored) |
| Events Integration | `backend/tests/integration/events.integration.test.ts` | 3 | Admin-only `POST /api/events`, `403` for `USER`, `409` duplicate `eventCode`, upcoming-only filtering (`GET /api/events`), multi-criteria `GET /api/events/search`, update, atomic `add-seats`, and delete |
| Bookings Integration | `backend/tests/integration/bookings.integration.test.ts` | 4 | Atomic seat decrement & `totalPrice` snapshot, rejection of past events (`400`) & overbooking (`409`), owner-only cancel & seat restoration & double-cancel prevention, and concurrent `Promise.all` race-condition protection |

---

## Code Coverage (`@vitest/coverage-v8`)

| File / Directory | % Stmts | % Branch | % Funcs | % Lines |
| :--- | :---: | :---: | :---: | :---: |
| **All files** | **96.38%** | **89.53%** | **99.04%** | **96.38%** |
| `services/` | 97.53% | 95.71% | 100.00% | 97.53% |
| `presentation/routes/` | 100.00% | 100.00% | 100.00% | 100.00% |
| `presentation/validators/` | 100.00% | 91.66% | 100.00% | 100.00% |
| `presentation/controllers/` | 97.67% | 96.29% | 100.00% | 97.67% |
| `presentation/utils/` | 100.00% | 100.00% | 100.00% | 100.00% |
| `presentation/app.ts` | 98.63% | 50.00% | 100.00% | 98.63% |
| `presentation/middlewares/` | 87.36% | 87.09% | 100.00% | 87.36% |
| `infrastructure/security/` | 100.00% | 100.00% | 100.00% | 100.00% |
| `infrastructure/repositories/` | 93.85% | 72.72% | 96.15% | 93.85% |
| `infrastructure/db/` | 100.00% | 0.00% | 100.00% | 100.00% |

---

## TypeScript Build Check

- `npm run build` (`tsc`) exits cleanly with code `0`.
