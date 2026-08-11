import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { ArrowLeft, KeyRound, Mail, ShieldCheck } from 'lucide-react';
import Button from '../components/common/Button';
import ErrorAlert from '../components/common/ErrorAlert';
import PasswordField from '../components/auth/PasswordField';
import authService from '../services/authService';
import { getApiErrorMessage } from '../utils/forms';
import {
  getPasswordValidationError,
  validateEmail,
} from '../utils/validators';

const INITIAL_FORM = {
  email: '',
  code: '',
  new_password: '',
  confirm_password: '',
};

export default function ForgotPasswordPage() {
  const { t } = useTranslation();
  const [step, setStep] = useState('email');
  const [form, setForm] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const change = (event) => {
    const { name, value } = event.target;
    const nextValue = name === 'code' ? value.replace(/\D/g, '').slice(0, 6) : value;
    setForm((current) => ({ ...current, [name]: nextValue }));
    setErrors((current) => ({ ...current, [name]: '' }));
    setError('');
  };

  const fieldError = (name) =>
    errors[name] ? (
      <p id={`${name}-error`} className="mt-1 text-xs font-semibold text-red-500">
        {errors[name]}
      </p>
    ) : null;

  const requestCode = async (event) => {
    event.preventDefault();
    const email = form.email.trim().toLowerCase();
    if (!email || !validateEmail(email)) {
      setErrors({ email: t('validation.email_invalid') });
      return;
    }

    setLoading(true);
    setError('');
    try {
      const response = await authService.requestPasswordReset({ email });
      setForm((current) => ({ ...current, email }));
      setSuccess(response.message || t('auth.password_reset_code_sent'));
      setStep('code');
    } catch (requestError) {
      setError(
        getApiErrorMessage(
          requestError,
          t('auth.password_reset_request_failed'),
        ),
      );
    } finally {
      setLoading(false);
    }
  };

  const verifyCode = async (event) => {
    event.preventDefault();
    if (!/^\d{6}$/.test(form.code)) {
      setErrors({ code: t('validation.verification_code_invalid') });
      return;
    }

    setLoading(true);
    setError('');
    try {
      const response = await authService.verifyPasswordResetCode({
        email: form.email,
        code: form.code,
      });
      setSuccess(response.message || t('auth.password_reset_verified'));
      setStep('password');
    } catch (requestError) {
      setError(
        getApiErrorMessage(
          requestError,
          t('auth.password_reset_verify_failed'),
        ),
      );
    } finally {
      setLoading(false);
    }
  };

  const confirmReset = async (event) => {
    event.preventDefault();
    const next = {};
    const passwordError = getPasswordValidationError(form.new_password);
    if (passwordError) next.new_password = passwordError;
    if (!form.confirm_password) {
      next.confirm_password = t('validation.confirm_password');
    } else if (form.new_password !== form.confirm_password) {
      next.confirm_password = t('validation.passwords_match');
    }
    if (Object.keys(next).length) {
      setErrors(next);
      return;
    }

    setLoading(true);
    setError('');
    try {
      const response = await authService.confirmPasswordReset({
        email: form.email,
        code: form.code,
        new_password: form.new_password,
      });
      setSuccess(response.message || t('auth.password_reset_complete'));
      setStep('done');
      setForm((current) => ({
        ...current,
        new_password: '',
        confirm_password: '',
      }));
    } catch (requestError) {
      setError(
        getApiErrorMessage(
          requestError,
          t('auth.password_reset_confirm_failed'),
        ),
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative w-full max-w-md">
      <div className="mb-7">
        <div className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-black uppercase tracking-[0.15em] text-emerald-700">
          <ShieldCheck className="h-4 w-4" />
          {t('auth.password_reset_badge')}
        </div>
        <h1 className="mt-4 font-display text-3xl font-black tracking-tight text-slate-950">
          {t('auth.password_reset_title')}
        </h1>
        <p className="mt-2 text-sm leading-6 text-slate-500">
          {t('auth.password_reset_subtitle')}
        </p>
      </div>

      <div className="rounded-[1.6rem] border border-slate-200 bg-white/90 p-7 shadow-xl shadow-slate-200/40 backdrop-blur-sm sm:p-8">
        <ErrorAlert message={error} onDismiss={() => setError('')} />
        {success && (
          <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm font-semibold leading-6 text-emerald-700">
            {success}
          </div>
        )}

        {step === 'email' && (
          <form onSubmit={requestCode} className="space-y-5" noValidate>
            <div>
              <label htmlFor="reset_email" className="label">
                {t('email_address')}
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-4 top-3.5 h-4 w-4 text-slate-400" />
                <input
                  id="reset_email"
                  name="email"
                  type="email"
                  value={form.email}
                  onChange={change}
                  className="input-field pl-11"
                  autoComplete="email"
                  aria-invalid={Boolean(errors.email)}
                  aria-describedby={errors.email ? 'email-error' : undefined}
                />
              </div>
              {fieldError('email')}
            </div>
            <Button type="submit" loading={loading} className="w-full">
              {t('auth.send_verification_code')}
            </Button>
          </form>
        )}

        {step === 'code' && (
          <form onSubmit={verifyCode} className="space-y-5" noValidate>
            <div>
              <label htmlFor="reset_code" className="label">
                {t('auth.verification_code')}
              </label>
              <div className="relative">
                <KeyRound className="pointer-events-none absolute left-4 top-3.5 h-4 w-4 text-slate-400" />
                <input
                  id="reset_code"
                  name="code"
                  value={form.code}
                  onChange={change}
                  className="input-field pl-11 tracking-[0.3em]"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  placeholder="000000"
                  aria-invalid={Boolean(errors.code)}
                  aria-describedby={errors.code ? 'code-error' : undefined}
                />
              </div>
              {fieldError('code')}
            </div>
            <Button type="submit" loading={loading} className="w-full">
              {t('auth.verify_email')}
            </Button>
            <button
              type="button"
              onClick={requestCode}
              className="w-full text-sm font-black text-emerald-700"
            >
              {t('auth.resend_code')}
            </button>
          </form>
        )}

        {step === 'password' && (
          <form onSubmit={confirmReset} className="space-y-5" noValidate>
            <PasswordField
              id="reset_new_password"
              name="new_password"
              label={t('auth.new_password')}
              value={form.new_password}
              onChange={change}
              error={errors.new_password}
              autoComplete="new-password"
            />
            <PasswordField
              id="reset_confirm_password"
              name="confirm_password"
              label={t('auth.confirm_new_password')}
              value={form.confirm_password}
              onChange={change}
              error={errors.confirm_password}
              autoComplete="new-password"
            />
            <Button type="submit" loading={loading} className="w-full">
              {t('auth.reset_password')}
            </Button>
          </form>
        )}

        {step === 'done' && (
          <Link
            to="/login"
            className="inline-flex w-full items-center justify-center rounded-xl bg-emerald-700 px-5 py-3 text-sm font-black text-white transition hover:bg-emerald-800"
          >
            {t('auth.back_to_login')}
          </Link>
        )}
      </div>

      <p className="mt-6 text-center text-sm text-slate-500">
        <Link
          to="/login"
          className="inline-flex items-center gap-2 font-black text-emerald-700 hover:text-emerald-800"
        >
          <ArrowLeft className="h-4 w-4" />
          {t('auth.back_to_login')}
        </Link>
      </p>
    </div>
  );
}
