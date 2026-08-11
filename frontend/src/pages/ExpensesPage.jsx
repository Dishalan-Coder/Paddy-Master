import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import ExpenseForm from '../components/expenses/ExpenseForm';
import ExpenseList from '../components/expenses/ExpenseList';
import ProfitLossDisplay from '../components/expenses/ProfitLossDisplay';
import ProfitSummaryTable from '../components/expenses/ProfitSummaryTable';
import ErrorAlert from '../components/common/ErrorAlert';
import useFetch from '../hooks/useFetch';
import cropService from '../services/cropService';
import expenseService from '../services/expenseService';
import { getApiErrorMessage } from '../utils/forms';

export default function ExpensesPage() {
  const { t } = useTranslation();
  const [adding, setAdding] = useState(false);
  const [actionError, setActionError] = useState('');
  const {
    data: expenses,
    loading: expensesLoading,
    error: expensesError,
    refetch: refetchExpenses,
  } = useFetch(() => expenseService.getAll(), []);
  const { data: profitLoss, refetch: refetchProfitLoss } = useFetch(
    () => expenseService.getProfitLoss(),
    [],
  );
  const { data: crops } = useFetch(() => cropService.getAll(), []);

  const add = async (data) => {
    setAdding(true);
    setActionError('');
    try {
      await expenseService.add(data);
      await Promise.all([refetchExpenses(), refetchProfitLoss()]);
    } catch (requestError) {
      const message = getApiErrorMessage(
        requestError,
        t('forms.add_expense_failed'),
      );
      setActionError(message);
      throw new Error(message);
    } finally {
      setAdding(false);
    }
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      <div>
        <p className="page-kicker">{t('pages.expenses.kicker')}</p>
        <h1 className="page-title">{t('pages.expenses.title')}</h1>
        <p className="page-copy">
          {t('pages.expenses.copy')}
        </p>
      </div>
      <ErrorAlert
        message={expensesError || actionError}
        onDismiss={() => setActionError('')}
      />
      <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
        <div className="space-y-6">
          <ProfitLossDisplay data={profitLoss} />
          <div className="grid gap-6 xl:grid-cols-2">
            <ProfitSummaryTable
              title={t('pages.expenses.monthly_summary')}
              rows={profitLoss?.monthly_summary}
              mode="month"
            />
            <ProfitSummaryTable
              title={t('pages.expenses.yearly_summary')}
              rows={profitLoss?.yearly_summary}
              mode="year"
            />
          </div>
          <div className="card">
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 className="font-black">{t('pages.expenses.all_records')}</h2>
              <span className="text-xs font-bold text-slate-400">
                {expenses?.length || 0} {t('common.records')}
              </span>
            </div>
            <ExpenseList expenses={expenses} loading={expensesLoading} />
          </div>
        </div>
        <aside className="card h-fit">
          <h2 className="font-black">{t('pages.expenses.add_record')}</h2>
          <p className="mt-1 text-sm leading-6 text-slate-500">
            {t('pages.expenses.form_copy')}
          </p>
          <div className="mt-5">
            <ExpenseForm
              cropOptions={crops}
              onSubmit={add}
              loading={adding}
              serverError={actionError}
              onDismissServerError={() => setActionError('')}
            />
          </div>
        </aside>
      </div>
    </div>
  );
}
