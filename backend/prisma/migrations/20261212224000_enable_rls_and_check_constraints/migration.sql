-- Enable Row-Level Security on all public tables exposed to PostgREST Data API
ALTER TABLE "users" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "events" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "bookings" ENABLE ROW LEVEL SECURITY;

-- Deny direct Data API access for anon and authenticated roles (Express + Prisma is the sole API layer)
REVOKE ALL ON TABLE "users", "events", "bookings" FROM anon, authenticated;

-- Enforce numeric invariants at the database layer
ALTER TABLE "events"
  ADD CONSTRAINT "events_seats_available_non_negative" CHECK ("seats_available" >= 0),
  ADD CONSTRAINT "events_ticket_price_positive" CHECK ("ticket_price" > 0);

ALTER TABLE "bookings"
  ADD CONSTRAINT "bookings_tickets_positive" CHECK ("tickets" > 0),
  ADD CONSTRAINT "bookings_total_price_non_negative" CHECK ("total_price" >= 0);
