import { describe, it, expect, vi } from 'vitest';
import { Request, Response, NextFunction } from 'express';
import {
  createAuthenticateMiddleware,
  requireRole,
} from '../../../src/presentation/middlewares/authMiddleware';
import { ITokenService } from '../../../src/domain/security/ITokenService';
import {
  ForbiddenError,
  UnauthorizedError,
} from '../../../src/domain/errors/DomainError';

describe('authMiddleware', () => {
  describe('createAuthenticateMiddleware', () => {
    it('attaches decoded user to req.user and calls next() for a valid Bearer token', () => {
      const tokenService: ITokenService = {
        sign: vi.fn(),
        verify: vi.fn().mockReturnValue({
          userId: 'user-123',
          email: 'alice@example.com',
          role: 'USER',
        }),
      };
      const authenticate = createAuthenticateMiddleware(tokenService);

      const req = {
        headers: { authorization: 'Bearer valid-jwt-token' },
      } as unknown as Request;
      const res = {} as Response;
      const next = vi.fn() as unknown as NextFunction;

      authenticate(req, res, next);

      expect(tokenService.verify).toHaveBeenCalledWith('valid-jwt-token');
      expect(req.user).toEqual({
        userId: 'user-123',
        email: 'alice@example.com',
        role: 'USER',
      });
      expect(next).toHaveBeenCalledWith();
    });

    it('passes UnauthorizedError to next() when Authorization header is missing or malformed', () => {
      const tokenService: ITokenService = {
        sign: vi.fn(),
        verify: vi.fn(),
      };
      const authenticate = createAuthenticateMiddleware(tokenService);

      const missingHeaderReq = { headers: {} } as unknown as Request;
      const nextMissing = vi.fn() as unknown as NextFunction;
      authenticate(missingHeaderReq, {} as Response, nextMissing);

      expect(nextMissing).toHaveBeenCalledWith(expect.any(UnauthorizedError));
      expect(tokenService.verify).not.toHaveBeenCalled();

      const badSchemeReq = {
        headers: { authorization: 'Basic abc123' },
      } as unknown as Request;
      const nextBadScheme = vi.fn() as unknown as NextFunction;
      authenticate(badSchemeReq, {} as Response, nextBadScheme);

      expect(nextBadScheme).toHaveBeenCalledWith(
        expect.any(UnauthorizedError)
      );
      expect(tokenService.verify).not.toHaveBeenCalled();
    });

    it('forwards token verification errors to next()', () => {
      const authError = new UnauthorizedError('Invalid token');
      const tokenService: ITokenService = {
        sign: vi.fn(),
        verify: vi.fn().mockImplementation(() => {
          throw authError;
        }),
      };
      const authenticate = createAuthenticateMiddleware(tokenService);

      const req = {
        headers: { authorization: 'Bearer invalid-token' },
      } as unknown as Request;
      const next = vi.fn() as unknown as NextFunction;

      authenticate(req, {} as Response, next);

      expect(next).toHaveBeenCalledWith(authError);
    });
  });

  describe('requireRole', () => {
    it('calls next() when req.user has the required role', () => {
      const guard = requireRole('ADMIN');
      const req = {
        user: { userId: 'admin-1', email: 'admin@example.com', role: 'ADMIN' },
      } as unknown as Request;
      const next = vi.fn() as unknown as NextFunction;

      guard(req, {} as Response, next);

      expect(next).toHaveBeenCalledWith();
    });

    it('passes ForbiddenError to next() when req.user lacks the required role', () => {
      const guard = requireRole('ADMIN');
      const req = {
        user: { userId: 'user-1', email: 'alice@example.com', role: 'USER' },
      } as unknown as Request;
      const next = vi.fn() as unknown as NextFunction;

      guard(req, {} as Response, next);

      expect(next).toHaveBeenCalledWith(expect.any(ForbiddenError));
    });
  });
});
