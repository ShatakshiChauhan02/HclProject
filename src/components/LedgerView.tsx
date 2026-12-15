import React, { useMemo, useState } from 'react';
import { Download, Edit3, Plus, Search, Sparkles, Trash2 } from 'lucide-react';
import { EXPENSE_CATEGORIES } from '../data/sampleTransactions';
import { ExpenseCategory, Transaction } from '../types/finance';
import { exportTransactionsToCsv, isMonthEndBoundaryTimestamp } from '../utils/analyticsEngine';
import { formatMonthLabel, formatSignedInr, formatTimestampDisplay } from '../utils/formatters';

interface LedgerViewProps {
  transactions: Transaction[];
  selectedMonth: string;
  selectedCategory: ExpenseCategory | 'ALL';
  onSelectMonth: (m: string) => void;
  onSelectCategory: (c: ExpenseCategory | 'ALL') => void;
  onUpdateCategory: (txnId: string, newCategory: ExpenseCategory) => void;
  onEditTransaction: (txn: Transaction) => void;
  onDeleteTransaction: (txnId: string) => void;
  onAutoCategorise: () => void;
  onOpenNewModal: () => void;
  onResetSample: () => void;
}

type TypeFilter = 'ALL' | 'expense' | 'refund' | 'uncategorised' | 'boundary';

