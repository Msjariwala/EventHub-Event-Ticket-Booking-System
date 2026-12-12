import { RequestHandler, Router } from 'express';
import { EventController } from '../controllers/EventController';
import { requireRole } from '../middlewares/authMiddleware';
import { asyncHandler } from '../utils/asyncHandler';

/**
 * Creates Express router for protected event endpoints (/api/events).
 */
export function createEventRouter(
  controller: EventController,
  authenticate: RequestHandler
): Router {
  const router = Router();
  const requireAdmin = requireRole('ADMIN');

  router.use(authenticate);

  router.get('/', asyncHandler(controller.listUpcoming));
  router.get('/search', asyncHandler(controller.search));
  router.post('/', requireAdmin, asyncHandler(controller.create));
  router.put('/:id', requireAdmin, asyncHandler(controller.update));
  router.delete('/:id', requireAdmin, asyncHandler(controller.remove));
  router.post('/:id/add-seats', requireAdmin, asyncHandler(controller.addSeats));

  return router;
}
