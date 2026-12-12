import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../../../src/application/context/AuthContext';
import { AuthApi } from '../../../src/infrastructure/api/authApi';
import { ApiError } from '../../../src/infrastructure/api/httpClient';
import { LoginPage } from '../../../src/presentation/pages/LoginPage';

function renderLoginPage(authApi: AuthApi) {
  return render(
    <MemoryRouter
      initialEntries={['/login']}
      future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
    >
      <AuthProvider authApi={authApi}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/events" element={<div>Events Dashboard</div>} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>
  );
}

describe('LoginPage', () => {
  it('submits credentials to login and navigates to /events on success', async () => {
    const user = userEvent.setup();
    const authApi: AuthApi = {
      register: vi.fn(),
      login: vi.fn().mockResolvedValue({
        token: 'jwt-123',
        user: {
          id: 'u1',
          name: 'Demo User',
          email: 'user@eventhub.local',
          role: 'USER',
          createdAt: '',
        },
      }),
    };

    renderLoginPage(authApi);

    await user.type(screen.getByLabelText(/email/i), 'user@eventhub.local');
    await user.type(screen.getByLabelText(/password/i), 'UserPassword123!');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => {
      expect(screen.getByText('Events Dashboard')).toBeInTheDocument();
    });
    expect(authApi.login).toHaveBeenCalledWith({
      email: 'user@eventhub.local',
      password: 'UserPassword123!',
    });
  });

  it('displays API error alert when login fails', async () => {
    const user = userEvent.setup();
    const authApi: AuthApi = {
      register: vi.fn(),
      login: vi
        .fn()
        .mockRejectedValue(
          new ApiError(401, 'UNAUTHORIZED', 'Invalid email or password')
        ),
    };

    renderLoginPage(authApi);

    await user.type(screen.getByLabelText(/email/i), 'user@eventhub.local');
    await user.type(screen.getByLabelText(/password/i), 'WrongPassword!');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Invalid email or password'
    );
  });
});
