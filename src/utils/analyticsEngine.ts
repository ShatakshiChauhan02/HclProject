import {
  CATEGORISATION_RULES,
  DEFAULT_CATEGORY_BUDGETS,
  EXPENSE_CATEGORIES,
} from '../data/sampleTransactions';
import {
  BudgetStatus,
  CategoryBudget,
  CategoryBudgetEvaluation,
  EntryType,
  ExpenseCategory,
  MonthlyReconciliationRow,
  PaymentMode,
  SourceBatchMeta,
  Transaction,
} from '../types/finance';
import { formatMonthLabel } from './formatters';

export function deriveMonthKey(timestamp: string): string {
  const match = timestamp.match(/^(\d{4}-\d{2})/);
  return match ? match[1] : '2026-12';
}

export function isMonthEndBoundaryTimestamp(timestamp: string): boolean {
  const match = timestamp.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hour = Number(match[4]);
  const minute = Number(match[5]);

  const lastDayOfMonth = new Date(year, month, 0).getDate();
  const isLastNight = day === lastDayOfMonth && hour === 23 && minute >= 45;
  const isFirstMorning = day === 1 && hour === 0 && minute <= 15;
  return isLastNight || isFirstMorning;
}

export function matchCategoryByKeyword(merchant: string, description: string): ExpenseCategory | null {
  const haystack = `${merchant} ${description}`.toUpperCase();
  for (const rule of CATEGORISATION_RULES) {
    if (rule.keywords.some((kw) => haystack.includes(kw))) {
      return rule.category;
    }
  }
  return null;
}

export function autoCategoriseTransactions(transactions: Transaction[]): {
  updated: Transaction[];
  categorisedCount: number;
  remainingUncategorised: number;
} {
  let categorisedCount = 0;
  let remainingUncategorised = 0;

  const updated = transactions.map((txn) => {
    if (txn.category !== 'Uncategorised') {
      return txn;
    }
    const matched = matchCategoryByKeyword(txn.merchant, txn.description);
    if (matched) {
      categorisedCount += 1;
      return {
        ...txn,
        category: matched,
        categorisationSource: 'auto-rule' as const,
      };
    }
    remainingUncategorised += 1;
    return txn;
  });

  return { updated, categorisedCount, remainingUncategorised };
}

/**
 * Mirrors Oracle PL/SQL FN_CHECK_BUDGET_STATUS / PRC_AUDIT_MONTHLY_BUDGETS:
 * - netSpend > limit => BREACH
 * - netSpend >= limit * (warningPct / 100) => WARNING
 * - else => OK
 */
export function evaluateCategoryBudgets(
  transactions: Transaction[],
  budgets: CategoryBudget[],
  monthKey: string
): CategoryBudgetEvaluation[] {
  const monthTxns =
    monthKey === 'ALL'
      ? transactions
      : transactions.filter((t) => t.monthKey === monthKey);

  const monthMultiplier =
    monthKey === 'ALL'
      ? Math.max(1, new Set(transactions.map((t) => t.monthKey)).size)
      : 1;

  const budgetMap = new Map<ExpenseCategory, CategoryBudget>();
  for (const b of budgets) {
    budgetMap.set(b.category, b);
  }

  return EXPENSE_CATEGORIES.map((category) => {
    const catTxns = monthTxns.filter((t) => t.category === category);
    const grossSpendInr = catTxns
      .filter((t) => t.entryType === 'expense')
      .reduce((sum, t) => sum + t.amount, 0);
    const refundsInr = catTxns
      .filter((t) => t.entryType === 'refund')
      .reduce((sum, t) => sum + t.amount, 0);
    const netSpendInr = grossSpendInr - refundsInr;

    const budgetCfg = budgetMap.get(category);
    const budgetLimitInr = budgetCfg ? budgetCfg.monthlyLimitInr * monthMultiplier : 0;
    const warningPct = budgetCfg ? budgetCfg.warningThresholdPct : 85;

    let status: BudgetStatus = 'OK';
    let utilizationPct = 0;
    let remainingInr = budgetLimitInr - netSpendInr;

    if (category === 'Uncategorised') {
      status = netSpendInr > 0 ? 'WARNING' : 'OK';
      utilizationPct = 0;
      remainingInr = 0;
    } else if (budgetLimitInr > 0) {
      utilizationPct = (netSpendInr / budgetLimitInr) * 100;
      if (netSpendInr > budgetLimitInr) {
        status = 'BREACH';
      } else if (utilizationPct >= warningPct) {
        status = 'WARNING';
      }
    }

    const plsqlAlertMessage =
      category === 'Uncategorised'
        ? netSpendInr > 0
          ? `REVIEW REQUIRED: ${catTxns.length} uncategorised entry(s) totalling ₹${netSpendInr.toFixed(2)}`
          : 'OK: No uncategorised items'
        : status === 'BREACH'
          ? `ORA-20001 BREACH: ${category} exceeded budget by ₹${Math.abs(remainingInr).toFixed(2)} (${utilizationPct.toFixed(1)}%)`
          : status === 'WARNING'
            ? `WARNING: ${category} at ${utilizationPct.toFixed(1)}% of limit (₹${remainingInr.toFixed(2)} left)`
            : `OK: Within budget (${utilizationPct.toFixed(1)}% utilised)`;

    return {
      monthKey,
      category,
      grossSpendInr,
      refundsInr,
      netSpendInr,
      budgetLimitInr,
      utilizationPct,
      remainingInr,
      status,
      plsqlAlertMessage,
    };
  });
}

