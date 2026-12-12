export type UserRole = 'USER' | 'ADMIN';

/**
 * Core User domain entity.
 */
export interface User {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  createdAt: Date;
}

/**
 * Safe representation of a user without sensitive credential fields.
 */
export type PublicUser = Omit<User, 'passwordHash'>;
