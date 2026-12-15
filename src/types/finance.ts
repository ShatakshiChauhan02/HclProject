export type ExpenseCategory =
  | 'Housing'
  | 'Groceries'
  | 'Dining'
  | 'Transport'
  | 'Utilities'
  | 'Shopping'
  | 'Healthcare'
  | 'Entertainment'
  | 'Uncategorised';

export type PaymentMode = 'UPI' | 'Debit Card' | 'Credit Card' | 'NetBanking' | 'Cash';

export type EntryType = 'expense' | 'refund';

export type BudgetStatus = 'OK' | 'WARNING' | 'BREACH';

export interface Transaction {
  id: string;
  /** Local ISO timestamp without timezone shift, e.g. "2026-10-31T23:55:00" */
  timestamp: string;
  /** Strict YYYY-MM bucket derived from local timestamp */
  monthKey: string;
  merchant: string;
  description: string;
  paymentMode: PaymentMode;
  /** Positive magnitude in INR; signed impact depends on entryType */
  amount: number;
  entryType: EntryType;
  category: ExpenseCategory;
  categorisationSource: 'manual' | 'auto-rule' | 'raw-import';
  isBoundaryCase?: boolean;
  sourceBatchId: string;
}

export interface CategoryBudget {
  category: Exclude<ExpenseCategory, 'Uncategorised'>;
  monthlyLimitInr: number;
  warningThresholdPct: number;
}

export interface CategorisationRule {
  category: Exclude<ExpenseCategory, 'Uncategorised'>;
  keywords: string[];
}

export interface MonthlyReconciliationRow {
  monthKey: string;
  monthLabel: string;
  transactionCount: number;
  expenseCount: number;
  refundCount: number;
  uncategorisedCount: number;
  grossSpendInr: number;
  refundsInr: number;
  netSpendInr: number;
  totalBudgetInr: number;
  expectedSourceNetInr: number | null;
  varianceInr: number;
  reconciled: boolean;
  boundaryCount: number;
}

export interface CategoryBudgetEvaluation {
  monthKey: string;
  category: ExpenseCategory;
  grossSpendInr: number;
  refundsInr: number;
  netSpendInr: number;
  budgetLimitInr: number;
  utilizationPct: number;
  remainingInr: number;
  status: BudgetStatus;
  plsqlAlertMessage: string;
}

export interface SourceBatchMeta {
  batchId: string;
  label: string;
  importedAt: string;
  expectedNetByMonth: Record<string, number>;
}
