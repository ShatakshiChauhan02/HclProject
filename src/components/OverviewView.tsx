import React from 'react';
import { AlertTriangle, CheckCircle2, SlidersHorizontal, Sparkles } from 'lucide-react';
import { CATEGORY_COLORS, EXPENSE_CATEGORIES } from '../data/sampleTransactions';
import {
  CategoryBudget,
  CategoryBudgetEvaluation,
  ExpenseCategory,
  MonthlyReconciliationRow,
  Transaction,
} from '../types/finance';
import { evaluateCategoryBudgets } from '../utils/analyticsEngine';
import { formatInr, formatMonthLabel } from '../utils/formatters';
import { CategoryDonutChart } from './CategoryDonutChart';
import { MonthlySpendTrendChart } from './MonthlySpendTrendChart';

export type EntryFilterMode = 'ALL' | 'expense' | 'refund' | 'uncategorised';

interface OverviewViewProps {
  transactions: Transaction[];
  budgets: CategoryBudget[];
  monthlyRows: MonthlyReconciliationRow[];
  selectedMonth: string;
  selectedCategory: ExpenseCategory | 'ALL';
  entryFilter: EntryFilterMode;
  onSelectMonth: (m: string) => void;
  onSelectCategory: (c: ExpenseCategory | 'ALL') => void;
  onChangeEntryFilter: (f: EntryFilterMode) => void;
  onAutoCategorise: () => void;
  onOpenBudgetModal: () => void;
  onOpenLedgerForCategory: (cat: ExpenseCategory) => void;
}

