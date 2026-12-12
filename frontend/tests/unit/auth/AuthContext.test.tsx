import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  AuthProvider,
  useAuth,
} from '../../../src/application/context/AuthContext';
import { AuthApi } from '../../../src/infrastructure/api/authApi';

function AuthProbe() {
  const { user, isAuthenticated, isAdmin, login, register, logout } = useAuth();
  return (
    <div>
      <span data-testid="auth-status">
        {isAuthenticated ? 'authenticated' : 'guest'}
      </span>
      <span data-testid="admin-status">{isAdmin ? 'admin' : 'user'}</span>
      <span data-testid="user-email">{user?.email ?? 'none'}</span>
      <button
        type="button"
        onClick={() =>
          void login({
            email: 'admin@eventhub.local',
            password: 'AdminPassword123!',
          })
        }
      >
        Sign In
      </button>
      <button
        type="button"
        onClick={() =>
          void register({
            name: 'Demo User',
            email: 'user@eventhub.local',
            password: 'UserPassword123!',
          })
        }
      >
        Sign Up
      </button>
      <button type="button" onClick={logout}>
        Sign Out
      </button>
    </div>
  );
}

describe('AuthContext', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('authenticates user on login, persists session in localStorage, exposes isAdmin, and clears on logout', async () => {
    const user = userEvent.setup();
    const authApi: AuthApi = {
      register: vi.fn(),
      login: vi.fn().mockResolvedValue({
        token: 'jwt-admin-token',
        user: {
          id: 'u-admin',
          name: 'System Admin',
          email: 'admin@eventhub.local',
          role: 'ADMIN',
          createdAt: '2026-12-11T00:00:00.000Z',
        },
      }),
    };

    render(
      <AuthProvider authApi={authApi}>
        <AuthProbe />
      </AuthProvider>
    );

    expect(screen.getByTestId('auth-status')).toHaveTextContent('guest');
    expect(screen.getByTestId('admin-status')).toHaveTextContent('user');

    await user.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => {
      expect(screen.getByTestId('auth-status')).toHaveTextContent(
        'authenticated'
      );
    });
    expect(screen.getByTestId('admin-status')).toHaveTextContent('admin');
    expect(screen.getByTestId('user-email')).toHaveTextContent(
      'admin@eventhub.local'
    );
    expect(localStorage.getItem('eventhub_token')).toBe('jwt-admin-token');
    expect(JSON.parse(localStorage.getItem('eventhub_user') || '{}')).toMatchObject({
      email: 'admin@eventhub.local',
      role: 'ADMIN',
    });

    await user.click(screen.getByRole('button', { name: /sign out/i }));

    expect(screen.getByTestId('auth-status')).toHaveTextContent('guest');
    expect(screen.getByTestId('admin-status')).toHaveTextContent('user');
    expect(localStorage.getItem('eventhub_token')).toBeNull();
    expect(localStorage.getItem('eventhub_user')).toBeNull();
  });

  it('persists session and sets standard user state on register', async () => {
    const user = userEvent.setup();
    const authApi: AuthApi = {
      login: vi.fn(),
      register: vi.fn().mockResolvedValue({
        token: 'jwt-user-token',
        user: {
          id: 'u-1',
          name: 'Demo User',
          email: 'user@eventhub.local',
          role: 'USER',
          createdAt: '2026-12-11T00:00:00.000Z',
        },
      }),
    };

    render(
      <AuthProvider authApi={authApi}>
        <AuthProbe />
      </AuthProvider>
    );

    await user.click(screen.getByRole('button', { name: /sign up/i }));

    await waitFor(() => {
      expect(screen.getByTestId('auth-status')).toHaveTextContent(
        'authenticated'
      );
    });
    expect(screen.getByTestId('admin-status')).toHaveTextContent('user');
    expect(localStorage.getItem('eventhub_token')).toBe('jwt-user-token');
  });
});
