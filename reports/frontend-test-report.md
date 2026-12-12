# Frontend Test & Coverage Report

- **Generated:** 2026-12-12
- **Command:** `cd frontend && npm run test:coverage` (`vitest run --coverage`)
- **Environment:** jsdom + React Testing Library + `@testing-library/user-event`
- **Unit & Integration Result:** **23 / 23 test files passed**, **61 / 61 tests passed**
- **Production Build Check:** `npm run build` (`tsc --noEmit && vite build`) exits cleanly with code `0`

---

## Test Suite Breakdown

### Common / App Shell & Infrastructure (`tests/unit/common/` — 3 files, 8 tests)

| Suite | File | Tests | Status |
| :--- | :--- | :---: | :---: |
| HTTP Client | `frontend/tests/unit/common/httpClient.test.ts` | 4 | Passed |
| Theme Context | `frontend/tests/unit/common/ThemeContext.test.tsx` | 1 | Passed |
| App Shell & Routing | `frontend/tests/unit/common/App.test.tsx` | 4 | Passed |

### Auth & Navigation (`tests/unit/auth/` — 6 files, 12 tests)

| Suite | File | Tests | Status |
| :--- | :--- | :---: | :---: |
| Auth API Adapter | `frontend/tests/unit/auth/authApi.test.ts` | 2 | Passed |
| Auth Context | `frontend/tests/unit/auth/AuthContext.test.tsx` | 2 | Passed |
| Protected & Guest Routes | `frontend/tests/unit/auth/ProtectedRoute.test.tsx` | 3 | Passed |
| Navbar & Theme Toggle | `frontend/tests/unit/auth/Navbar.test.tsx` | 1 | Passed |
| Login Page | `frontend/tests/unit/auth/LoginPage.test.tsx` | 2 | Passed |
| Register Page | `frontend/tests/unit/auth/RegisterPage.test.tsx` | 2 | Passed |

### Events Catalog & Search (`tests/unit/events/` — 6 files, 14 tests)

| Suite | File | Tests | Status |
| :--- | :--- | :---: | :---: |
| Event Domain Rules | `frontend/tests/unit/events/eventRules.test.ts` | 1 | Passed |
| Event Category Theme | `frontend/tests/unit/events/eventTheme.test.ts` | 2 | Passed |
| Events API Adapter | `frontend/tests/unit/events/eventsApi.test.ts` | 2 | Passed |
| Event Card | `frontend/tests/unit/events/EventCard.test.tsx` | 3 | Passed |
| Search & Filter Bar | `frontend/tests/unit/events/SearchFilterBar.test.tsx` | 2 | Passed |
| Upcoming Events Page | `frontend/tests/unit/events/EventsPage.test.tsx` | 4 | Passed |

### Ticket Booking & My Bookings (`tests/unit/bookings/` — 5 files, 14 tests)

| Suite | File | Tests | Status |
| :--- | :--- | :---: | :---: |
| Booking Domain Rules | `frontend/tests/unit/bookings/bookingRules.test.ts` | 1 | Passed |
| Bookings API Adapter | `frontend/tests/unit/bookings/bookingsApi.test.ts` | 3 | Passed |
| Book Tickets Modal | `frontend/tests/unit/bookings/BookTicketsModal.test.tsx` | 4 | Passed |
| Booking Card | `frontend/tests/unit/bookings/BookingCard.test.tsx` | 3 | Passed |
| My Bookings Page | `frontend/tests/unit/bookings/MyBookingsPage.test.tsx` | 3 | Passed |

### Admin Event Management (`tests/unit/admin/` — 3 files, 10 tests)

| Suite | File | Tests | Status |
| :--- | :--- | :---: | :---: |
| Event Form Modal (Create/Edit) | `frontend/tests/unit/admin/EventFormModal.test.tsx` | 4 | Passed |
| Add Seats Modal | `frontend/tests/unit/admin/AddSeatsModal.test.tsx` | 2 | Passed |
| Admin Events Page | `frontend/tests/unit/admin/AdminEventsPage.test.tsx` | 6 | Passed |

---

## Code Coverage (`@vitest/coverage-v8`)

| File / Directory | % Stmts | % Branch | % Funcs | % Lines |
| :--- | :---: | :---: | :---: | :---: |
| **All files** | **95.31%** | **89.37%** | **90.67%** | **95.31%** |
| `src/App.tsx` | 87.95% | 85.71% | 57.14% | 87.95% |
| `src/application/context/` | 87.27% | 81.57% | 100.00% | 87.27% |
| `src/domain/events/` | 85.71% | 71.42% | 100.00% | 85.71% |
| `src/domain/bookings/` | 81.25% | 71.42% | 100.00% | 81.25% |
| `src/infrastructure/api/` | 100.00% | 92.85% | 100.00% | 100.00% |
| `src/presentation/components/` | 95.62% | 92.94% | 90.38% | 95.62% |
| `src/presentation/pages/` | 97.30% | 88.03% | 87.50% | 97.30% |
| `src/presentation/theme/` | 100.00% | 100.00% | 100.00% | 100.00% |

---

## Live End-to-End Full-Stack Verification (`http://localhost:5173`)

Verified live against the Express + Prisma + Neon PostgreSQL API in desktop (`1280x800`) and mobile (`375x812`) viewports (`0` console/runtime errors):

1. **Default Light Mode & Login Page:** Root redirects unauthenticated visitors to `/login` in Light mode by default.
2. **Registration & Events Catalog:** Registers new `USER` account and loads upcoming events (`7` upcoming seeded events; past event excluded).
3. **Theme Toggle & Search Filtering:** Light/Dark toggle updates `<html class="dark">` cleanly; Category search (`concert`) + `Clear` restore filters cleanly.
4. **Live Booking & Seat Refresh:** Booking `2` tickets updates live `Total Price` preview, displays confirmation notice, closes modal, and decrements remaining seats (`148` -> `146`).
5. **My Bookings & Cancellation:** Displays `CONFIRMED` booking, cancels cleanly (`CANCELLED` badge), and restores seats on `/events`.
6. **Responsive Mobile Navigation:** Mobile drawer (`375x812`) and form/card layouts adapt without horizontal overflow.
7. **Admin Portal CRUD & Conflict Guard:** Creates, edits, adds seats, and deletes test event cleanly; attempting to delete an event with active bookings surfaces `409 Conflict` error in `AlertBanner`.
