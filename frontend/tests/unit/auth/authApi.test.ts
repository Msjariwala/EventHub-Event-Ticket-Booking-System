import { describe, expect, it, vi } from 'vitest';
import { createAuthApi } from '../../../src/infrastructure/api/authApi';
import { HttpClient } from '../../../src/infrastructure/api/httpClient';

describe('authApi', () => {
  it('posts registration payload to /auth/register and returns auth response', async () => {
    const mockResponse = {
      token: 'jwt-token',
      user: {
        id: 'u1',
        name: 'Jane Doe',
        email: 'jane@example.com',
        role: 'USER' as const,
        createdAt: '2026-12-11T00:00:00.000Z',
      },
    };
    const httpClient = {
      get: vi.fn(),
      post: vi.fn().mockResolvedValue(mockResponse),
      put: vi.fn(),
      delete: vi.fn(),
    } satisfies HttpClient;

    const authApi = createAuthApi(httpClient);
    const result = await authApi.register({
      name: 'Jane Doe',
      email: 'jane@example.com',
      password: 'Password123!',
    });

    expect(httpClient.post).toHaveBeenCalledWith('/auth/register', {
      name: 'Jane Doe',
      email: 'jane@example.com',
      password: 'Password123!',
    });
    expect(result).toEqual(mockResponse);
  });

  it('posts credentials to /auth/login and returns auth response', async () => {
    const mockResponse = {
      token: 'jwt-login-token',
      user: {
        id: 'u1',
        name: 'System Admin',
        email: 'admin@eventhub.local',
        role: 'ADMIN' as const,
        createdAt: '2026-12-11T00:00:00.000Z',
      },
    };
    const httpClient = {
      get: vi.fn(),
      post: vi.fn().mockResolvedValue(mockResponse),
      put: vi.fn(),
      delete: vi.fn(),
    } satisfies HttpClient;

    const authApi = createAuthApi(httpClient);
    const result = await authApi.login({
      email: 'admin@eventhub.local',
      password: 'AdminPassword123!',
    });

    expect(httpClient.post).toHaveBeenCalledWith('/auth/login', {
      email: 'admin@eventhub.local',
      password: 'AdminPassword123!',
    });
    expect(result).toEqual(mockResponse);
  });
});
