import jwt from 'jsonwebtoken';
import { UnauthorizedError } from '../../domain/errors/DomainError';
import { AuthTokenPayload, ITokenService } from '../../domain/security/ITokenService';

/**
 * JWT-backed implementation of ITokenService.
 */
export class JwtTokenService implements ITokenService {
  constructor(
    private readonly secret: string,
    private readonly expiresIn: jwt.SignOptions['expiresIn'] = '1d'
  ) {}

  sign(payload: AuthTokenPayload): string {
    return jwt.sign(payload, this.secret, { expiresIn: this.expiresIn });
  }

  verify(token: string): AuthTokenPayload {
    try {
      const decoded = jwt.verify(token, this.secret) as AuthTokenPayload;
      return {
        userId: decoded.userId,
        email: decoded.email,
        role: decoded.role,
      };
    } catch {
      throw new UnauthorizedError('Invalid or expired authentication token');
    }
  }
}
