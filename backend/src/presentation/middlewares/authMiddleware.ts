import { NextFunction, Request, Response } from 'express';
import { UserRole } from '../../domain/entities/User';
import { ForbiddenError, UnauthorizedError } from '../../domain/errors/DomainError';
import { AuthTokenPayload, ITokenService } from '../../domain/security/ITokenService';

declare global {
  namespace Express {
    interface Request {
      user?: AuthTokenPayload;
    }
  }
}

function extractBearerToken(authorizationHeader?: string): string {
  if (!authorizationHeader || !authorizationHeader.startsWith('Bearer ')) {
    throw new UnauthorizedError('Missing or invalid authorization header');
  }

  const token = authorizationHeader.slice('Bearer '.length).trim();
  if (!token) {
    throw new UnauthorizedError('Missing or invalid authorization header');
  }

  return token;
}

/**
 * Factory creating JWT authentication middleware using an injected ITokenService.
 */
export function createAuthenticateMiddleware(tokenService: ITokenService) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    try {
      const token = extractBearerToken(req.headers.authorization);
      req.user = tokenService.verify(token);
      next();
    } catch (error) {
      next(error);
    }
  };
}

/**
 * Authorization middleware restricting access to users with the required role.
 */
export function requireRole(role: UserRole) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new UnauthorizedError());
      return;
    }

    if (req.user.role !== role) {
      next(new ForbiddenError('Insufficient permissions for this resource'));
      return;
    }

    next();
  };
}
