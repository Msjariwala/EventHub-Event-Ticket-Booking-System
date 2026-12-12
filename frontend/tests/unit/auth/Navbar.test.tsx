import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../../../src/application/context/AuthContext';
import { ThemeProvider } from '../../../src/application/context/ThemeContext';
import { AuthApi } from '../../../src/infrastructure/api/authApi';
import { Navbar } from '../../../src/presentation/components/Navbar';

const stubAuthApi: AuthApi = {
  login: vi.fn(),
  register: vi.fn(),
};

function renderNavbar() {
  return render(
    <MemoryRouter
      future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
    >
      <ThemeProvider>
        <AuthProvider authApi={stubAuthApi}>
          <Navbar />
        </AuthProvider>
      </ThemeProvider>
    </MemoryRouter>
  );
}

describe('Navbar', () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.classList.remove('dark');
  });

  it('toggles light/dark theme and renders role-aware navigation links', async () => {
    const user = userEvent.setup();

    localStorage.setItem('eventhub_token', 'jwt-user');
    localStorage.setItem(
      'eventhub_user',
      JSON.stringify({
        id: 'u1',
        name: 'Demo User',
        email: 'user@eventhub.local',
        role: 'USER',
        createdAt: '',
      })
    );

    const { unmount } = renderNavbar();

    expect(screen.getByRole('link', { name: /events/i })).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: /my bookings/i })
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('link', { name: /admin/i })
    ).not.toBeInTheDocument();

    await user.click(
      screen.getByRole('button', { name: /switch to dark mode/i })
    );
    expect(document.documentElement.classList.contains('dark')).toBe(true);

    unmount();

    localStorage.setItem(
      'eventhub_user',
      JSON.stringify({
        id: 'a1',
        name: 'System Admin',
        email: 'admin@eventhub.local',
        role: 'ADMIN',
        createdAt: '',
      })
    );
    renderNavbar();
    expect(screen.getByRole('link', { name: /admin/i })).toBeInTheDocument();
  });
});
