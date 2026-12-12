import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../../../src/application/context/AuthContext';
import { AuthApi } from '../../../src/infrastructure/api/authApi';
import { ApiError } from '../../../src/infrastructure/api/httpClient';
import { RegisterPage } from '../../../src/presentation/pages/RegisterPage';

function renderRegisterPage(authApi: AuthApi) {
  return render(
    <MemoryRouter
      initialEntries={['/register']}
      future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
    >
      <AuthProvider authApi={authApi}>
        <Routes>
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/events" element={<div>Events Dashboard</div>} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>
  );
}

describe('RegisterPage', () => {
  it('submits registration form and navigates to /events on success', async () => {
    const user = userEvent.setup();
    const authApi: AuthApi = {
      login: vi.fn(),
      register: vi.fn().mockResolvedValue({
        token: 'jwt-new-user',
        user: {
          id: 'u2',
          name: 'Jane Doe',
          email: 'jane@example.com',
          role: 'USER',
          createdAt: '',
        },
      }),
    };

    renderRegisterPage(authApi);

    await user.type(screen.getByLabelText(/full name/i), 'Jane Doe');
    await user.type(screen.getByLabelText(/email/i), 'jane@example.com');
    await user.type(screen.getByLabelText(/password/i), 'Password123!');
    await user.click(screen.getByRole('button', { name: /create account/i }));

    await waitFor(() => {
      expect(screen.getByText('Events Dashboard')).toBeInTheDocument();
    });
    expect(authApi.register).toHaveBeenCalledWith({
      name: 'Jane Doe',
      email: 'jane@example.com',
      password: 'Password123!',
    });
  });

  it('shows validation alert for short password and API conflict errors', async () => {
    const user = userEvent.setup();
    const authApi: AuthApi = {
      login: vi.fn(),
      register: vi
        .fn()
        .mockRejectedValue(
          new ApiError(409, 'CONFLICT', 'Email is already registered')
        ),
    };

    renderRegisterPage(authApi);

    await user.type(screen.getByLabelText(/full name/i), 'Jane Doe');
    await user.type(screen.getByLabelText(/email/i), 'jane@example.com');
    await user.type(screen.getByLabelText(/password/i), 'short');
    await user.click(screen.getByRole('button', { name: /create account/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/at least 8/i);
    expect(authApi.register).not.toHaveBeenCalled();

    await user.type(screen.getByLabelText(/password/i), '12345');
    await user.click(screen.getByRole('button', { name: /create account/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Email is already registered'
    );
  });
});
