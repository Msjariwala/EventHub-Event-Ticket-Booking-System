import { PublicUser, User } from '../domain/entities/User';
import {
  ConflictError,
  ForbiddenError,
  UnauthorizedError,
  ValidationError,
} from '../domain/errors/DomainError';
import { IUserRepository } from '../domain/repositories/IUserRepository';
import { IPasswordHasher } from '../domain/security/IPasswordHasher';
import { ITokenService } from '../domain/security/ITokenService';

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface AuthResult {
  token: string;
  user: PublicUser;
}

const INVALID_EMAIL_MSG = 'A valid email address is required';
const INVALID_PASSWORD_MSG = 'Password must be at least 6 characters long';
const INVALID_CREDENTIALS_MSG = 'Invalid email or password';

/**
 * Application service handling user registration and authentication.
 * Depends strictly on domain abstractions (Dependency Inversion Principle).
 */
export class AuthService {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly passwordHasher: IPasswordHasher,
    private readonly tokenService: ITokenService
  ) {}

  async register(input: RegisterInput): Promise<AuthResult> {
    const { name, email, password } = this.validateRegistrationInput(input);

    const existingUser = await this.userRepository.findByEmail(email);
    if (existingUser) {
      throw new ConflictError('An account with this email already exists');
    }

    const passwordHash = await this.passwordHasher.hash(password);
    const createdUser = await this.userRepository.create({
      name,
      email,
      passwordHash,
      role: 'USER',
    });

    return this.buildAuthResult(createdUser);
  }

  async login(input: LoginInput): Promise<AuthResult> {
    const { email, password } = this.validateLoginInput(input);

    const user = await this.userRepository.findByEmail(email);
    if (!user) {
      throw new UnauthorizedError(INVALID_CREDENTIALS_MSG);
    }

    const isPasswordValid = await this.passwordHasher.compare(
      password,
      user.passwordHash
    );
    if (!isPasswordValid) {
      throw new UnauthorizedError(INVALID_CREDENTIALS_MSG);
    }

    return this.buildAuthResult(user);
  }

  private validateLoginInput(input: LoginInput): LoginInput {
    const email = this.validateAndNormalizeEmail(input?.email);
    const password = this.requireNonEmptyString(
      input?.password,
      'Password is required',
      false
    );

    return { email, password };
  }

  private validateRegistrationInput(input: RegisterInput): RegisterInput {
    this.ensureStandardRegistrationRole(input);

    const name = this.requireNonEmptyString(input?.name, 'Name is required');
    const email = this.validateAndNormalizeEmail(input?.email);
    const password = this.validateNewPassword(input?.password);

    return { name, email, password };
  }

  private ensureStandardRegistrationRole(input: unknown): void {
    if (typeof input !== 'object' || input === null || !('role' in input)) {
      return;
    }

    const requestedRole = (input as { role?: unknown }).role;
    if (requestedRole !== undefined && requestedRole !== 'USER') {
      throw new ForbiddenError(
        'Cannot self-assign privileged roles during registration'
      );
    }
  }

  private validateAndNormalizeEmail(rawEmail: unknown): string {
    const email = this.requireNonEmptyString(
      rawEmail,
      INVALID_EMAIL_MSG
    ).toLowerCase();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new ValidationError(INVALID_EMAIL_MSG);
    }
    return email;
  }

  private validateNewPassword(rawPassword: unknown): string {
    const password = this.requireNonEmptyString(
      rawPassword,
      INVALID_PASSWORD_MSG,
      false
    );
    if (password.length < 6) {
      throw new ValidationError(INVALID_PASSWORD_MSG);
    }
    return password;
  }

  private requireNonEmptyString(
    value: unknown,
    errorMessage: string,
    trimResult = true
  ): string {
    if (typeof value !== 'string' || !value.trim()) {
      throw new ValidationError(errorMessage);
    }
    return trimResult ? value.trim() : value;
  }

  private buildAuthResult(user: User): AuthResult {
    const token = this.tokenService.sign({
      userId: user.id,
      email: user.email,
      role: user.role,
    });

    const publicUser: PublicUser = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      createdAt: user.createdAt,
    };

    return { token, user: publicUser };
  }
}
