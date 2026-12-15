import React, { useState } from 'react';
import { AlertTriangle, CheckCircle2, RotateCcw } from 'lucide-react';
import { CategoryBudget, ExpenseCategory, MonthlyReconciliationRow, SourceBatchMeta, Transaction } from '../types/finance';
import { evaluateCategoryBudgets, isMonthEndBoundaryTimestamp } from '../utils/analyticsEngine';
import { formatInr, formatMonthLabel, formatSignedInr, formatTimestampDisplay } from '../utils/formatters';

interface ReconciliationViewProps {
  transactions: Transaction[];
  budgets: CategoryBudget[];
  monthlyRows: MonthlyReconciliationRow[];
  sourceBatch: SourceBatchMeta;
  onUpdateBudget: (category: Exclude<ExpenseCategory, 'Uncategorised'>, limitInr: number) => void;
  onResetBudgets: () => void;
}

export const ReconciliationView: React.FC<ReconciliationViewProps> = ({
  transactions,
  budgets,
  monthlyRows,
  sourceBatch,
  onUpdateBudget,
  onResetBudgets,
}) => {
  const [auditMonth, setAuditMonth] = useState<string>(
    monthlyRows[monthlyRows.length - 1]?.monthKey || '2026-12'
  );

  const boundaryTxns = transactions
    .filter((t) => t.isBoundaryCase || isMonthEndBoundaryTimestamp(t.timestamp))
    .sort((a, b) => a.timestamp.localeCompare(b.timestamp));

  const auditEvaluations = evaluateCategoryBudgets(transactions, budgets, auditMonth);

  const totalGross = monthlyRows.reduce((s, r) => s + r.grossSpendInr, 0);
  const totalRefunds = monthlyRows.reduce((s, r) => s + r.refundsInr, 0);
  const totalNet = monthlyRows.reduce((s, r) => s + r.netSpendInr, 0);
  const totalExpected = monthlyRows.reduce((s, r) => s + (r.expectedSourceNetInr ?? r.netSpendInr), 0);
  const totalVariance = Number((totalNet - totalExpected).toFixed(2));

  return (
    <div className="space-y-6">
      {/* 1. Monthly Reconciliation Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Monthly Reconciliation
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {sourceBatch.label}
            </p>
          </div>
          <div className="text-xs font-medium text-emerald-700 dark:text-emerald-400 inline-flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4" />
            Variance: <span className="font-mono tabular-nums">{formatInr(totalVariance)}</span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                <th className="py-2.5 px-6">Month</th>
                <th className="py-2.5 px-4 text-right">Txns</th>
                <th className="py-2.5 px-4 text-right">Gross</th>
                <th className="py-2.5 px-4 text-right">Refunds</th>
                <th className="py-2.5 px-4 text-right">Ledger Net</th>
                <th className="py-2.5 px-4 text-right">Source Net</th>
                <th className="py-2.5 px-4 text-right">Variance</th>
                <th className="py-2.5 px-6">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {monthlyRows.map((row) => (
                <tr key={row.monthKey} className="hover:bg-slate-50 dark:hover:bg-slate-800/60">
                  <td className="py-3 px-6 font-medium text-slate-900 dark:text-slate-100">
                    {row.monthLabel}{' '}
                    <span className="text-slate-400 dark:text-slate-500 font-mono font-normal">
                      ({row.monthKey})
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                    {row.transactionCount}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                    {formatInr(row.grossSpendInr)}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-sky-700 dark:text-sky-400">
                    -{formatInr(row.refundsInr)}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                    {formatInr(row.netSpendInr)}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                    {formatInr(row.expectedSourceNetInr ?? row.netSpendInr)}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-900 dark:text-slate-100">
                    {formatInr(row.varianceInr)}
                  </td>
                  <td className="py-3 px-6">
                    {row.reconciled ? (
                      <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 font-medium">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Matched
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 text-amber-700 dark:text-amber-400 font-medium">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        Modified
                      </span>
                    )}
                  </td>
                </tr>
              ))}
              <tr className="bg-slate-50/80 dark:bg-slate-800/60 font-semibold text-xs border-t border-slate-200 dark:border-slate-700">
                <td className="py-3 px-6 text-slate-900 dark:text-slate-100">Total</td>
                <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-900 dark:text-slate-100">
                  {transactions.length}
                </td>
                <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-900 dark:text-slate-100">
                  {formatInr(totalGross)}
                </td>
                <td className="py-3 px-4 text-right font-mono tabular-nums text-sky-700 dark:text-sky-400">
                  -{formatInr(totalRefunds)}
                </td>
                <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-900 dark:text-slate-100">
                  {formatInr(totalNet)}
                </td>
                <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-900 dark:text-slate-100">
                  {formatInr(totalExpected)}
                </td>
                <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-900 dark:text-slate-100">
                  {formatInr(totalVariance)}
                </td>
                <td className="py-3 px-6 text-emerald-700 dark:text-emerald-400">
                  {Math.abs(totalVariance) < 0.01 ? 'Reconciled' : 'Delta'}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* 2. Month-End Boundary Dates */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Month-End Boundary Entries
          </h3>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                <th className="py-2.5 px-6">ID</th>
                <th className="py-2.5 px-4">Timestamp</th>
                <th className="py-2.5 px-4">Month Bucket</th>
                <th className="py-2.5 px-4">Merchant</th>
                <th className="py-2.5 px-4">Category</th>
                <th className="py-2.5 px-6 text-right">Amount (₹)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {boundaryTxns.map((txn) => {
                const { datePart, timePart } = formatTimestampDisplay(txn.timestamp);
                const signed = txn.entryType === 'refund' ? -txn.amount : txn.amount;
                return (
                  <tr key={txn.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/60">
                    <td className="py-2.5 px-6 font-mono text-slate-700 dark:text-slate-300">
                      {txn.id}
                    </td>
                    <td className="py-2.5 px-4 font-mono tabular-nums text-slate-900 dark:text-slate-100 font-medium">
                      {datePart} {timePart}
                    </td>
                    <td className="py-2.5 px-4 font-mono text-blue-700 dark:text-blue-400 font-semibold">
                      {txn.monthKey}
                    </td>
                    <td className="py-2.5 px-4 text-slate-900 dark:text-slate-100 font-medium">
                      {txn.merchant}
                    </td>
                    <td className="py-2.5 px-4 text-slate-700 dark:text-slate-300">
                      {txn.category}
                    </td>
                    <td className="py-2.5 px-6 text-right font-mono tabular-nums font-medium text-slate-900 dark:text-slate-100">
                      {formatSignedInr(signed)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* 3. Manual Category Budget Limits */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Category Budget Limits
          </h3>

          <div className="flex items-center gap-3">
            <select
              aria-label="Audit month"
              value={auditMonth}
              onChange={(e) => setAuditMonth(e.target.value)}
              className="px-3 py-1.5 text-xs font-medium text-slate-800 dark:text-slate-100 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
            >
              {monthlyRows.map((r) => (
                <option key={r.monthKey} value={r.monthKey}>
                  {formatMonthLabel(r.monthKey)}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={onResetBudgets}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                <th className="py-2.5 px-6">Category</th>
                <th className="py-2.5 px-4 text-right">Monthly Limit (₹)</th>
                <th className="py-2.5 px-4 text-right">{formatMonthLabel(auditMonth)} Net</th>
                <th className="py-2.5 px-4 text-right">Usage</th>
                <th className="py-2.5 px-6">Check Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {budgets.map((budget) => {
                const evalRow = auditEvaluations.find((e) => e.category === budget.category);
                if (!evalRow) return null;

                return (
                  <tr key={budget.category} className="hover:bg-slate-50 dark:hover:bg-slate-800/60">
                    <td className="py-2.5 px-6 font-medium text-slate-900 dark:text-slate-100">
                      {budget.category}
                    </td>
                    <td className="py-2.5 px-4 text-right">
                      <input
                        type="number"
                        min={0}
                        step={100}
                        aria-label={`Monthly budget for ${budget.category}`}
                        value={budget.monthlyLimitInr}
                        onChange={(e) => {
                          const val = Number(e.target.value);
                          if (Number.isFinite(val) && val >= 0) {
                            onUpdateBudget(budget.category, val);
                          }
                        }}
                        className="w-28 px-2.5 py-1 text-right text-xs font-mono tabular-nums text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-md bg-white dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums font-medium text-slate-900 dark:text-slate-100">
                      {formatInr(evalRow.netSpendInr)}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                      {evalRow.utilizationPct.toFixed(1)}%
                    </td>
                    <td className="py-2.5 px-6">
                      <span
                        className={`font-medium ${
                          evalRow.status === 'BREACH'
                            ? 'text-red-700 dark:text-red-400'
                            : evalRow.status === 'WARNING'
                              ? 'text-amber-700 dark:text-amber-400'
                              : 'text-emerald-700 dark:text-emerald-400'
                        }`}
                      >
                        {evalRow.status}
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
