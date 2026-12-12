import { RequestHandler, Router } from 'express';
import { BookingController } from '../controllers/BookingController';
import { asyncHandler } from '../utils/asyncHandler';

/**
 * Event-scoped booking endpoints mounted under /api/events.
 */
export function createEventBookingRouter(
  controller: BookingController,
  authenticate: RequestHandler
): Router {
  const router = Router();
  router.use(authenticate);
  router.post('/:id/book', asyncHandler(controller.book));
  return router;
}

/**
 * User booking endpoints mounted under /api/bookings.
 */
export function createBookingRouter(
  controller: BookingController,
  authenticate: RequestHandler
): Router {
  const router = Router();
  router.use(authenticate);
  router.get('/me', asyncHandler(controller.getMyBookings));
  router.post('/:id/cancel', asyncHandler(controller.cancel));
  return router;
}
