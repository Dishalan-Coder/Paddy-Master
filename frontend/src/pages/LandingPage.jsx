import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import clsx from 'clsx';
import {
  ArrowRight,
  BadgeCheck,
  BarChart3,
  BellRing,
  CheckCircle2,
  ClipboardList,
  CloudSun,
  Languages,
  MapPin,
  PackageCheck,
  ShieldCheck,
  ShoppingBag,
  Sprout,
  TrendingUp,
  Users,
  WalletCards,
} from 'lucide-react';
import BrandLogo from '../components/common/BrandLogo';
import Footer from '../components/common/Footer';
import LanguageToggle from '../components/common/LanguageToggle';

const capabilities = [
  {
    icon: ClipboardList,
    titleKey: 'landing.capabilities.records_title',
    textKey: 'landing.capabilities.records_text',
  },
  {
    icon: CloudSun,
    titleKey: 'landing.capabilities.weather_title',
    textKey: 'landing.capabilities.weather_text',
  },
  {
    icon: ShoppingBag,
    titleKey: 'landing.capabilities.marketplace_title',
    textKey: 'landing.capabilities.marketplace_text',
  },
  {
    icon: PackageCheck,
    titleKey: 'landing.capabilities.orders_title',
    textKey: 'landing.capabilities.orders_text',
  },
  {
    icon: TrendingUp,
    titleKey: 'landing.capabilities.prices_title',
    textKey: 'landing.capabilities.prices_text',
  },
  {
    icon: Languages,
    titleKey: 'landing.capabilities.bilingual_title',
    textKey: 'landing.capabilities.bilingual_text',
  },
];

const heroMetrics = [
  ['3', 'landing.metrics.role_portals'],
  ['50', 'landing.metrics.api_operations'],
  ['25', 'landing.metrics.district_ready'],
  ['S3', 'landing.metrics.private_media'],
];

const signalCards = [
  {
    labelKey: 'landing.signals.market_rate',
    value: 'Rs. 118/kg',
    detailKey: 'landing.signals.market_detail',
    icon: TrendingUp,
    className: 'border-emerald-200 bg-emerald-50 text-emerald-900',
  },
  {
    labelKey: 'landing.signals.field_alert',
    valueKey: 'landing.signals.field_value',
    detailKey: 'landing.signals.field_detail',
    icon: BellRing,
    className: 'border-amber-200 bg-amber-50 text-amber-900',
  },
  {
    labelKey: 'landing.signals.open_order',
    value: '2,400 kg',
    detailKey: 'landing.signals.open_order_detail',
    icon: PackageCheck,
    className: 'border-sky-200 bg-sky-50 text-sky-900',
  },
];

const roleCards = [
  {
    icon: Sprout,
    titleKey: 'landing.role_cards.farmers_title',
    textKey: 'landing.role_cards.farmers_text',
  },
  {
    icon: ShoppingBag,
    titleKey: 'landing.role_cards.buyers_title',
    textKey: 'landing.role_cards.buyers_text',
  },
  {
    icon: Users,
    titleKey: 'landing.role_cards.admins_title',
    textKey: 'landing.role_cards.admins_text',
  },
];

const workflowSteps = [
  [
    '01',
    'landing.workflow_steps.record_title',
    'landing.workflow_steps.record_text',
  ],
  [
    '02',
    'landing.workflow_steps.signals_title',
    'landing.workflow_steps.signals_text',
  ],
  [
    '03',
    'landing.workflow_steps.publish_title',
    'landing.workflow_steps.publish_text',
  ],
  [
    '04',
    'landing.workflow_steps.close_title',
    'landing.workflow_steps.close_text',
  ],
];

const deploymentNotes = [
  'landing.deployment_notes.docker',
  'landing.deployment_notes.proxy',
  'landing.deployment_notes.cors',
  'landing.deployment_notes.s3',
  'landing.deployment_notes.headers',
  'landing.deployment_notes.checklist',
];

const regionalDemand = [
  ['districts.Anuradhapura', 'landing.demand.high', '92%', 'bg-emerald-300'],
  ['districts.Polonnaruwa', 'landing.demand.stable', '67%', 'bg-sky-300'],
  ['districts.Batticaloa', 'landing.demand.rising', '75%', 'bg-amber-300'],
];

