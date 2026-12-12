import express from 'express';
import request from 'supertest';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createAuthRouter } from '../../../src/presentation/routes/authRoutes';
import { AuthController } from '../../../src/presentation/controllers/AuthController';
import { AuthService } from '../../../src/services/AuthService';
import { errorHandler } from '../../../src/presentation/middlewares/errorHandler';
import {
  ConflictError,
  UnauthorizedError,
} from '../../../src/domain/errors/DomainError';

describe('Auth Routes (HTTP)', () => {
  let authServiceMock: {
    register: ReturnType<typeof vi.fn>;
    login: ReturnType<typeof vi.fn>;
  };
  let app: express.Express;

  beforeEach(() => {
    authServiceMock = {
      register: vi.fn(),
      login: vi.fn(),
    };

    const controller = new AuthController(
      authServiceMock as unknown as AuthService
    );

    app = express();
    app.use(express.json());
    app.use('/api/auth', createAuthRouter(controller));
    app.use(errorHandler);
  });

  describe('POST /api/auth/register', () => {
    it('returns 201 with user and token when payload is valid', async () => {
      const authResult = {
        token: 'jwt-token',
        user: {
          id: 'user-1',
          name: 'Alice',
          email: 'alice@example.com',
          role: 'USER',
          createdAt: '2026-12-10T10:00:00.000Z',
        },
      };
      authServiceMock.register.mockResolvedValue(authResult);

      const response = await request(app).post('/api/auth/register').send({
        name: 'Alice',
        email: 'alice@example.com',
        password: 'Password123!',
      });

      expect(response.status).toBe(201);
      expect(response.body).toEqual(authResult);
      expect(authServiceMock.register).toHaveBeenCalledWith({
        name: 'Alice',
        email: 'alice@example.com',
        password: 'Password123!',
      });
    });

    it('returns 400 VALIDATION_ERROR when payload fails Zod validation without calling AuthService', async () => {
      const response = await request(app).post('/api/auth/register').send({
        name: '',
        email: 'invalid-email',
        password: '123',
      });

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('VALIDATION_ERROR');
      expect(authServiceMock.register).not.toHaveBeenCalled();
    });

    it('returns 409 CONFLICT when AuthService throws ConflictError', async () => {
      authServiceMock.register.mockRejectedValue(
        new ConflictError('An account with this email already exists')
      );

      const response = await request(app).post('/api/auth/register').send({
        name: 'Alice',
        email: 'alice@example.com',
        password: 'Password123!',
      });

      expect(response.status).toBe(409);
      expect(response.body).toEqual({
        error: {
          code: 'CONFLICT',
          message: 'An account with this email already exists',
        },
      });
    });
  });

  describe('POST /api/auth/login', () => {
    it('returns 200 with user and token when credentials are valid', async () => {
      const authResult = {
        token: 'login-jwt-token',
        user: {
          id: 'user-1',
          name: 'Alice',
          email: 'alice@example.com',
          role: 'USER',
          createdAt: '2026-12-10T10:00:00.000Z',
        },
      };
      authServiceMock.login.mockResolvedValue(authResult);

      const response = await request(app).post('/api/auth/login').send({
        email: 'alice@example.com',
        password: 'Password123!',
      });

      expect(response.status).toBe(200);
      expect(response.body).toEqual(authResult);
      expect(authServiceMock.login).toHaveBeenCalledWith({
        email: 'alice@example.com',
        password: 'Password123!',
      });
    });

    it('returns 400 VALIDATION_ERROR when login payload fails Zod validation', async () => {
      const response = await request(app).post('/api/auth/login').send({
        email: 'bad-email',
        password: '',
      });

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('VALIDATION_ERROR');
      expect(authServiceMock.login).not.toHaveBeenCalled();
    });

    it('returns 401 UNAUTHORIZED when AuthService throws UnauthorizedError', async () => {
      authServiceMock.login.mockRejectedValue(
        new UnauthorizedError('Invalid email or password')
      );

      const response = await request(app).post('/api/auth/login').send({
        email: 'alice@example.com',
        password: 'WrongPassword123!',
      });

      expect(response.status).toBe(401);
      expect(response.body).toEqual({
        error: {
          code: 'UNAUTHORIZED',
          message: 'Invalid email or password',
        },
      });
    });
  });
});
