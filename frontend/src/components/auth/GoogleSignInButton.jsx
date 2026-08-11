import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Chrome } from 'lucide-react';
import authService from '../../services/authService';
import { getApiErrorMessage } from '../../utils/forms';

export default function GoogleSignInButton({ onError, disabled = false }) {
  const { t } = useTranslation();
  const [loading, setLoading] = useState(false);

  const startGoogleLogin = async () => {
    setLoading(true);
    onError?.('');
    try {
      const { authorization_url: authorizationUrl } =
        await authService.getGoogleAuthorizationUrl();
      window.location.assign(authorizationUrl);
    } catch (requestError) {
      setLoading(false);
      onError?.(
        getApiErrorMessage(requestError, t('auth.google_sign_in_failed')),
      );
    }
  };

  return (
    <button
      type="button"
      onClick={startGoogleLogin}
      disabled={disabled || loading}
      className="flex w-full items-center justify-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-black text-slate-700 shadow-sm transition hover:border-emerald-200 hover:bg-emerald-50/40 disabled:cursor-not-allowed disabled:opacity-60"
    >
      <Chrome className="h-4 w-4 text-emerald-700" />
      {loading ? t('loading') : t('auth.sign_in_with_google')}
    </button>
  );
}
