import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import clsx from 'clsx';
import { ExternalLink, Github, Mail, Phone, ShieldCheck } from 'lucide-react';
import BrandLogo from './BrandLogo';

const year = new Date().getFullYear();
const contactEmail = 'dishalandisha0103@gmail.com';
const contactPhone = '+94773264862';
const githubUrl = 'https://github.com/Dishalan-Coder';

export default function Footer({ variant = 'public', className = '' }) {
  const { t } = useTranslation();

  if (variant === 'app') {
    return (
      <footer
        className={clsx(
          'border-t border-slate-200/80 pt-5 text-sm text-slate-500',
          className,
        )}
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <Link to="/" className="inline-flex items-center hover:opacity-90">
            <BrandLogo size="xs" />
          </Link>
          <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs font-semibold">
            <span>{t('landing.capabilities.records_title')}</span>
            <span>{t('common.active_orders')}</span>
            <span>{t('dashboard_pages.prices_weather')}</span>
          </div>
          <p className="text-xs">&copy; {year} {t('app_name')}</p>
        </div>
      </footer>
    );
  }

  if (variant === 'auth') {
    return (
      <footer
        className={clsx(
          'w-full max-w-md pt-8 text-center text-xs font-semibold text-slate-400',
          className,
        )}
      >
        <p>&copy; {year} {t('app_name')}. {t('landing.platform_title')}</p>
      </footer>
    );
  }

  return (
    <footer className={clsx('border-t border-emerald-100 bg-[#f5f7f2]', className)}>
      <div className="mx-auto grid max-w-7xl gap-8 px-5 py-10 text-sm text-slate-500 lg:grid-cols-[1fr_minmax(22rem,0.7fr)] lg:px-8">
        <div className="max-w-2xl">
          <Link to="/" className="inline-flex items-center gap-3">
            <BrandLogo size="sm" />
          </Link>
          <p className="mt-4 max-w-xl leading-6">
            {t('landing.hero_copy')}
          </p>
          <p className="mt-6 inline-flex items-center gap-2 text-xs font-semibold text-slate-400">
            <ShieldCheck className="h-4 w-4 text-emerald-700" />
            &copy; {year} {t('app_name')}. {t('landing.hero_badge')}.
          </p>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-black uppercase tracking-normal text-emerald-700">
                Contact
              </p>
              <h2 className="mt-1 text-xl font-black text-slate-950">
                Get in touch
              </h2>
            </div>
            <Link
              to="/register"
              className="shrink-0 rounded-lg bg-emerald-700 px-4 py-2 text-xs font-black text-white transition hover:bg-emerald-800"
            >
              {t('landing.get_started')}
            </Link>
          </div>

          <div className="mt-5 space-y-3">
            <a
              href={`mailto:${contactEmail}`}
              className="flex min-w-0 items-center gap-3 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 font-semibold text-slate-700 transition hover:border-emerald-200 hover:bg-emerald-50/50 hover:text-emerald-800"
            >
              <Mail className="h-4 w-4 shrink-0 text-emerald-700" />
              <span className="min-w-0 break-all">{contactEmail}</span>
            </a>
            <a
              href={`tel:${contactPhone}`}
              className="flex min-w-0 items-center gap-3 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 font-semibold text-slate-700 transition hover:border-emerald-200 hover:bg-emerald-50/50 hover:text-emerald-800"
            >
              <Phone className="h-4 w-4 shrink-0 text-emerald-700" />
              <span>{contactPhone}</span>
            </a>
            <a
              href={githubUrl}
              target="_blank"
              rel="noreferrer"
              className="flex min-w-0 items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 font-semibold text-slate-700 transition hover:border-emerald-200 hover:bg-emerald-50/50 hover:text-emerald-800"
            >
              <span className="flex min-w-0 items-center gap-3">
                <Github className="h-4 w-4 shrink-0 text-emerald-700" />
                <span className="min-w-0 break-all">github.com/Dishalan-Coder</span>
              </span>
              <ExternalLink className="h-4 w-4 shrink-0" />
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
