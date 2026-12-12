# EventHub Backend REST API Documentation

**Base URL (Local):** `http://localhost:5000/api`  
**Content-Type:** `application/json`  
**Authentication:** `Authorization: Bearer <JWT_TOKEN>` (required on all `/events*` and `/bookings*` endpoints)

---

## Standard Error Format

All `4xx` / `5xx` responses return JSON in this structure:

```json
{
  "error": {
    "code": "VALIDATION_ERROR | UNAUTHORIZED | FORBIDDEN | NOT_FOUND | CONFLICT | INTERNAL_SERVER_ERROR",
    "message": "Human-readable error description"
  }
}
```

| HTTP Status | Error Code | Common Causes |
| :---: | :--- | :--- |
| `400` | `VALIDATION_ERROR` | Malformed JSON, Zod validation failure, invalid UUID param, `ticketPrice <= 0`, `seats < 1`, past event booking/cancellation |
| `401` | `UNAUTHORIZED` | Missing/invalid/expired JWT token, wrong login email or password |
| `403` | `FORBIDDEN` | Non-`ADMIN` calling an admin endpoint, or non-owner attempting to cancel another user's booking |
| `404` | `NOT_FOUND` | Event ID, Booking ID, or route does not exist |
| `409` | `CONFLICT` | Duplicate email, duplicate `eventCode`, insufficient `seatsAvailable`, booking already cancelled, deleting event with bookings |

---

## 1. Health Check

### `GET /api/health`
**Access:** Public

**Response `200 OK`:**
```json
{
  "status": "ok"
}
```

---

## 2. Authentication (`/api/auth`)

### `POST /api/auth/register`
Registers a new standard user (`role` is always forced to `"USER"`).

**Access:** Public

**Request Body:**
```json
{
  "name": "Jane Doe",
  "email": "jane@example.com",
  "password": "Password123!"
}
```
*Validation:* `name` non-empty, valid `email`, `password` length `>= 6`.

**Response `201 Created`:**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "name": "Jane Doe",
    "email": "jane@example.com",
    "role": "USER"
  }
}
```

**Error Responses:**
- `400 VALIDATION_ERROR` — Invalid email, missing name, or short password
- `409 CONFLICT` — Email already registered

---

### `POST /api/auth/login`
Authenticates an existing user (`USER` or `ADMIN`) and returns a signed JWT.

**Access:** Public

**Request Body:**
```json
{
  "email": "user@eventhub.local",
  "password": "UserPassword123!"
}
```

**Response `200 OK`:**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "550e8400-e29b-41d4-a716-446655440001",
    "name": "Demo User",
    "email": "user@eventhub.local",
    "role": "USER"
  }
}
```

**Error Responses:**
- `400 VALIDATION_ERROR` — Invalid email or blank password
- `401 UNAUTHORIZED` — Invalid email or password

---

## 3. Events (`/api/events`)

### `GET /api/events`
Lists all upcoming events (`dateTime > now`) sorted chronologically by `dateTime`.

**Access:** Authenticated (`USER` or `ADMIN`)

**Response `200 OK`:**
```json
[
  {
    "id": "8e1c4a21-3f9b-4b5a-9b1f-1234567890ab",
    "eventCode": "CONC-2027-01",
    "name": "Midnight Electric Live",
    "venue": "Starlight Arena",
    "category": "concert",
    "dateTime": "2027-04-18T19:30:00.000Z",
    "ticketPrice": 79.99,
    "seatsAvailable": 148,
    "createdAt": "2026-12-10T10:00:00.000Z",
    "updatedAt": "2026-12-10T10:00:00.000Z"
  }
]
```

**Error Responses:** `401 UNAUTHORIZED`

---

### `GET /api/events/search`
Filters upcoming events using optional query parameters. Omitting all query params returns all upcoming events.

**Access:** Authenticated (`USER` or `ADMIN`)

**Query Parameters (all optional):**
| Param | Type | Notes |
| :--- | :--- | :--- |
| `name` | string | Case-insensitive partial match on event name |
| `venue` | string | Case-insensitive partial match on venue |
| `category` | string | Exact normalized category match (e.g., `concert`, `conference`, `sports`, `theatre`, `comedy`, `workshop`) |
| `startDate` | ISO date / `YYYY-MM-DD` | Lower bound on `dateTime` |
| `endDate` | ISO date / `YYYY-MM-DD` | Upper bound (`YYYY-MM-DD` normalizes to `23:59:59.999Z`) |
| `minPrice` | number (`>= 0`) | Minimum `ticketPrice` |
| `maxPrice` | number (`>= 0`) | Maximum `ticketPrice` |

**Example Request:** `GET /api/events/search?category=concert&maxPrice=100`

**Response `200 OK`:** Array of matching `Event` objects (same schema as `GET /api/events`).

**Error Responses:**
- `400 VALIDATION_ERROR` — Inverted date/price range (`startDate > endDate` or `minPrice > maxPrice`) or invalid values
- `401 UNAUTHORIZED`

---

### `POST /api/events`
Creates a new event.

**Access:** `ADMIN` only

**Request Body:**
```json
{
  "eventCode": "CONF-2027-99",
  "name": "Dev Architecture Summit",
  "venue": "Grand Hall",
  "category": "conference",
  "dateTime": "2027-06-15T18:30:00.000Z",
  "ticketPrice": 99.5,
  "seatsAvailable": 120
}
```
*Validation:* `eventCode` normalized uppercase & unique; `category` normalized lowercase; `ticketPrice > 0`; `seatsAvailable` integer `>= 1`.