const orderPipeline = [
  ['landing.analytics.placed', '92%', 'bg-sky-500'],
  ['landing.analytics.confirmed', '75%', 'bg-emerald-600'],
  ['landing.analytics.delivered', '58%', 'bg-amber-500'],
];

// Scroll-reveal wrapper: fades + slides an element up the first time it enters the
// viewport, then leaves it alone. Self-contained (own IntersectionObserver) so it can
// wrap anything without lifting state.
function Reveal({ children, delay = 0, className = '', as: Tag = 'div', ...rest }) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return undefined;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.15 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <Tag
      ref={ref}
      className={clsx('lp-reveal', visible && 'lp-reveal-visible', className)}
      style={{ transitionDelay: visible ? `${delay}ms` : '0ms' }}
      {...rest}
    >
      {children}
    </Tag>
  );
}

// A percentage bar that grows from 0 to its target width the first time it scrolls
// into view, instead of rendering at full width immediately.
function ProgressBar({ width, color, delay = 0 }) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return undefined;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.4 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} className="mt-1 h-2 overflow-hidden rounded-full bg-slate-200/80">
      <div
        className={clsx('h-2 rounded-full transition-[width] duration-[1100ms] ease-out', color)}
        style={{ width: visible ? width : '0%', transitionDelay: `${delay}ms` }}
      />
    </div>
  );
}

function SignalCard({ signal, t, delay }) {
  const Icon = signal.icon;

  return (
    <Reveal delay={delay} className={`min-w-0 rounded-lg border p-4 ${signal.className}`}>
      <div className="flex items-center justify-between gap-3">
        <p className="min-w-0 break-words text-xs font-bold uppercase tracking-normal opacity-75">
          {t(signal.labelKey)}
        </p>
        <Icon className="h-4 w-4 shrink-0" />
      </div>
      <p className="mt-3 break-words text-xl font-black leading-tight sm:text-2xl">
        {signal.valueKey ? t(signal.valueKey) : signal.value}
      </p>
      <p className="mt-1 break-words text-xs leading-5 opacity-70">
        {t(signal.detailKey)}
      </p>
    </Reveal>
  );
}

