import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { LoaderCircle, ShieldCheck } from 'lucide-react';
import ErrorAlert from '../components/common/ErrorAlert';
import { useAuth } from '../context/AuthContext';
import { getApiErrorMessage } from '../utils/forms';

export default function GoogleCallbackPage() {
  const { t } = useTranslation();
  const { googleCodeLogin } = useAuth();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const completed = useRef(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (completed.current) return;
    completed.current = true;

    const code = searchParams.get('code');
    const state = searchParams.get('state');
    const googleError = searchParams.get('error');

    if (googleError) {
      setError(t('auth.google_sign_in_failed'));
      return;
    }
    if (!code || !state) {
      setError(t('auth.google_callback_invalid'));
      return;
    }

    const finishLogin = async () => {
      try {
        const user = await googleCodeLogin({ code, state });
        navigate(user.role === 'admin' ? '/admin' : '/dashboard', {
          replace: true,
        });
      } catch (requestError) {
        setError(
          getApiErrorMessage(requestError, t('auth.google_sign_in_failed')),
        );
      }
    };

    finishLogin();
  }, [googleCodeLogin, navigate, searchParams, t]);

  return (
    <div className="w-full max-w-md">
      <div className="rounded-[1.6rem] border border-slate-200 bg-white/90 p-8 text-center shadow-xl shadow-slate-200/40 backdrop-blur-sm">
        <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-emerald-50 text-emerald-700">
          {error ? (
            <ShieldCheck className="h-7 w-7" />
          ) : (
            <LoaderCircle className="h-7 w-7 animate-spin" />
          )}
        </div>
        <h1 className="mt-5 font-display text-2xl font-black text-slate-950">
          {t('auth.google_callback_title')}
        </h1>
        <p className="mt-2 text-sm leading-6 text-slate-500">
          {t('auth.google_callback_subtitle')}
        </p>
        <div className="mt-5">
          <ErrorAlert message={error} onDismiss={() => setError('')} />
        </div>
        {error && (
          <Link
            to="/login"
            className="mt-2 inline-flex rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-black text-white transition hover:bg-emerald-800"
          >
            {t('auth.back_to_login')}
          </Link>
        )}
      </div>
    </div>
  );
}
