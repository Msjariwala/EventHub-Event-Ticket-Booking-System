import { UserRole } from '../entities/User';

export interface AuthTokenPayload {
  userId: string;
  email: string;
  role: UserRole;
}

/**
 * Abstraction for signing and verifying authentication tokens (e.g., JWT).
 */
export interface ITokenService {
  sign(payload: AuthTokenPayload): string;
  verify(token: string): AuthTokenPayload;
}
