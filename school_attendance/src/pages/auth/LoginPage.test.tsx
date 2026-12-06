import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { AuthContext, type AuthContextValue } from '@/auth/AuthContext';
import { ToastProvider } from '@/components/ui';
import { ApiError } from '@/api/errors';
import { normalizeResponse } from '@/api/normalize';
import { LoginPage, loginErrorMessage } from './LoginPage';

function renderLogin(login: AuthContextValue['login']) {
  const value: AuthContextValue = {
    status: 'anonymous',
    user: null,
    signOutReason: null,
    login,
    logout: vi.fn(),
    logoutAll: vi.fn(),
    replaceTokens: vi.fn(),
    reloadUser: vi.fn(),
    clearSignOutReason: vi.fn(),
  };
  return render(
    <ToastProvider>
      <AuthContext.Provider value={value}>
        <MemoryRouter>
          <LoginPage />
        </MemoryRouter>
      </AuthContext.Provider>
    </ToastProvider>,
  );
}

describe('LoginPage', () => {
  it('validates required fields before calling the API', async () => {
    const login = vi.fn();
    renderLogin(login);
    await userEvent.click(screen.getByRole('button', { name: /sign in/i }));
    expect(await screen.findByText('Username is required.')).toBeInTheDocument();
    expect(login).not.toHaveBeenCalled();
  });

  it('sends username, password and the optional role', async () => {
    const login = vi.fn().mockResolvedValue({});
    renderLogin(login);
    await userEvent.type(screen.getByLabelText(/username/i), ' asha ');
    await userEvent.type(screen.getByLabelText(/^password/i), 'Secret123');
    await userEvent.selectOptions(screen.getByLabelText(/sign in as/i), 'TEACHER');
    await userEvent.click(screen.getByRole('button', { name: /sign in/i }));
    expect(login).toHaveBeenCalledWith({ username: 'asha', password: 'Secret123', role: 'TEACHER' }, false);
  });

  it('shows the server message for a locked account', async () => {
    const result = normalizeResponse(429, { status: 'error', msg: 'Too many failed attempts. Try again in 15 minute(s).', error: 'account_locked' });
    const login = vi.fn().mockRejectedValue(ApiError.fromResult(result));
    renderLogin(login);
    await userEvent.type(screen.getByLabelText(/username/i), 'asha');
    await userEvent.type(screen.getByLabelText(/^password/i), 'x');
    await userEvent.click(screen.getByRole('button', { name: /sign in/i }));
    expect(await screen.findByText(/try again in 15 minute/i)).toBeInTheDocument();
  });

  it('maps 401 to a generic message', () => {
    const error = ApiError.fromResult(normalizeResponse(401, { status: 'error', msg: 'Invalid credentials.' }));
    expect(loginErrorMessage(error)).toBe('Invalid username or password.');
  });
});
