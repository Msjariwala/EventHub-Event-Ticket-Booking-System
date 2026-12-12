import { describe, it, expect } from 'vitest';
import { JwtTokenService } from '../../../src/infrastructure/security/JwtTokenService';
import { UnauthorizedError } from '../../../src/domain/errors/DomainError';

describe('JwtTokenService', () => {
  const tokenService = new JwtTokenService('test-jwt-secret-key', '1h');

  it('signs a payload into a JWT and verifies it back to userId, email, and role', () => {
    const token = tokenService.sign({
      userId: 'user-123',
      email: 'alice@example.com',
      role: 'USER',
    });

    expect(typeof token).toBe('string');
    expect(token.split('.')).toHaveLength(3);

    const decoded = tokenService.verify(token);
    expect(decoded).toEqual({
      userId: 'user-123',
      email: 'alice@example.com',
      role: 'USER',
    });
  });

  it('throws UnauthorizedError when verifying an invalid or wrong-secret token', () => {
    const otherService = new JwtTokenService('different-secret', '1h');
    const foreignToken = otherService.sign({
      userId: 'user-123',
      email: 'alice@example.com',
      role: 'USER',
    });

    expect(() => tokenService.verify('not.a.valid.jwt')).toThrow(
      UnauthorizedError
    );
    expect(() => tokenService.verify(foreignToken)).toThrow(UnauthorizedError);
  });
});
