import { PrismaClient } from '@prisma/client';
import { User } from '../../domain/entities/User';
import {
  CreateUserData,
  IUserRepository,
} from '../../domain/repositories/IUserRepository';

/**
 * PostgreSQL-backed implementation of IUserRepository using Prisma ORM.
 * Uses parameterized queries exclusively to prevent SQL injection.
 */
export class PrismaUserRepository implements IUserRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async findByEmail(email: string): Promise<User | null> {
    return this.prisma.user.findUnique({ where: { email } });
  }

  async findById(id: string): Promise<User | null> {
    return this.prisma.user.findUnique({ where: { id } });
  }

  async create(data: CreateUserData): Promise<User> {
    return this.prisma.user.create({
      data: {
        name: data.name,
        email: data.email,
        passwordHash: data.passwordHash,
        role: data.role ?? 'USER',
      },
    });
  }
}
