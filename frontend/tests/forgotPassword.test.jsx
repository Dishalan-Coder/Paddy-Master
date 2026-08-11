import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import ForgotPasswordPage from '../src/pages/ForgotPasswordPage';
import authService from '../src/services/authService';

vi.mock('../src/services/authService', () => ({
  default: {
    requestPasswordReset: vi.fn(),
    verifyPasswordResetCode: vi.fn(),
    confirmPasswordReset: vi.fn(),
  },
}));

describe('ForgotPasswordPage', () => {
  beforeEach(() => vi.clearAllMocks());

  it('requests, verifies, and confirms a password reset', async () => {
    authService.requestPasswordReset.mockResolvedValue({
      message: 'Code sent',
    });
    authService.verifyPasswordResetCode.mockResolvedValue({
      message: 'Verified',
    });
    authService.confirmPasswordReset.mockResolvedValue({
      message: 'Done',
    });

    render(
      <BrowserRouter>
        <ForgotPasswordPage />
      </BrowserRouter>,
    );

    fireEvent.change(screen.getByLabelText('Email address'), {
      target: { value: 'farmer@example.com' },
    });
    fireEvent.click(
      screen.getByRole('button', { name: /send verification code/i }),
    );

    await waitFor(() => {
      expect(authService.requestPasswordReset).toHaveBeenCalledWith({
        email: 'farmer@example.com',
      });
    });

    fireEvent.change(screen.getByLabelText('Verification code'), {
      target: { value: '123456' },
    });
    fireEvent.click(screen.getByRole('button', { name: /verify email/i }));

    await waitFor(() => {
      expect(authService.verifyPasswordResetCode).toHaveBeenCalledWith({
        email: 'farmer@example.com',
        code: '123456',
      });
    });

    fireEvent.change(screen.getByLabelText('New password'), {
      target: { value: 'FreshHarvest456!' },
    });
    fireEvent.change(screen.getByLabelText('Confirm new password'), {
      target: { value: 'FreshHarvest456!' },
    });
    fireEvent.click(screen.getByRole('button', { name: /reset password/i }));

    await waitFor(() => {
      expect(authService.confirmPasswordReset).toHaveBeenCalledWith({
        email: 'farmer@example.com',
        code: '123456',
        new_password: 'FreshHarvest456!',
      });
    });
    expect(screen.getAllByRole('link', { name: /back to login/i }).length).toBe(2);
  });
});