function HeroDashboardPreview({ className = '', t }) {
  return (
    <div
      className={`lp-enter lp-enter-preview w-full max-w-[calc(100vw-2.5rem)] rounded-lg border border-emerald-100 bg-white p-4 shadow-2xl shadow-emerald-950/10 transition-transform duration-500 hover:-translate-y-1 sm:max-w-full ${className}`}
    >
      <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
        <div className="min-w-0">
          <p className="inline-flex items-center gap-2 break-words text-xs font-bold uppercase tracking-normal text-emerald-700">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-300 opacity-75 [animation-duration:2s]" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-600" />
            </span>
            {t('landing.operations_command')}
          </p>
          <p className="mt-1 break-words text-lg font-black text-slate-950">
            {t('landing.today_network')}
          </p>
        </div>
        <div className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-emerald-700 text-white">
          <Sprout className="h-5 w-5" />
        </div>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        {signalCards.map((signal, i) => (
          <SignalCard key={signal.labelKey} signal={signal} t={t} delay={i * 90} />
        ))}
      </div>

      <div className="mt-4 grid gap-3 md:grid-cols-[1.1fr_0.9fr]">
        <div className="rounded-lg border border-slate-200 bg-[#f5f7f2] p-4">
          <div className="flex items-center justify-between">
            <p className="text-sm font-black text-slate-950">
              {t('landing.regional_demand')}
            </p>
            <MapPin className="h-4 w-4 text-emerald-700" />
          </div>
          <div className="mt-4 space-y-3">
            {regionalDemand.map(([regionKey, statusKey, width, color], i) => (
              <div key={regionKey}>
                <div className="flex items-center justify-between gap-3 text-xs font-semibold text-slate-600">
                  <span className="min-w-0 break-words">{t(regionKey)}</span>
                  <span className="shrink-0">{t(statusKey)}</span>
                </div>
                <ProgressBar width={width} color={color} delay={i * 120} />
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <p className="text-sm font-black text-slate-950">
            {t('landing.crop_portfolio')}
          </p>
          <div className="mt-4 grid grid-cols-3 gap-2">
            {[
              ['06', 'landing.portfolio.active'],
              ['12d', 'landing.portfolio.harvest'],
              ['94%', 'landing.portfolio.verified'],
            ].map(([value, labelKey], i) => (
              <Reveal
                key={labelKey}
                delay={i * 90}
                className="rounded-md border border-emerald-100 bg-emerald-50/70 px-3 py-4 text-center"
              >
                <p className="text-xl font-black text-emerald-900">{value}</p>
                <p className="mt-1 break-words text-[11px] font-semibold leading-4 text-slate-500">
                  {t(labelKey)}
                </p>
              </Reveal>
            ))}
          </div>
          <div className="mt-4 rounded-md border border-slate-200 bg-slate-50 p-3 text-slate-900 transition-transform duration-300 hover:-translate-y-0.5">
            <div className="flex items-center gap-3">
              <ShieldCheck className="h-5 w-5 shrink-0 text-emerald-700" />
              <div className="min-w-0">
                <p className="break-words text-sm font-black">
                  {t('landing.verified_trade_profile')}
                </p>
                <p className="break-words text-xs leading-5 text-slate-500">
                  {t('landing.trade_history')}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function LandingPage() {
  const { t } = useTranslation();

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#f5f7f2] text-slate-900">
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-[#f5f7f2]/95 backdrop-blur-xl">
        <div className="mx-auto flex w-screen max-w-full items-center justify-between gap-3 px-4 py-4 sm:max-w-7xl sm:px-5 lg:px-8">
          <Link
            to="/"
            className="flex min-w-0 shrink-0 items-center hover:opacity-90"
          >
            <BrandLogo size="xs" showWordmark={false} className="sm:hidden" />
            <BrandLogo size="sm" className="hidden sm:inline-flex" />
          </Link>
          <div className="flex shrink-0 items-center gap-2">
            <LanguageToggle compact />
            <Link
              to="/login"
              className="hidden rounded-lg px-4 py-2 text-sm font-bold text-slate-700 transition-colors hover:bg-slate-100 sm:inline-flex"
            >
              {t('login')}
            </Link>
            <Link
              to="/register"
              className="group inline-flex shrink-0 items-center gap-2 rounded-lg bg-emerald-700 px-3 py-2.5 text-sm font-bold text-white shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:bg-emerald-800 hover:shadow-md sm:px-4"
            >
              {t('landing.get_started')}{' '}
              <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
            </Link>
          </div>
        </div>
      </header>

      <main>
        <section className="relative isolate overflow-hidden border-b border-emerald-100 bg-[#f5f7f2] text-slate-900">
          <img
            src="/paddy-brand-mark.png"
            alt=""
            aria-hidden="true"
            className="absolute right-[-5rem] top-8 h-[28rem] w-[28rem] object-contain opacity-[0.04] lg:right-[max(2rem,calc((100vw-80rem)/2))]"
          />

          <div className="relative z-10 mx-auto grid min-h-[calc(100svh-73px)] w-full max-w-7xl items-center gap-10 px-5 py-16 lg:px-8 lg:py-20 xl:grid-cols-[minmax(0,1fr)_minmax(34rem,1fr)] xl:gap-14 xl:py-24">
            <div className="min-w-0 max-w-[calc(100vw-2.5rem)] sm:max-w-2xl xl:max-w-none">
              <div className="lp-enter lp-enter-1 mb-6 inline-flex max-w-full items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-bold uppercase tracking-normal text-emerald-800">
                <BadgeCheck className="mt-0.5 h-4 w-4 shrink-0" />
                <span className="min-w-0 break-words">
                  {t('landing.hero_badge')}
                </span>
              </div>
              <h1 className="lp-enter lp-enter-2 break-words font-display text-5xl font-black leading-none text-slate-950 sm:text-6xl lg:text-7xl">
                Paddy Master
              </h1>
              <p className="lp-enter lp-enter-3 mt-6 max-w-2xl break-words text-lg leading-8 text-slate-600">
                {t('landing.hero_copy')}
              </p>
              <div className="lp-enter lp-enter-4 mt-8 flex flex-wrap gap-3">
                <Link
                  to="/register"
                  className="group inline-flex min-w-0 items-center justify-center gap-2 rounded-lg bg-emerald-700 px-5 py-3.5 font-bold text-white shadow-lg shadow-emerald-950/15 transition-all duration-300 hover:-translate-y-0.5 hover:bg-emerald-800 hover:shadow-emerald-700/20 active:translate-y-0 sm:px-6"
                >
                  {t('landing.create_account')}{' '}
                  <ArrowRight className="h-5 w-5 transition-transform duration-300 group-hover:translate-x-1" />
                </Link>
                <Link
                  to="/login"
                  className="inline-flex min-w-0 items-center justify-center rounded-lg border border-slate-200 bg-white px-5 py-3.5 font-bold text-slate-700 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-emerald-200 hover:bg-emerald-50/50 sm:px-6"
                >
                  {t('landing.open_dashboard')}
                </Link>
              </div>

              <div className="lp-enter lp-enter-5 mt-10 grid max-w-3xl grid-cols-2 gap-3 sm:grid-cols-4">
                {heroMetrics.map(([value, label]) => (
                  <div
                    key={label}
                    className="min-w-0 rounded-lg border border-slate-200 bg-white p-4 shadow-sm transition-colors duration-300 hover:border-emerald-200 hover:bg-emerald-50/40"
                  >
                    <p className="text-2xl font-black text-emerald-700">
                      {value}
                    </p>
                    <p className="mt-1 break-words text-xs font-semibold leading-5 text-slate-500">
                      {t(label)}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <HeroDashboardPreview className="min-w-0 xl:justify-self-end" t={t} />
          </div>
        </section>

        <section id="platform" className="bg-white py-20 lg:py-24">
          <div className="mx-auto max-w-7xl px-5 lg:px-8">
            <div className="grid gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:items-end">
              <Reveal>
                <p className="section-kicker">{t('landing.nav_platform')}</p>
                <h2 className="section-title">
                  {t('landing.platform_title')}
                </h2>
              </Reveal>
              <Reveal delay={100} className="section-copy max-w-3xl lg:justify-self-end">
                {t('landing.platform_copy')}
              </Reveal>
            </div>

            <div className="mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {capabilities.map(({ icon: Icon, titleKey, textKey }, i) => (
                <Reveal
                  key={titleKey}
                  delay={i * 80}
                  as="article"
                  className="group rounded-lg border border-slate-200 bg-white p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-emerald-200 hover:shadow-lg"
                >
                  <div className="grid h-11 w-11 place-items-center rounded-lg bg-emerald-50 text-emerald-700 transition-all duration-300 group-hover:scale-110 group-hover:bg-emerald-700 group-hover:text-white">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-5 text-lg font-black">{t(titleKey)}</h3>
                  <p className="mt-2 text-sm leading-6 text-slate-600">
                    {t(textKey)}
                  </p>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        <section className="bg-[#eef4f6] py-20 lg:py-24">
          <div className="mx-auto grid max-w-7xl gap-10 px-5 lg:grid-cols-[0.85fr_1.15fr] lg:items-center lg:px-8">
            <Reveal>
              <p className="section-kicker">{t('landing.product_surface')}</p>
              <h2 className="section-title">
                {t('landing.surface_title')}
              </h2>
              <p className="section-copy">
                {t('landing.surface_copy')}
              </p>
             
            </Reveal>

            <Reveal
              delay={120}
              className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-xl shadow-slate-300/30 transition-transform duration-500 hover:-translate-y-1"
            >
              <div className="flex items-center justify-between border-b border-slate-200 bg-slate-950 px-5 py-4 text-white">
                <div>
                  <p className="text-xs font-bold uppercase tracking-normal text-emerald-200">
                    {t('landing.admin_analytics')}
                  </p>
                  <p className="mt-1 font-black">
                    {t('landing.platform_overview')}
                  </p>
                </div>
                <BarChart3 className="h-5 w-5 text-amber-300" />
              </div>
              <div className="grid gap-4 p-5 sm:grid-cols-2">
                {[
                  ['landing.analytics.verified_users', '1,248', 'landing.analytics.farmers_buyers'],
                  ['landing.analytics.active_listings', '316', 'landing.analytics.harvests_available'],
                  ['landing.analytics.open_orders', '84', 'landing.analytics.across_marketplace'],
                  ['landing.analytics.daily_alerts', '27', 'landing.analytics.weather_fulfilment'],
                ].map(([labelKey, value, detailKey]) => (
                  <div
                    key={labelKey}
                    className="rounded-lg border border-slate-200 bg-slate-50 p-4 transition-colors duration-300 hover:bg-emerald-50/60"
                  >
                    <p className="text-sm font-semibold text-slate-500">
                      {t(labelKey)}
                    </p>
                    <p className="mt-2 text-3xl font-black text-slate-950">
                      {value}
                    </p>
                    <p className="mt-1 text-xs font-semibold text-slate-500">
                      {t(detailKey)}
                    </p>
                  </div>
                ))}
              </div>
              <div className="grid gap-4 border-t border-slate-200 p-5 lg:grid-cols-[1.2fr_0.8fr]">
                <div className="rounded-lg border border-slate-200 p-4">
                  <div className="flex items-center justify-between">
                    <p className="font-black">{t('landing.order_pipeline')}</p>
                    <WalletCards className="h-5 w-5 text-emerald-700" />
                  </div>
                  <div className="mt-4 space-y-3">
                    {orderPipeline.map(([labelKey, width, color], i) => (
                      <div key={labelKey}>
                        <div className="flex justify-between text-xs font-semibold text-slate-500">
                          <span>{t(labelKey)}</span>
                          <span>{width}</span>
                        </div>
                        <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-100">
                          <ProgressBar width={width} color={color} delay={i * 120} />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="rounded-lg bg-emerald-700 p-4 text-white transition-transform duration-300 hover:-translate-y-0.5">
                  <CloudSun className="h-6 w-6 text-amber-200" />
                  <p className="mt-5 text-3xl font-black">30 C</p>
                  <p className="text-sm text-emerald-100">
                    {t('landing.partly_cloudy')}
                  </p>
                  <p className="mt-4 text-xs leading-5 text-emerald-50">
                    {t('landing.weather_market_visible')}
                  </p>
                </div>
              </div>
            </Reveal>
          </div>
        </section>

        <section className="bg-slate-950 px-5 py-16 text-center text-white lg:px-8">
          <Reveal className="mx-auto max-w-3xl">
            <div className="lp-cta-icon mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-emerald-300/10">
              <BarChart3 className="h-8 w-8 text-emerald-300" />
            </div>
            <h2 className="mt-5 font-display text-3xl font-black sm:text-4xl">
              {t('landing.cta_title')}
            </h2>
            
            
            <Link
              to="/register"
              className="group mt-7 inline-flex items-center gap-2 rounded-lg bg-white px-6 py-3.5 font-black text-slate-950 transition-all duration-300 hover:-translate-y-0.5 hover:bg-emerald-50 hover:shadow-lg"
            >
              {t('landing.create_your_account')}{' '}
              <ArrowRight className="h-5 w-5 transition-transform duration-300 group-hover:translate-x-1" />
            </Link>
          </Reveal>
        </section>
      </main>
      <Footer />

      <style>{`
        @keyframes lpFadeInUp {
          from { opacity: 0; transform: translateY(16px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes lpFadeInRight {
          from { opacity: 0; transform: translateX(24px); }
          to { opacity: 1; transform: translateX(0); }
        }
        @keyframes lpPulseSoft {
          0%, 100% { transform: scale(1); opacity: 1; }
          50% { transform: scale(1.06); opacity: 0.85; }
        }

        .lp-enter {
          opacity: 0;
          animation: lpFadeInUp 0.6s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
        .lp-enter-1 { animation-delay: 0.02s; }
        .lp-enter-2 { animation-delay: 0.10s; }
        .lp-enter-3 { animation-delay: 0.18s; }
        .lp-enter-4 { animation-delay: 0.26s; }
        .lp-enter-5 { animation-delay: 0.34s; }
        .lp-enter-preview {
          animation: lpFadeInRight 0.7s cubic-bezier(0.16, 1, 0.3, 1) 0.2s forwards;
        }

        .lp-reveal {
          opacity: 0;
          transform: translateY(24px);
          transition: opacity 0.6s cubic-bezier(0.16, 1, 0.3, 1), transform 0.6s cubic-bezier(0.16, 1, 0.3, 1);
        }
        .lp-reveal-visible {
          opacity: 1;
          transform: translateY(0);
        }

        .lp-cta-icon {
          animation: lpPulseSoft 3.2s ease-in-out infinite;
        }

        @media (prefers-reduced-motion: reduce) {
          .lp-enter, .lp-reveal, .lp-cta-icon, [class*="animate-"] {
            animation: none !important;
            opacity: 1 !important;
            transform: none !important;
          }
        }
      `}</style>
    </div>
  );
}