export const LedgerView: React.FC<LedgerViewProps> = ({
  transactions,
  selectedMonth,
  selectedCategory,
  onSelectMonth,
  onSelectCategory,
  onUpdateCategory,
  onEditTransaction,
  onDeleteTransaction,
  onAutoCategorise,
  onOpenNewModal,
  onResetSample,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('ALL');

  const monthKeys = useMemo(
    () => Array.from(new Set(transactions.map((t) => t.monthKey))).sort(),
    [transactions]
  );

  const uncategorisedCount = useMemo(
    () => transactions.filter((t) => t.category === 'Uncategorised').length,
    [transactions]
  );

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return transactions
      .filter((t) => {
        if (selectedMonth !== 'ALL' && t.monthKey !== selectedMonth) return false;
        if (selectedCategory !== 'ALL' && t.category !== selectedCategory) return false;
        if (typeFilter === 'expense' && t.entryType !== 'expense') return false;
        if (typeFilter === 'refund' && t.entryType !== 'refund') return false;
        if (typeFilter === 'uncategorised' && t.category !== 'Uncategorised') return false;
        if (typeFilter === 'boundary' && !t.isBoundaryCase && !isMonthEndBoundaryTimestamp(t.timestamp)) {
          return false;
        }
        if (q) {
          const hay = `${t.id} ${t.merchant} ${t.description} ${t.paymentMode} ${t.category}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => b.timestamp.localeCompare(a.timestamp));
  }, [transactions, selectedMonth, selectedCategory, typeFilter, searchQuery]);

  const handleExportCsv = () => {
    const csv = exportTransactionsToCsv(filtered);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `budget_tracker_${selectedMonth.toLowerCase()}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[220px] max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search merchant, notes, or mode..."
              className="w-full pl-9 pr-3 py-2 text-xs text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-800 focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {uncategorisedCount > 0 && (
              <button
                type="button"
                onClick={onAutoCategorise}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-blue-800 dark:text-blue-200 bg-blue-50 dark:bg-blue-950/70 hover:bg-blue-100 dark:hover:bg-blue-900/70 border border-blue-200 dark:border-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Auto-Categorise ({uncategorisedCount})
              </button>
            )}

            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Export CSV
            </button>

            <button
              type="button"
              onClick={onOpenNewModal}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Entry
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter by month"
              value={selectedMonth}
              onChange={(e) => onSelectMonth(e.target.value)}
              className="px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
            >
              <option value="ALL">All Months</option>
              {monthKeys.map((mk) => (
                <option key={mk} value={mk}>
                  {formatMonthLabel(mk)}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by category"
              value={selectedCategory}
              onChange={(e) => onSelectCategory(e.target.value as ExpenseCategory | 'ALL')}
              className="px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
            >
              <option value="ALL">All Categories</option>
              {EXPENSE_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg overflow-x-auto">
              {(
                [
                  { id: 'ALL', label: 'All' },
                  { id: 'expense', label: 'Expenses' },
                  { id: 'refund', label: 'Refunds' },
                  { id: 'uncategorised', label: 'Uncategorised' },
                  { id: 'boundary', label: 'Month-End' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setTypeFilter(tab.id)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    typeFilter === tab.id
                      ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            {filtered.length} / {transactions.length}
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="py-14 px-6 text-center space-y-3">
            <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
              No matching transactions
            </p>
            <div className="flex items-center justify-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setTypeFilter('ALL');
                  onSelectMonth('ALL');
                  onSelectCategory('ALL');
                }}
                className="px-3.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                Clear Filters
              </button>
              <button
                type="button"
                onClick={onResetSample}
                className="px-3.5 py-1.5 text-xs font-medium text-white bg-blue-700 dark:bg-blue-600 rounded-lg hover:bg-blue-800 cursor-pointer"
              >
                Reset Data
              </button>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                  <th className="py-2.5 px-5">Date &amp; Time</th>
                  <th className="py-2.5 px-4">Merchant</th>
                  <th className="py-2.5 px-4">Payment</th>
                  <th className="py-2.5 px-4">Category</th>
                  <th className="py-2.5 px-4 text-right">Amount (₹)</th>
                  <th className="py-2.5 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                {filtered.map((txn) => {
                  const { datePart, timePart } = formatTimestampDisplay(txn.timestamp);
                  const isBoundary = txn.isBoundaryCase || isMonthEndBoundaryTimestamp(txn.timestamp);
                  const isRefund = txn.entryType === 'refund';
                  const signedVal = isRefund ? -txn.amount : txn.amount;

                  return (
                    <tr
                      key={txn.id}
                      className="hover:bg-slate-50/90 dark:hover:bg-slate-800/60 transition-colors"
                    >
                      <td className="py-2.5 px-5 whitespace-nowrap font-mono tabular-nums">
                        <div className="text-slate-900 dark:text-slate-100 font-medium">
                          {datePart}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          {timePart} · {txn.monthKey}
                          {isBoundary && (
                            <span className="text-amber-700 dark:text-amber-400 font-sans font-medium">
                              {' '}
                              · Boundary
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="py-2.5 px-4 max-w-[300px]">
                        <div className="font-medium text-slate-900 dark:text-slate-100 truncate">
                          {txn.merchant}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          {txn.description}
                        </div>
                      </td>

                      <td className="py-2.5 px-4 whitespace-nowrap text-slate-700 dark:text-slate-300">
                        <div>{txn.paymentMode}</div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          {isRefund ? 'Refund' : 'Expense'}
                        </div>
                      </td>

                      <td className="py-2.5 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <select
                            aria-label={`Category for ${txn.merchant}`}
                            value={txn.category}
                            onChange={(e) =>
                              onUpdateCategory(txn.id, e.target.value as ExpenseCategory)
                            }
                            className={`px-2 py-1 text-xs rounded-md border focus:outline-none focus:ring-2 focus:ring-blue-600 ${
                              txn.category === 'Uncategorised'
                                ? 'bg-amber-50 dark:bg-amber-950/60 border-amber-300 dark:border-amber-800 text-amber-900 dark:text-amber-200 font-medium'
                                : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200'
                            }`}
                          >
                            {EXPENSE_CATEGORIES.map((c) => (
                              <option key={c} value={c}>
                                {c}
                              </option>
                            ))}
                          </select>
                          {txn.categorisationSource === 'auto-rule' && (
                            <span className="text-[11px] text-blue-700 dark:text-blue-400 font-medium">
                              Auto
                            </span>
                          )}
                        </div>
                      </td>

                      <td
                        className={`py-2.5 px-4 text-right whitespace-nowrap font-mono tabular-nums font-semibold ${
                          isRefund
                            ? 'text-sky-700 dark:text-sky-400'
                            : 'text-slate-900 dark:text-slate-100'
                        }`}
                      >
                        {formatSignedInr(signedVal)}
                      </td>

                      <td className="py-2.5 px-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onEditTransaction(txn)}
                            className="p-1.5 text-slate-500 dark:text-slate-400 hover:text-blue-700 dark:hover:text-blue-400 rounded-md hover:bg-blue-50 dark:hover:bg-blue-950/60 cursor-pointer"
                            aria-label={`Edit ${txn.merchant}`}
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteTransaction(txn.id)}
                            className="p-1.5 text-slate-500 dark:text-slate-400 hover:text-red-700 dark:hover:text-red-400 rounded-md hover:bg-red-50 dark:hover:bg-red-950/60 cursor-pointer"
                            aria-label={`Delete ${txn.merchant}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
