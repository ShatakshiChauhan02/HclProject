import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { EXPENSE_CATEGORIES } from '../data/sampleTransactions';
import { EntryType, ExpenseCategory, PaymentMode, Transaction } from '../types/finance';
import {
  deriveMonthKey,
  isMonthEndBoundaryTimestamp,
  matchCategoryByKeyword,
} from '../utils/analyticsEngine';

interface TransactionModalProps {
  isOpen: boolean;
  editingTransaction: Transaction | null;
  onClose: () => void;
  onSave: (txn: Transaction) => void;
}

const PAYMENT_MODES: PaymentMode[] = ['UPI', 'Credit Card', 'Debit Card', 'NetBanking', 'Cash'];

export const TransactionModal: React.FC<TransactionModalProps> = ({
  isOpen,
  editingTransaction,
  onClose,
  onSave,
}) => {
  const [timestamp, setTimestamp] = useState('2026-12-15T12:00');
  const [merchant, setMerchant] = useState('');
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [entryType, setEntryType] = useState<EntryType>('expense');
  const [paymentMode, setPaymentMode] = useState<PaymentMode>('UPI');
  const [category, setCategory] = useState<ExpenseCategory>('Uncategorised');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (editingTransaction) {
      setTimestamp(editingTransaction.timestamp.slice(0, 16));
      setMerchant(editingTransaction.merchant);
      setDescription(editingTransaction.description);
      setAmount(editingTransaction.amount.toString());
      setEntryType(editingTransaction.entryType);
      setPaymentMode(editingTransaction.paymentMode);
      setCategory(editingTransaction.category);
    } else {
      setTimestamp('2026-12-15T18:30');
      setMerchant('');
      setDescription('');
      setAmount('');
      setEntryType('expense');
      setPaymentMode('UPI');
      setCategory('Uncategorised');
    }
    setError(null);
  }, [editingTransaction, isOpen]);

  if (!isOpen) return null;

  const suggestedCategory = matchCategoryByKeyword(merchant, description);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = Number(amount);
    if (!merchant.trim()) {
      setError('Merchant name is required.');
      return;
    }
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setError('Enter a valid positive amount.');
      return;
    }
    if (!timestamp) {
      setError('Date and time are required.');
      return;
    }

    const fullTimestamp = timestamp.length === 16 ? `${timestamp}:00` : timestamp;
    const monthKey = deriveMonthKey(fullTimestamp);

    const txn: Transaction = {
      id: editingTransaction ? editingTransaction.id : `TXN-${Date.now().toString().slice(-6)}`,
      timestamp: fullTimestamp,
      monthKey,
      merchant: merchant.trim(),
      description: description.trim() || `${entryType === 'refund' ? 'Refund' : 'Expense'} entry`,
      paymentMode,
      amount: Number(numericAmount.toFixed(2)),
      entryType,
      category,
      categorisationSource: category === 'Uncategorised' ? 'raw-import' : 'manual',
      isBoundaryCase: isMonthEndBoundaryTimestamp(fullTimestamp),
      sourceBatchId: editingTransaction ? editingTransaction.sourceBatchId : 'MANUAL-UI',
    };

    onSave(txn);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 dark:bg-black/70 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="txn-modal-title"
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl w-full max-w-lg shadow-lg overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <h2
            id="txn-modal-title"
            className="text-base font-semibold text-slate-900 dark:text-slate-100"
          >
            {editingTransaction ? 'Edit Entry' : 'Add Expense or Refund'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-md cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="text-xs text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-900 rounded-lg px-3 py-2">
              {error}
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Entry Type
              </label>
              <div className="flex rounded-lg bg-slate-100 dark:bg-slate-800 p-1">
                {(['expense', 'refund'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setEntryType(t)}
                    className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                      entryType === t
                        ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    {t === 'expense' ? 'Expense' : 'Refund'}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label
                htmlFor="txn-amount"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                Amount (₹)
              </label>
              <input
                id="txn-amount"
                type="number"
                step="0.01"
                min="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="1450.00"
                className="w-full px-3 py-2 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="txn-timestamp"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                Date &amp; Time
              </label>
              <input
                id="txn-timestamp"
                type="datetime-local"
                value={timestamp}
                onChange={(e) => setTimestamp(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                required
              />
            </div>

            <div>
              <label
                htmlFor="txn-mode"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                Payment Mode
              </label>
              <select
                id="txn-mode"
                value={paymentMode}
                onChange={(e) => setPaymentMode(e.target.value as PaymentMode)}
                className="w-full px-3 py-2 text-sm text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                {PAYMENT_MODES.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="txn-merchant"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
            >
              Merchant
            </label>
            <input
              id="txn-merchant"
              type="text"
              value={merchant}
              onChange={(e) => setMerchant(e.target.value)}
              placeholder="ZEPTO NOW, SWIGGY, AMAZON REFUND"
              className="w-full px-3 py-2 text-sm text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              required
            />
          </div>

          <div>
            <label
              htmlFor="txn-desc"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
            >
              Notes
            </label>
            <input
              id="txn-desc"
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Optional description"
              className="w-full px-3 py-2 text-sm text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label
                htmlFor="txn-cat"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300"
              >
                Category
              </label>
              {suggestedCategory && suggestedCategory !== category && (
                <button
                  type="button"
                  onClick={() => setCategory(suggestedCategory)}
                  className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline cursor-pointer"
                >
                  Suggest: {suggestedCategory}
                </button>
              )}
            </div>
            <select
              id="txn-cat"
              value={category}
              onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
              className="w-full px-3 py-2 text-sm text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              {EXPENSE_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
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
              {editingTransaction ? 'Save Changes' : 'Add Entry'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
