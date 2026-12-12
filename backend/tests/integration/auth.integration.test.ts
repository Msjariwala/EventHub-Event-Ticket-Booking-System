import 'dotenv/config';
import request from 'supertest';
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { createApp } from '../../src/presentation/app';
import { prisma } from '../../src/infrastructure/db/prismaClient';

describe('Auth Integration (Neon PostgreSQL)', () => {
  const app = createApp();
  const testEmail = `auth-int-${Date.now()}@example.com`;
  const escalatedEmail = `auth-esc-${Date.now()}@example.com`;

  beforeAll(async () => {
    await prisma.$connect();
  });

  afterAll(async () => {
    await prisma.user.deleteMany({
      where: { email: { in: [testEmail, escalatedEmail] } },
    });
    await prisma.$disconnect();
  });

  it('registers a new user in PostgreSQL and returns 201 with JWT token', async () => {
    const response = await request(app).post('/api/auth/register').send({
      name: 'Integration User',
      email: testEmail,
      password: 'Password123!',
    });

    expect(response.status).toBe(201);
    expect(response.body.token).toEqual(expect.any(String));
    expect(response.body.user).toMatchObject({
      name: 'Integration User',
      email: testEmail,
      role: 'USER',
    });
    expect(response.body.user.passwordHash).toBeUndefined();

    const persisted = await prisma.user.findUnique({
      where: { email: testEmail },
    });
    expect(persisted).not.toBeNull();
    expect(persisted?.role).toBe('USER');
  });

  it('rejects duplicate email registration with 409 CONFLICT', async () => {
    const response = await request(app).post('/api/auth/register').send({
      name: 'Duplicate User',
      email: testEmail.toUpperCase(),
      password: 'Password123!',
    });

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe('CONFLICT');
  });

  it('authenticates persisted user via POST /api/auth/login and rejects wrong password', async () => {
    const okRes = await request(app).post('/api/auth/login').send({
      email: testEmail,
      password: 'Password123!',
    });

    expect(okRes.status).toBe(200);
    expect(okRes.body.token).toEqual(expect.any(String));
    expect(okRes.body.user.email).toBe(testEmail);

    const badRes = await request(app).post('/api/auth/login').send({
      email: testEmail,
      password: 'WrongPassword!',
    });

    expect(badRes.status).toBe(401);
    expect(badRes.body.error.code).toBe('UNAUTHORIZED');
  });

  it('rejects login with unregistered email with 401 UNAUTHORIZED', async () => {
    const response = await request(app).post('/api/auth/login').send({
      email: `nonexistent-${Date.now()}@example.com`,
      password: 'Password123!',
    });

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('UNAUTHORIZED');
  });

  it('never persists ADMIN role when client supplies role ADMIN during registration', async () => {
    const response = await request(app).post('/api/auth/register').send({
      name: 'Attempted Admin',
      email: escalatedEmail,
      password: 'Password123!',
      role: 'ADMIN',
    });

    expect(response.status).toBe(201);
    expect(response.body.user.role).toBe('USER');

    const persisted = await prisma.user.findUnique({
      where: { email: escalatedEmail },
    });
    expect(persisted?.role).toBe('USER');
  });
});
