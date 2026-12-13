import express, { Express } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { prisma } from '../infrastructure/db/prismaClient';
import { PrismaBookingRepository } from '../infrastructure/repositories/PrismaBookingRepository';
import { PrismaEventRepository } from '../infrastructure/repositories/PrismaEventRepository';
import { PrismaUserRepository } from '../infrastructure/repositories/PrismaUserRepository';
import { BcryptPasswordHasher } from '../infrastructure/security/BcryptPasswordHasher';
import { JwtTokenService } from '../infrastructure/security/JwtTokenService';
import { AuthService } from '../services/AuthService';
import { BookingService } from '../services/BookingService';
import { EventService } from '../services/EventService';
import { AuthController } from './controllers/AuthController';
import { BookingController } from './controllers/BookingController';
import { EventController } from './controllers/EventController';
import { createAuthenticateMiddleware } from './middlewares/authMiddleware';
import { errorHandler } from './middlewares/errorHandler';
import { createAuthRouter } from './routes/authRoutes';
import {
  createBookingRouter,
  createEventBookingRouter,
} from './routes/bookingRoutes';
import { createEventRouter } from './routes/eventRoutes';

/**
 * Express application composition root.
 * Wires infrastructure adapters into application services and HTTP routes.
 */
export function createApp(): Express {
  const app = express();
  app.set('trust proxy', 1);

  const normalizeOrigin = (origin: string) => origin.trim().replace(/\/+$/, '');
  const envOrigins = (process.env.CORS_ORIGIN || 'http://localhost:5173')
    .split(',')
    .map(normalizeOrigin)
    .filter(Boolean);
  const platformOrigins = [
    'https://eventhub-web-7ex3.onrender.com',
    process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : '',
    process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : '',
    process.env.RENDER_EXTERNAL_URL
      ? normalizeOrigin(process.env.RENDER_EXTERNAL_URL)
      : '',
  ].filter(Boolean);
  const corsOrigins = Array.from(new Set([...envOrigins, ...platformOrigins]));

  const corsOptions: cors.CorsOptions = {
    origin: corsOrigins.length === 1 ? corsOrigins[0] : corsOrigins,
    methods: ['GET', 'HEAD', 'PUT', 'PATCH', 'POST', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  };

  app.use(cors(corsOptions));
  app.options('*', cors(corsOptions));
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );
  app.use(express.json());

  const jwtSecret = process.env.JWT_SECRET || 'dev-secret-change-me';
  if (
    process.env.NODE_ENV === 'production' &&
    (!process.env.JWT_SECRET ||
      jwtSecret === 'dev-secret-change-me' ||
      jwtSecret.length < 16)
  ) {
    throw new Error(
      'JWT_SECRET must be set to a secure random string (at least 16 characters) in production'
    );
  }
  const jwtExpiresIn = (process.env.JWT_EXPIRES_IN ||
    '1d') as import('jsonwebtoken').SignOptions['expiresIn'];

  const userRepository = new PrismaUserRepository(prisma);
  const eventRepository = new PrismaEventRepository(prisma);
  const bookingRepository = new PrismaBookingRepository(prisma);
  const passwordHasher = new BcryptPasswordHasher();
  const tokenService = new JwtTokenService(jwtSecret, jwtExpiresIn);
  const authenticate = createAuthenticateMiddleware(tokenService);

  const authService = new AuthService(
    userRepository,
    passwordHasher,
    tokenService
  );
  const eventService = new EventService(eventRepository);
  const bookingService = new BookingService(bookingRepository, eventRepository);

  const authController = new AuthController(authService);
  const eventController = new EventController(eventService);
  const bookingController = new BookingController(bookingService);

  app.get('/api/health', (_req, res) => {
    res.status(200).json({ status: 'ok' });
  });
  app.use('/api/auth', createAuthRouter(authController));
  app.use('/api/events', createEventRouter(eventController, authenticate));
  app.use(
    '/api/events',
    createEventBookingRouter(bookingController, authenticate)
  );
  app.use('/api/bookings', createBookingRouter(bookingController, authenticate));
  app.use((_req, res) => {
    res.status(404).json({
      error: {
        code: 'NOT_FOUND',
        message: 'Route not found',
      },
    });
  });
  app.use(errorHandler);

  return app;
}