export function buildMonthlyReconciliation(
  transactions: Transaction[],
  budgets: CategoryBudget[],
  sourceBatch: SourceBatchMeta
): MonthlyReconciliationRow[] {
  const totalMonthlyBudget = budgets.reduce((s, b) => s + b.monthlyLimitInr, 0);
  const monthKeys = Array.from(new Set(transactions.map((t) => t.monthKey))).sort();

  return monthKeys.map((monthKey) => {
    const rows = transactions.filter((t) => t.monthKey === monthKey);
    const expenseRows = rows.filter((t) => t.entryType === 'expense');
    const refundRows = rows.filter((t) => t.entryType === 'refund');
    const uncategorisedCount = rows.filter((t) => t.category === 'Uncategorised').length;
    const boundaryCount = rows.filter((t) => t.isBoundaryCase || isMonthEndBoundaryTimestamp(t.timestamp)).length;

    const grossSpendInr = expenseRows.reduce((s, t) => s + t.amount, 0);
    const refundsInr = refundRows.reduce((s, t) => s + t.amount, 0);
    const netSpendInr = grossSpendInr - refundsInr;

    const expectedSourceNetInr =
      sourceBatch.expectedNetByMonth[monthKey] !== undefined
        ? sourceBatch.expectedNetByMonth[monthKey]
        : netSpendInr;

    const varianceInr = Number((netSpendInr - expectedSourceNetInr).toFixed(2));

    return {
      monthKey,
      monthLabel: formatMonthLabel(monthKey),
      transactionCount: rows.length,
      expenseCount: expenseRows.length,
      refundCount: refundRows.length,
      uncategorisedCount,
      grossSpendInr,
      refundsInr,
      netSpendInr,
      totalBudgetInr: totalMonthlyBudget,
      expectedSourceNetInr,
      varianceInr,
      reconciled: Math.abs(varianceInr) < 0.01,
      boundaryCount,
    };
  });
}

function splitCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function normalizeTimestamp(rawDate: string): string {
  const cleaned = rawDate.trim().replace(' ', 'T');
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/.test(cleaned)) {
    return cleaned.length === 16 ? `${cleaned}:00` : cleaned;
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(cleaned)) {
    return `${cleaned}T12:00:00`;
  }
  // Support DD-MM-YYYY or DD/MM/YYYY with optional HH:MM
  const dmy = cleaned.match(/^(\d{2})[-/](\d{2})[-/](\d{4})(?:[T ](\d{2}:\d{2})(?::(\d{2}))?)?$/);
  if (dmy) {
    const time = dmy[4] ? `${dmy[4]}:${dmy[5] || '00'}` : '12:00:00';
    return `${dmy[3]}-${dmy[2]}-${dmy[1]}T${time}`;
  }
  return cleaned;
}

function normalizeCategory(raw: string): ExpenseCategory {
  const candidate = raw.trim().toLowerCase();
  if (!candidate) return 'Uncategorised';
  const found = EXPENSE_CATEGORIES.find((c) => c.toLowerCase() === candidate);
  return found ?? 'Uncategorised';
}

function normalizePaymentMode(raw: string): PaymentMode {
  const val = raw.trim().toLowerCase();
  if (val.includes('credit')) return 'Credit Card';
  if (val.includes('debit')) return 'Debit Card';
  if (val.includes('net')) return 'NetBanking';
  if (val.includes('cash')) return 'Cash';
  return 'UPI';
}