**Response `201 Created`:** Created `Event` object.

**Error Responses:**
- `400 VALIDATION_ERROR` — Missing/invalid field, `ticketPrice <= 0`, or `seatsAvailable < 1`
- `401 UNAUTHORIZED`
- `403 FORBIDDEN` — Authenticated user is not `ADMIN`
- `409 CONFLICT` — `Event with code "..." already exists`

---

### `PUT /api/events/:id`
Updates one or more fields of an existing event (`:id` must be a valid UUID).

**Access:** `ADMIN` only

**Request Body (at least one field required):**
```json
{
  "name": "Dev Architecture Summit Deluxe",
  "ticketPrice": 115,
  "seatsAvailable": 150
}
```
*Validation:* Same field constraints (`ticketPrice > 0`, `seatsAvailable` integer `>= 1`, unique `eventCode`).

**Response `200 OK`:** Updated `Event` object.

**Error Responses:** `400 VALIDATION_ERROR`, `401 UNAUTHORIZED`, `403 FORBIDDEN`, `404 NOT_FOUND`, `409 CONFLICT`

---

### `POST /api/events/:id/add-seats`
Atomically increments `seatsAvailable` on an event.

**Access:** `ADMIN` only

**Request Body:**
```json
{
  "seats": 50
}
```
*Validation:* `seats` must be a whole number `>= 1`.

**Response `200 OK`:** Updated `Event` object with incremented `seatsAvailable`.

**Error Responses:** `400 VALIDATION_ERROR`, `401 UNAUTHORIZED`, `403 FORBIDDEN`, `404 NOT_FOUND`

---

### `DELETE /api/events/:id`
Deletes an event if it has no associated bookings.

**Access:** `ADMIN` only

**Response `200 OK`:**
```json
{
  "message": "Event deleted successfully"
}
```

**Error Responses:**
- `400 VALIDATION_ERROR` — Invalid event UUID
- `401 UNAUTHORIZED`
- `403 FORBIDDEN`
- `404 NOT_FOUND`
- `409 CONFLICT` — `Cannot delete an event that already has bookings`

---

## 4. Bookings (`/api/events/:id/book` & `/api/bookings`)

### `POST /api/events/:id/book`
Atomically books tickets inside a PostgreSQL `$transaction`, decrements `seatsAvailable`, and snapshots `totalPrice = event.ticketPrice * tickets`.

**Access:** Authenticated (`USER` or `ADMIN`)

**Request Body:**
```json
{
  "tickets": 2
}
```
*Validation:* `tickets` must be a whole number `>= 1`. Event must be upcoming (`dateTime > now`) and have sufficient `seatsAvailable`.

**Response `201 Created`:**
```json
{
  "id": "a1b2c3d4-5678-90ef-abcd-1234567890ef",
  "userId": "550e8400-e29b-41d4-a716-446655440001",
  "eventId": "8e1c4a21-3f9b-4b5a-9b1f-1234567890ab",
  "tickets": 2,
  "totalPrice": 159.98,
  "status": "CONFIRMED",
  "bookedAt": "2026-12-12T01:30:00.000Z",
  "event": {
    "id": "8e1c4a21-3f9b-4b5a-9b1f-1234567890ab",
    "eventCode": "CONC-2027-01",
    "name": "Midnight Electric Live",
    "venue": "Starlight Arena",
    "category": "concert",
    "dateTime": "2027-04-18T19:30:00.000Z",
    "ticketPrice": 79.99,
    "seatsAvailable": 146,
    "createdAt": "2026-12-10T10:00:00.000Z",
    "updatedAt": "2026-12-12T01:30:00.000Z"
  }
}
```

**Error Responses:**
- `400 VALIDATION_ERROR` — Invalid event ID, non-integer/zero tickets, or past event (`Cannot book tickets for an event that has already started`)
- `401 UNAUTHORIZED`
- `404 NOT_FOUND` — Event not found
- `409 CONFLICT` — Insufficient seats available (`Not enough seats available`)

---

### `GET /api/bookings/me`
Returns all bookings (`CONFIRMED` and `CANCELLED`) belonging to the authenticated user, ordered newest first, including embedded `event` details.

**Access:** Authenticated (`USER` or `ADMIN`)

**Response `200 OK`:** Array of `Booking` objects (same schema as `POST /api/events/:id/book`).

**Error Responses:** `401 UNAUTHORIZED`

---

### `POST /api/bookings/:id/cancel`
Cancels a booking owned by the authenticated user before the event starts and atomically restores `tickets` to `event.seatsAvailable`. Preserves original `totalPrice` snapshot.

**Access:** Authenticated booking owner only

**Request Body:** None required

**Response `200 OK`:** Updated `Booking` object with `"status": "CANCELLED"` and restored `event.seatsAvailable`.

**Error Responses:**
- `400 VALIDATION_ERROR` — Invalid booking UUID or event has already started
- `401 UNAUTHORIZED`
- `403 FORBIDDEN` — Booking belongs to a different user
- `404 NOT_FOUND` — Booking not found
- `409 CONFLICT` — Booking is already cancelled
