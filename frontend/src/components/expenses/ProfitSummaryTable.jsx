import { useTranslation } from 'react-i18next';
import { formatCurrency } from '../../utils/formatters';

function formatPeriod(period, mode) {
  if (!period) return '';
  if (mode === 'year') return period;

  const [year, month] = period.split('-');
  const date = new Date(Number(year), Number(month) - 1, 1);
  return date.toLocaleDateString(undefined, { month: 'short', year: 'numeric' });
}

export default function ProfitSummaryTable({ title, rows, mode }) {
  const { t } = useTranslation();
  const visibleRows = rows?.slice(0, 6) || [];

  return (
    <div className="card">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="font-black">{title}</h2>
        <span className="text-xs font-bold text-slate-400">
          {rows?.length || 0} {t('common.records')}
        </span>
      </div>
      {!visibleRows.length ? (
        <p className="py-8 text-center text-sm text-slate-400">
          {t('pages.expenses.no_summary')}
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left">
                <th className="pb-3 font-semibold text-slate-600">
                  {t('pages.expenses.period')}
                </th>
                <th className="pb-3 text-right font-semibold text-slate-600">
                  {t('pages.expenses.earned')}
                </th>
                <th className="pb-3 text-right font-semibold text-slate-600">
                  {t('pages.expenses.spent')}
                </th>
                <th className="pb-3 text-right font-semibold text-slate-600">
                  {t('profit_loss')}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visibleRows.map((row) => {
                const profitable = row.profit_loss >= 0;
                return (
                  <tr key={row.period} className="hover:bg-slate-50">
                    <td className="py-3 font-semibold text-slate-700">
                      {formatPeriod(row.period, mode)}
                    </td>
                    <td className="py-3 text-right font-semibold text-emerald-700">
                      {formatCurrency(row.earnings)}
                    </td>
                    <td className="py-3 text-right font-semibold text-amber-700">
                      {formatCurrency(row.expenses)}
                    </td>
                    <td
                      className={`py-3 text-right font-black ${
                        profitable ? 'text-emerald-700' : 'text-red-600'
                      }`}
                    >
                      {formatCurrency(Math.abs(row.profit_loss))}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