export const OverviewView: React.FC<OverviewViewProps> = ({
  transactions,
  budgets,
  monthlyRows,
  selectedMonth,
  selectedCategory,
  entryFilter,
  onSelectMonth,
  onSelectCategory,
  onChangeEntryFilter,
  onAutoCategorise,
  onOpenBudgetModal,
  onOpenLedgerForCategory,
}) => {
  const filteredTxns = transactions.filter((t) => {
    if (selectedMonth !== 'ALL' && t.monthKey !== selectedMonth) return false;
    if (selectedCategory !== 'ALL' && t.category !== selectedCategory) return false;
    if (entryFilter === 'expense' && t.entryType !== 'expense') return false;
    if (entryFilter === 'refund' && t.entryType !== 'refund') return false;
    if (entryFilter === 'uncategorised' && t.category !== 'Uncategorised') return false;
    return true;
  });

  const grossSpend = filteredTxns
    .filter((t) => t.entryType === 'expense')
    .reduce((sum, t) => sum + t.amount, 0);
  const refundsTotal = filteredTxns
    .filter((t) => t.entryType === 'refund')
    .reduce((sum, t) => sum + t.amount, 0);
  const netSpend = grossSpend - refundsTotal;

  const evaluations: CategoryBudgetEvaluation[] = evaluateCategoryBudgets(
    transactions.filter((t) => {
      if (entryFilter === 'expense' && t.entryType !== 'expense') return false;
      if (entryFilter === 'refund' && t.entryType !== 'refund') return false;
      if (entryFilter === 'uncategorised' && t.category !== 'Uncategorised') return false;
      return true;
    }),
    budgets,
    selectedMonth
  );

  const scopedEvaluations =
    selectedCategory === 'ALL'
      ? evaluations
      : evaluations.filter((e) => e.category === selectedCategory);

  const totalBudgetScoped = scopedEvaluations
    .filter((e) => e.category !== 'Uncategorised')
    .reduce((sum, e) => sum + e.budgetLimitInr, 0);

  const budgetRemaining = totalBudgetScoped - netSpend;
  const budgetUtilization = totalBudgetScoped > 0 ? (netSpend / totalBudgetScoped) * 100 : 0;

  const breachList = evaluations.filter((e) => e.status === 'BREACH');
  const warningList = evaluations.filter((e) => e.status === 'WARNING');
  const uncategorisedInScope = transactions.filter(
    (t) => (selectedMonth === 'ALL' || t.monthKey === selectedMonth) && t.category === 'Uncategorised'
  ).length;

  const monthKeys = monthlyRows.map((m) => m.monthKey);

  return (
    <div className="space-y-6">
      {/* Filter Bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <label
              htmlFor="overview-month"
              className="text-xs font-medium text-slate-600 dark:text-slate-400"
            >
              Month
            </label>
            <select
              id="overview-month"
              value={selectedMonth}
              onChange={(e) => onSelectMonth(e.target.value)}
              className="px-3 py-1.5 text-xs font-medium text-slate-800 dark:text-slate-100 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              <option value="ALL">All Months ({monthKeys.length})</option>
              {monthKeys.map((mk) => (
                <option key={mk} value={mk}>
                  {formatMonthLabel(mk)}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <label
              htmlFor="overview-category"
              className="text-xs font-medium text-slate-600 dark:text-slate-400"
            >
              Category
            </label>
            <select
              id="overview-category"
              value={selectedCategory}
              onChange={(e) => onSelectCategory(e.target.value as ExpenseCategory | 'ALL')}
              className="px-3 py-1.5 text-xs font-medium text-slate-800 dark:text-slate-100 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              <option value="ALL">All Categories</option>
              {EXPENSE_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
            {(
              [
                { id: 'ALL', label: 'All' },
                { id: 'expense', label: 'Expenses' },
                { id: 'refund', label: 'Refunds' },
                { id: 'uncategorised', label: 'Uncategorised' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChangeEntryFilter(opt.id)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  entryFilter === opt.id
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2">
          {uncategorisedInScope > 0 && (
            <button
              type="button"
              onClick={onAutoCategorise}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-800 dark:text-blue-200 bg-blue-50 dark:bg-blue-950/70 hover:bg-blue-100 dark:hover:bg-blue-900/70 border border-blue-200 dark:border-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Auto-Categorise ({uncategorisedInScope})
            </button>
          )}
          <button
            type="button"
            onClick={onOpenBudgetModal}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            Set Budget
          </button>
        </div>
      </div>

      {/* 5-Card KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Gross Spend</div>
          <div className="text-xl font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-100 mt-1.5">
            {formatInr(grossSpend)}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 tabular-nums">
            {filteredTxns.filter((t) => t.entryType === 'expense').length} entries
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Refunds &amp; Credits
          </div>
          <div className="text-xl font-semibold font-mono tabular-nums text-sky-700 dark:text-sky-400 mt-1.5">
            -{formatInr(refundsTotal)}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 tabular-nums">
            {filteredTxns.filter((t) => t.entryType === 'refund').length} refunds
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Net Spend</div>
          <div className="text-xl font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-100 mt-1.5">
            {formatInr(netSpend)}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1.5">
            After refunds
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Budget Remaining
            </span>
            <button
              type="button"
              onClick={onOpenBudgetModal}
              className="text-[11px] font-medium text-blue-700 dark:text-blue-400 hover:underline cursor-pointer"
            >
              Edit
            </button>
          </div>
          <div
            className={`text-xl font-semibold font-mono tabular-nums mt-1.5 ${
              budgetRemaining < 0
                ? 'text-red-700 dark:text-red-400'
                : 'text-emerald-700 dark:text-emerald-400'
            }`}
          >
            {budgetRemaining < 0
              ? `-${formatInr(Math.abs(budgetRemaining))}`
              : formatInr(budgetRemaining)}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 tabular-nums">
            {budgetUtilization.toFixed(1)}% of {formatInr(totalBudgetScoped, true)}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Budget Alerts</div>
          <div className="mt-1.5 flex items-center gap-2">
            {breachList.length > 0 ? (
              <span className="inline-flex items-center gap-1.5 text-lg font-semibold text-red-700 dark:text-red-400">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span className="font-mono tabular-nums">{breachList.length}</span> Breach
                {breachList.length > 1 ? 'es' : ''}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-lg font-semibold text-emerald-700 dark:text-emerald-400">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                On Track
              </span>
            )}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 tabular-nums">
            {warningList.length} near limit
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-stretch">
        <CategoryDonutChart
          evaluations={evaluations}
          selectedCategory={selectedCategory}
          onSelectCategory={onSelectCategory}
        />
        <MonthlySpendTrendChart
          monthlyRows={monthlyRows}
          selectedMonth={selectedMonth}
          onSelectMonth={onSelectMonth}
        />
      </div>

      {/* Category Budget Progress Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Category Budgets · {selectedMonth === 'ALL' ? 'All Months' : formatMonthLabel(selectedMonth)}
            </h3>
          </div>
          <button
            type="button"
            onClick={onOpenBudgetModal}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-700 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/60 border border-slate-200 dark:border-slate-700 rounded-lg transition-colors cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            Set Budgets Manually
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                <th className="py-2.5 px-6">Category</th>
                <th className="py-2.5 px-4 text-right">Gross</th>
                <th className="py-2.5 px-4 text-right">Refunds</th>
                <th className="py-2.5 px-4 text-right">Net Spend</th>
                <th className="py-2.5 px-4 text-right">Budget</th>
                <th className="py-2.5 px-4 w-48">Usage</th>
                <th className="py-2.5 px-6">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {scopedEvaluations
                .filter((row) => row.grossSpendInr > 0 || row.refundsInr > 0 || row.budgetLimitInr > 0)
                .map((row) => {
                  const barPct = Math.min(100, Math.max(0, row.utilizationPct));
                  const barColor =
                    row.status === 'BREACH'
                      ? 'bg-red-600 dark:bg-red-500'
                      : row.status === 'WARNING'
                        ? 'bg-amber-500'
                        : 'bg-emerald-600 dark:bg-emerald-500';

                  return (
                    <tr
                      key={row.category}
                      onClick={() => onOpenLedgerForCategory(row.category)}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors cursor-pointer"
                    >
                      <td className="py-3 px-6 font-medium text-slate-900 dark:text-slate-100">
                        <span className="inline-flex items-center gap-2">
                          <span
                            className="w-2.5 h-2.5 rounded-sm shrink-0"
                            style={{ backgroundColor: CATEGORY_COLORS[row.category] }}
                          />
                          {row.category}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                        {formatInr(row.grossSpendInr)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-sky-700 dark:text-sky-400">
                        {row.refundsInr > 0 ? `-${formatInr(row.refundsInr)}` : '—'}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                        {formatInr(row.netSpendInr)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-600 dark:text-slate-400">
                        {row.budgetLimitInr > 0 ? formatInr(row.budgetLimitInr) : '—'}
                      </td>
                      <td className="py-3 px-4">
                        {row.budgetLimitInr > 0 ? (
                          <div className="flex items-center gap-2">
                            <div className="flex-1 h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                              <div
                                className={`h-full rounded-full ${barColor}`}
                                style={{ width: `${barPct}%` }}
                              />
                            </div>
                            <span className="font-mono tabular-nums text-slate-700 dark:text-slate-300 w-12 text-right">
                              {row.utilizationPct.toFixed(1)}%
                            </span>
                          </div>
                        ) : (
                          <span className="text-slate-400 dark:text-slate-500">Unassigned</span>
                        )}
                      </td>
                      <td className="py-3 px-6">
                        <span
                          className={`inline-flex items-center gap-1.5 font-medium ${
                            row.status === 'BREACH'
                              ? 'text-red-700 dark:text-red-400'
                              : row.status === 'WARNING'
                                ? 'text-amber-700 dark:text-amber-400'
                                : 'text-emerald-700 dark:text-emerald-400'
                          }`}
                        >
                          <span className="font-mono text-[11px] font-semibold">{row.status}</span>
                          {row.budgetLimitInr > 0 && row.remainingInr < 0 && (
                            <span className="text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                              · +{formatInr(Math.abs(row.remainingInr), true)} over
                            </span>
                          )}
                        </span>
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
