import React, { useEffect, useState } from 'react';
import { RotateCcw, X } from 'lucide-react';
import { CATEGORY_COLORS } from '../data/sampleTransactions';
import { CategoryBudget, ExpenseCategory } from '../types/finance';
import { resetDefaultBudgets } from '../utils/analyticsEngine';
import { formatInr } from '../utils/formatters';

interface BudgetModalProps {
  isOpen: boolean;
  budgets: CategoryBudget[];
  onClose: () => void;
  onSave: (updatedBudgets: CategoryBudget[]) => void;
}

export const BudgetModal: React.FC<BudgetModalProps> = ({
  isOpen,
  budgets,
  onClose,
  onSave,
}) => {
  const [drafts, setDrafts] = useState<CategoryBudget[]>(budgets);
  const [warningPct, setWarningPct] = useState<number>(85);

  useEffect(() => {
    if (isOpen) {
      setDrafts(budgets.map((b) => ({ ...b })));
      setWarningPct(budgets[0]?.warningThresholdPct ?? 85);
    }
  }, [isOpen, budgets]);

  if (!isOpen) return null;

  const totalMonthlyBudget = drafts.reduce((sum, b) => sum + (b.monthlyLimitInr || 0), 0);

  const handleAmountChange = (
    category: Exclude<ExpenseCategory, 'Uncategorised'>,
    rawValue: string
  ) => {
    const parsed = rawValue === '' ? 0 : Math.max(0, Number(rawValue));
    if (!Number.isFinite(parsed)) return;
    setDrafts((prev) =>
      prev.map((item) =>
        item.category === category ? { ...item, monthlyLimitInr: parsed } : item
      )
    );
  };

  const handleReset = () => {
    const defaults = resetDefaultBudgets();
    setDrafts(defaults);
    setWarningPct(85);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clampedWarning = Math.min(99, Math.max(50, warningPct));
    onSave(
      drafts.map((d) => ({
        ...d,
        monthlyLimitInr: Math.round(d.monthlyLimitInr * 100) / 100,
        warningThresholdPct: clampedWarning,
      }))
    );
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 dark:bg-black/70 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="budget-modal-title"
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl w-full max-w-lg shadow-lg overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h2
              id="budget-modal-title"
              className="text-base font-semibold text-slate-900 dark:text-slate-100"
            >
              Set Monthly Budgets
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Customize monthly spending limits in INR
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-md cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div className="flex items-center justify-between px-4 py-3 rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
              Total Monthly Budget
            </span>
            <span className="text-base font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-100">
              {formatInr(totalMonthlyBudget)}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[320px] overflow-y-auto pr-1">
            {drafts.map((item) => (
              <div
                key={item.category}
                className="flex flex-col gap-1.5 p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
              >
                <label
                  htmlFor={`budget-${item.category}`}
                  className="text-xs font-medium text-slate-700 dark:text-slate-200 flex items-center gap-2"
                >
                  <span
                    className="w-2.5 h-2.5 rounded-sm shrink-0"
                    style={{ backgroundColor: CATEGORY_COLORS[item.category] }}
                  />
                  {item.category}
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-mono text-slate-400">
                    ₹
                  </span>
                  <input
                    id={`budget-${item.category}`}
                    type="number"
                    min={0}
                    step={100}
                    value={item.monthlyLimitInr}
                    onChange={(e) => handleAmountChange(item.category, e.target.value)}
                    className="w-full pl-7 pr-3 py-1.5 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between gap-4 pt-2 border-t border-slate-100 dark:border-slate-800">
            <label
              htmlFor="warning-threshold"
              className="text-xs font-medium text-slate-600 dark:text-slate-300"
            >
              Warning alert threshold (%)
            </label>
            <input
              id="warning-threshold"
              type="number"
              min={50}
              max={99}
              value={warningPct}
              onChange={(e) => setWarningPct(Number(e.target.value) || 85)}
              className="w-20 px-2.5 py-1.5 text-xs font-mono tabular-nums text-right text-slate-900 dark:text-slate-100 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div className="flex items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Defaults
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-700 rounded-lg cursor-pointer"
              >
                Save Budgets
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