export function parseExpenseCsv(
  csvText: string,
  fileName: string
): {
  transactions: Transaction[];
  batchMeta: SourceBatchMeta;
  errors: string[];
} {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (lines.length < 2) {
    return {
      transactions: [],
      batchMeta: {
        batchId: `CSV-${Date.now()}`,
        label: fileName,
        importedAt: new Date().toISOString().slice(0, 19),
        expectedNetByMonth: {},
      },
      errors: ['CSV must include a header row and at least one transaction row.'],
    };
  }

  const headers = splitCsvLine(lines[0]).map((h) => h.toLowerCase().replace(/[^a-z0-9_]/g, ''));
  const col = (names: string[]) => headers.findIndex((h) => names.some((n) => h === n || h.includes(n)));

  const idxDate = col(['timestamp', 'date', 'txndate']);
  const idxMerchant = col(['merchant', 'payee', 'vendor', 'title']);
  const idxDesc = col(['description', 'narration', 'notes', 'memo']);
  const idxAmount = col(['amount', 'amt', 'inr', 'value']);
  const idxType = col(['entrytype', 'type', 'txntype', 'flag']);
  const idxCategory = col(['category', 'cat']);
  const idxMode = col(['paymentmode', 'mode', 'method', 'channel']);
  const idxId = col(['id', 'txnid']);

  if (idxDate === -1 || idxAmount === -1 || (idxMerchant === -1 && idxDesc === -1)) {
    return {
      transactions: [],
      batchMeta: {
        batchId: `CSV-${Date.now()}`,
        label: fileName,
        importedAt: new Date().toISOString().slice(0, 19),
        expectedNetByMonth: {},
      },
      errors: ['Missing required CSV columns. Expected at minimum: timestamp/date, merchant, and amount.'],
    };
  }

  const batchId = `CSV-${Date.now()}`;
  const transactions: Transaction[] = [];
  const errors: string[] = [];
  const expectedNetByMonth: Record<string, number> = {};

  for (let i = 1; i < lines.length; i++) {
    const cells = splitCsvLine(lines[i]);
    const rawDate = cells[idxDate] || '';
    const rawAmount = (cells[idxAmount] || '').replace(/[₹,\s]/g, '');
    const numericAmount = Number(rawAmount);

    if (!rawDate || !Number.isFinite(numericAmount) || numericAmount === 0) {
      errors.push(`Row ${i + 1}: invalid date or amount ("${cells[idxAmount] || ''}").`);
      continue;
    }

    const timestamp = normalizeTimestamp(rawDate);
    if (!/^\d{4}-\d{2}-\d{2}/.test(timestamp)) {
      errors.push(`Row ${i + 1}: unrecognised date format ("${rawDate}").`);
      continue;
    }

    const rawType = idxType >= 0 ? (cells[idxType] || '').toLowerCase() : '';
    const isRefund = numericAmount < 0 || rawType.includes('refund') || rawType.includes('credit');
    const entryType: EntryType = isRefund ? 'refund' : 'expense';
    const amount = Math.abs(numericAmount);
    const merchant = idxMerchant >= 0 && cells[idxMerchant] ? cells[idxMerchant] : cells[idxDesc] || 'UNKNOWN MERCHANT';
    const description = idxDesc >= 0 ? cells[idxDesc] || '' : '';
    const category = idxCategory >= 0 ? normalizeCategory(cells[idxCategory] || '') : 'Uncategorised';
    const monthKey = deriveMonthKey(timestamp);

    const signed = entryType === 'refund' ? -amount : amount;
    expectedNetByMonth[monthKey] = Number(((expectedNetByMonth[monthKey] || 0) + signed).toFixed(2));

    transactions.push({
      id: idxId >= 0 && cells[idxId] ? cells[idxId] : `IMP-${i.toString().padStart(3, '0')}`,
      timestamp,
      monthKey,
      merchant,
      description,
      paymentMode: idxMode >= 0 ? normalizePaymentMode(cells[idxMode] || '') : 'UPI',
      amount,
      entryType,
      category,
      categorisationSource: category === 'Uncategorised' ? 'raw-import' : 'manual',
      isBoundaryCase: isMonthEndBoundaryTimestamp(timestamp),
      sourceBatchId: batchId,
    });
  }

  return {
    transactions,
    batchMeta: {
      batchId,
      label: fileName,
      importedAt: new Date().toISOString().slice(0, 19),
      expectedNetByMonth,
    },
    errors,
  };
}

export function exportTransactionsToCsv(transactions: Transaction[]): string {
  const header = [
    'id',
    'timestamp',
    'month_key',
    'merchant',
    'description',
    'payment_mode',
    'entry_type',
    'signed_amount_inr',
    'category',
    'categorisation_source',
  ].join(',');

  const escapeCell = (value: string) => {
    if (value.includes(',') || value.includes('"') || value.includes('\n')) {
      return `"${value.replace(/"/g, '""')}"`;
    }
    return value;
  };

  const rows = transactions.map((t) => {
    const signed = t.entryType === 'refund' ? -t.amount : t.amount;
    return [
      escapeCell(t.id),
      escapeCell(t.timestamp),
      escapeCell(t.monthKey),
      escapeCell(t.merchant),
      escapeCell(t.description),
      escapeCell(t.paymentMode),
      escapeCell(t.entryType),
      signed.toFixed(2),
      escapeCell(t.category),
      escapeCell(t.categorisationSource),
    ].join(',');
  });

  return [header, ...rows].join('\n');
}

export function resetDefaultBudgets(): CategoryBudget[] {
  return DEFAULT_CATEGORY_BUDGETS.map((b) => ({ ...b }));
}
