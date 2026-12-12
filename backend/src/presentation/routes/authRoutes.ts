import { Router } from 'express';
import { AuthController } from '../controllers/AuthController';
import { asyncHandler } from '../utils/asyncHandler';

/**
 * Creates Express router for authentication endpoints (/api/auth).
 */
export function createAuthRouter(controller: AuthController): Router {
  const router = Router();

  router.post('/register', asyncHandler(controller.register));
  router.post('/login', asyncHandler(controller.login));

  return router;
}
