import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  AuthService,
  LoginInput,
  RegisterInput,
} from '../../../src/services/AuthService';
import { IUserRepository } from '../../../src/domain/repositories/IUserRepository';
import { IPasswordHasher } from '../../../src/domain/security/IPasswordHasher';
import { ITokenService } from '../../../src/domain/security/ITokenService';
import { User } from '../../../src/domain/entities/User';
import {
  ConflictError,
  ForbiddenError,
  UnauthorizedError,
  ValidationError,
} from '../../../src/domain/errors/DomainError';

describe('AuthService', () => {
  let userRepo: {
    findByEmail: ReturnType<typeof vi.fn>;
    findById: ReturnType<typeof vi.fn>;
    create: ReturnType<typeof vi.fn>;
  };
  let passwordHasher: {
    hash: ReturnType<typeof vi.fn>;
    compare: ReturnType<typeof vi.fn>;
  };
  let tokenService: {
    sign: ReturnType<typeof vi.fn>;
    verify: ReturnType<typeof vi.fn>;
  };
  let authService: AuthService;

  const sampleUser: User = {
    id: 'user-123',
    name: 'Alice Johnson',
    email: 'alice@example.com',
    passwordHash: '$2a$10$hashedpassword',
    role: 'USER',
    createdAt: new Date('2026-12-10T10:00:00.000Z'),
  };

  beforeEach(() => {
    userRepo = {
      findByEmail: vi.fn(),
      findById: vi.fn(),
      create: vi.fn(),
    };
    passwordHasher = {
      hash: vi.fn(),
      compare: vi.fn(),
    };
    tokenService = {
      sign: vi.fn(),
      verify: vi.fn(),
    };

    authService = new AuthService(
      userRepo as unknown as IUserRepository,
      passwordHasher as unknown as IPasswordHasher,
      tokenService as unknown as ITokenService
    );
  });

  describe('register', () => {
    it('registers a new user, hashes password, assigns USER role, and returns public user + JWT token', async () => {
      userRepo.findByEmail.mockResolvedValue(null);
      passwordHasher.hash.mockResolvedValue('$2a$10$hashedpassword');
      userRepo.create.mockResolvedValue(sampleUser);
      tokenService.sign.mockReturnValue('signed-jwt-token');

      const result = await authService.register({
        name: '  Alice Johnson  ',
        email: '  Alice@Example.com ',
        password: 'Password123!',
      });

      expect(userRepo.findByEmail).toHaveBeenCalledWith('alice@example.com');
      expect(passwordHasher.hash).toHaveBeenCalledWith('Password123!');
      expect(userRepo.create).toHaveBeenCalledWith({
        name: 'Alice Johnson',
        email: 'alice@example.com',
        passwordHash: '$2a$10$hashedpassword',
        role: 'USER',
      });
      expect(tokenService.sign).toHaveBeenCalledWith({
        userId: 'user-123',
        email: 'alice@example.com',
        role: 'USER',
      });
      expect(result).toEqual({
        token: 'signed-jwt-token',
        user: {
          id: 'user-123',
          name: 'Alice Johnson',
          email: 'alice@example.com',
          role: 'USER',
          createdAt: sampleUser.createdAt,
        },
      });
      expect('passwordHash' in result.user).toBe(false);
    });

    it('throws ConflictError if email is already registered', async () => {
      userRepo.findByEmail.mockResolvedValue(sampleUser);

      await expect(
        authService.register({
          name: 'Alice',
          email: 'ALICE@example.com',
          password: 'Password123!',
        })
      ).rejects.toThrow(ConflictError);

      expect(passwordHasher.hash).not.toHaveBeenCalled();
      expect(userRepo.create).not.toHaveBeenCalled();
    });

    it('throws ValidationError if name is blank or password is shorter than 6 characters', async () => {
      await expect(
        authService.register({
          name: '   ',
          email: 'alice@example.com',
          password: 'Password123!',
        })
      ).rejects.toThrow(ValidationError);

      await expect(
        authService.register({
          name: 'Alice',
          email: 'alice@example.com',
          password: '123',
        })
      ).rejects.toThrow(ValidationError);
    });

    it('throws ValidationError if email format is invalid', async () => {
      await expect(
        authService.register({
          name: 'Alice',
          email: 'not-an-email',
          password: 'Password123!',
        })
      ).rejects.toThrow(ValidationError);

      await expect(
        authService.register({
          name: 'Alice',
          email: '   ',
          password: 'Password123!',
        })
      ).rejects.toThrow(ValidationError);
    });

    it('throws ValidationError if password contains only whitespace', async () => {
      await expect(
        authService.register({
          name: 'Alice',
          email: 'alice@example.com',
          password: '      ',
        })
      ).rejects.toThrow(ValidationError);
    });

    it('throws ValidationError when name is missing', async () => {
      await expect(
        authService.register({
          email: 'alice@example.com',
          password: 'Password123!',
        } as unknown as RegisterInput)
      ).rejects.toThrow(ValidationError);
    });

    it('throws ValidationError when email is missing', async () => {
      await expect(
        authService.register({
          name: 'Alice',
          password: 'Password123!',
        } as unknown as RegisterInput)
      ).rejects.toThrow(ValidationError);
    });

    it('throws ValidationError when password is missing', async () => {
      await expect(
        authService.register({
          name: 'Alice',
          email: 'alice@example.com',
        } as unknown as RegisterInput)
      ).rejects.toThrow(ValidationError);
    });

    it('throws ForbiddenError when client attempts to register with ADMIN role', async () => {
      await expect(
        authService.register({
          name: 'Alice',
          email: 'alice@example.com',
          password: 'Password123!',
          role: 'ADMIN',
        } as unknown as RegisterInput)
      ).rejects.toThrow(ForbiddenError);

      expect(userRepo.create).not.toHaveBeenCalled();
    });
  });

  describe('login', () => {
    it('authenticates valid credentials and returns public user + JWT token', async () => {
      userRepo.findByEmail.mockResolvedValue(sampleUser);
      passwordHasher.compare.mockResolvedValue(true);
      tokenService.sign.mockReturnValue('login-jwt-token');

      const result = await authService.login({
        email: '  Alice@Example.com  ',
        password: 'Password123!',
      });

      expect(userRepo.findByEmail).toHaveBeenCalledWith('alice@example.com');
      expect(passwordHasher.compare).toHaveBeenCalledWith(
        'Password123!',
        '$2a$10$hashedpassword'
      );
      expect(tokenService.sign).toHaveBeenCalledWith({
        userId: 'user-123',
        email: 'alice@example.com',
        role: 'USER',
      });
      expect(result).toEqual({
        token: 'login-jwt-token',
        user: {
          id: 'user-123',
          name: 'Alice Johnson',
          email: 'alice@example.com',
          role: 'USER',
          createdAt: sampleUser.createdAt,
        },
      });
      expect('passwordHash' in result.user).toBe(false);
    });

    it('throws UnauthorizedError when user email is not found', async () => {
      userRepo.findByEmail.mockResolvedValue(null);

      await expect(
        authService.login({
          email: 'nobody@example.com',
          password: 'Password123!',
        })
      ).rejects.toThrow(UnauthorizedError);

      expect(passwordHasher.compare).not.toHaveBeenCalled();
      expect(tokenService.sign).not.toHaveBeenCalled();
    });

    it('throws UnauthorizedError when password does not match', async () => {
      userRepo.findByEmail.mockResolvedValue(sampleUser);
      passwordHasher.compare.mockResolvedValue(false);

      await expect(
        authService.login({
          email: 'alice@example.com',
          password: 'WrongPassword123!',
        })
      ).rejects.toThrow(UnauthorizedError);

      expect(tokenService.sign).not.toHaveBeenCalled();
    });

    it('throws ValidationError when password is missing or blank without querying repository', async () => {
      await expect(
        authService.login({
          email: 'alice@example.com',
        } as unknown as LoginInput)
      ).rejects.toThrow(ValidationError);

      await expect(
        authService.login({
          email: 'alice@example.com',
          password: '   ',
        })
      ).rejects.toThrow(ValidationError);

      expect(userRepo.findByEmail).not.toHaveBeenCalled();
    });

    it('throws ValidationError when email is missing or invalid without querying repository', async () => {
      await expect(
        authService.login({
          password: 'Password123!',
        } as unknown as LoginInput)
      ).rejects.toThrow(ValidationError);

      await expect(
        authService.login({
          email: 'not-an-email',
          password: 'Password123!',
        })
      ).rejects.toThrow(ValidationError);

      expect(userRepo.findByEmail).not.toHaveBeenCalled();
    });
  });
});
