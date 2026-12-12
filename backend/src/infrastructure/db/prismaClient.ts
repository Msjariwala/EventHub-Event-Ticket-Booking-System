import { PrismaClient } from '@prisma/client';

/**
 * Shared PrismaClient singleton to reuse the PostgreSQL connection pool
 * across the application and prevent connection exhaustion in development/tests.
 */
const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
  });

globalForPrisma.prisma = prisma;
