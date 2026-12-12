import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../../../src/application/context/AuthContext';
import { AuthApi } from '../../../src/infrastructure/api/authApi';
import {
  GuestOnlyRoute,
  ProtectedRoute,
} from '../../../src/presentation/components/ProtectedRoute';

const stubAuthApi: AuthApi = {
  login: vi.fn(),
  register: vi.fn(),
};

describe('ProtectedRoute', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('redirects unauthenticated guests to /login', () => {
    render(
      <MemoryRouter initialEntries={['/events']}>
        <AuthProvider authApi={stubAuthApi}>
          <Routes>
            <Route path="/login" element={<div>Login Screen</div>} />
            <Route
              path="/events"
              element={
                <ProtectedRoute>
                  <div>Events Content</div>
                </ProtectedRoute>
              }
            />
          </Routes>
        </AuthProvider>
      </MemoryRouter>
    );

    expect(screen.getByText('Login Screen')).toBeInTheDocument();
    expect(screen.queryByText('Events Content')).not.toBeInTheDocument();
  });

  it('redirects standard USER from requireAdmin route and allows ADMIN', () => {
    localStorage.setItem('eventhub_token', 'jwt-user');
    localStorage.setItem(
      'eventhub_user',
      JSON.stringify({ id: 'u1', name: 'Demo', email: 'u@test.com', role: 'USER', createdAt: '' })
    );

    const { unmount } = render(
      <MemoryRouter initialEntries={['/admin']} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <AuthProvider authApi={stubAuthApi}>
          <Routes>
            <Route path="/events" element={<div>Events Page</div>} />
            <Route
              path="/admin"
              element={
                <ProtectedRoute requireAdmin>
                  <div>Admin Portal</div>
                </ProtectedRoute>
              }
            />
          </Routes>
        </AuthProvider>
      </MemoryRouter>
    );

    expect(screen.getByText('Events Page')).toBeInTheDocument();
    expect(screen.queryByText('Admin Portal')).not.toBeInTheDocument();
    unmount();

    localStorage.setItem(
      'eventhub_user',
      JSON.stringify({ id: 'a1', name: 'Admin', email: 'a@test.com', role: 'ADMIN', createdAt: '' })
    );

    render(
      <MemoryRouter initialEntries={['/admin']} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <AuthProvider authApi={stubAuthApi}>
          <Routes>
            <Route path="/events" element={<div>Events Page</div>} />
            <Route
              path="/admin"
              element={
                <ProtectedRoute requireAdmin>
                  <div>Admin Portal</div>
                </ProtectedRoute>
              }
            />
          </Routes>
        </AuthProvider>
      </MemoryRouter>
    );

    expect(screen.getByText('Admin Portal')).toBeInTheDocument();
  });

  it('redirects authenticated users away from GuestOnlyRoute to /events', () => {
    localStorage.setItem('eventhub_token', 'jwt-user');
    localStorage.setItem(
      'eventhub_user',
      JSON.stringify({ id: 'u1', name: 'Demo', email: 'u@test.com', role: 'USER', createdAt: '' })
    );

    render(
      <MemoryRouter initialEntries={['/login']} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <AuthProvider authApi={stubAuthApi}>
          <Routes>
            <Route path="/events" element={<div>Events Page</div>} />
            <Route
              path="/login"
              element={
                <GuestOnlyRoute>
                  <div>Login Screen</div>
                </GuestOnlyRoute>
              }
            />
          </Routes>
        </AuthProvider>
      </MemoryRouter>
    );

    expect(screen.getByText('Events Page')).toBeInTheDocument();
    expect(screen.queryByText('Login Screen')).not.toBeInTheDocument();
  });
});
