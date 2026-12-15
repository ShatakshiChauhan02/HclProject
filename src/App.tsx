import React, { useEffect, useMemo, useState } from 'react';
import {
  FileCode2,
  LayoutDashboard,
  ListOrdered,
  Menu,
  Moon,
  Plus,
  RotateCcw,
  Scale,
  SlidersHorizontal,
  Sun,
  Upload,
  X,
} from 'lucide-react';
import { BudgetModal } from './components/BudgetModal';
import { CsvUploadModal } from './components/CsvUploadModal';
import { DeliverablesView } from './components/DeliverablesView';
import { LedgerView } from './components/LedgerView';
import { EntryFilterMode, OverviewView } from './components/OverviewView';
import { ReconciliationView } from './components/ReconciliationView';
import { TransactionModal } from './components/TransactionModal';
import {
  DEFAULT_CATEGORY_BUDGETS,
  DEFAULT_SOURCE_BATCH,
  SAMPLE_TRANSACTIONS,
} from './data/sampleTransactions';
import {
  CategoryBudget,
  ExpenseCategory,
  SourceBatchMeta,
  Transaction,
} from './types/finance';
import {
  autoCategoriseTransactions,
  buildMonthlyReconciliation,
  resetDefaultBudgets,
} from './utils/analyticsEngine';

type ActiveTab = 'overview' | 'ledger' | 'reconciliation' | 'deliverables';
type ThemeMode = 'light' | 'dark';

const STORAGE_KEYS = {
  transactions: 'rupeeledger_txns_v1',
  budgets: 'rupeeledger_budgets_v1',
  batch: 'rupeeledger_batch_v1',
  theme: 'budget_tracker_theme_v1',
};

function loadFromStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function loadInitialTheme(): ThemeMode {
  try {
    return localStorage.getItem(STORAGE_KEYS.theme) === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [theme, setTheme] = useState<ThemeMode>(loadInitialTheme);

  const [transactions, setTransactions] = useState<Transaction[]>(() =>
    loadFromStorage(STORAGE_KEYS.transactions, SAMPLE_TRANSACTIONS)
  );
  const [budgets, setBudgets] = useState<CategoryBudget[]>(() =>
    loadFromStorage(STORAGE_KEYS.budgets, DEFAULT_CATEGORY_BUDGETS)
  );
  const [sourceBatch, setSourceBatch] = useState<SourceBatchMeta>(() =>
    loadFromStorage(STORAGE_KEYS.batch, DEFAULT_SOURCE_BATCH)
  );

  const [selectedMonth, setSelectedMonth] = useState<string>('ALL');
  const [selectedCategory, setSelectedCategory] = useState<ExpenseCategory | 'ALL'>('ALL');
  const [entryFilter, setEntryFilter] = useState<EntryFilterMode>('ALL');

  const [txnModalOpen, setTxnModalOpen] = useState(false);
  const [editingTxn, setEditingTxn] = useState<Transaction | null>(null);
  const [csvModalOpen, setCsvModalOpen] = useState(false);
  const [budgetModalOpen, setBudgetModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(STORAGE_KEYS.theme, theme);
    } catch {
      // Ignore storage errors
    }
  }, [theme]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.transactions, JSON.stringify(transactions));
    } catch {
      // Ignore quota errors
    }
  }, [transactions]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.budgets, JSON.stringify(budgets));
    } catch {
      // Ignore quota errors
    }
  }, [budgets]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.batch, JSON.stringify(sourceBatch));
    } catch {
      // Ignore quota errors
    }
  }, [sourceBatch]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3600);
  };

  const monthlyRows = useMemo(
    () => buildMonthlyReconciliation(transactions, budgets, sourceBatch),
    [transactions, budgets, sourceBatch]
  );

  const uncategorisedCount = useMemo(
    () => transactions.filter((t) => t.category === 'Uncategorised').length,
    [transactions]
  );

  const handleAutoCategorise = () => {
    const result = autoCategoriseTransactions(transactions);
    setTransactions(result.updated);
    if (result.categorisedCount > 0) {
      showToast(
        `Categorised ${result.categorisedCount} entries. ${result.remainingUncategorised} left for review.`
      );
    } else {
      showToast('No keyword matches found for remaining entries.');
    }
  };

  const handleUpdateCategory = (txnId: string, newCategory: ExpenseCategory) => {
    setTransactions((prev) =>
      prev.map((t) =>
        t.id === txnId
          ? { ...t, category: newCategory, categorisationSource: 'manual' }
          : t
      )
    );
    showToast(`Updated category to ${newCategory}.`);
  };

  const handleSaveTransaction = (txn: Transaction) => {
    setTransactions((prev) => {
      const exists = prev.some((p) => p.id === txn.id);
      if (exists) {
        return prev.map((p) => (p.id === txn.id ? txn : p));
      }
      return [txn, ...prev];
    });
    showToast(editingTxn ? `Updated ${txn.merchant}.` : `Added ${txn.merchant}.`);
    setEditingTxn(null);
  };

  const handleDeleteTransaction = (txnId: string) => {
    setTransactions((prev) => prev.filter((t) => t.id !== txnId));
    showToast('Entry removed.');
  };

  const handleCsvImport = (
    importedTxns: Transaction[],
    batchMeta: SourceBatchMeta,
    mode: 'replace' | 'append'
  ) => {
    if (mode === 'replace') {
      setTransactions(importedTxns);
      setSourceBatch(batchMeta);
      setSelectedMonth('ALL');
      setSelectedCategory('ALL');
      showToast(`Imported ${importedTxns.length} entries.`);
    } else {
      setTransactions((prev) => [...importedTxns, ...prev]);
      setSourceBatch((prev) => {
        const merged = { ...prev.expectedNetByMonth };
        for (const [k, v] of Object.entries(batchMeta.expectedNetByMonth)) {
          merged[k] = Number(((merged[k] || 0) + v).toFixed(2));
        }
        return {
          ...prev,
          label: `${prev.label} + ${batchMeta.label}`,
          expectedNetByMonth: merged,
        };
      });
      showToast(`Appended ${importedTxns.length} entries.`);
    }
  };

  const handleUpdateBudget = (
    category: Exclude<ExpenseCategory, 'Uncategorised'>,
    limitInr: number
  ) => {
    setBudgets((prev) =>
      prev.map((b) => (b.category === category ? { ...b, monthlyLimitInr: limitInr } : b))
    );
  };

  const handleSaveBudgets = (updated: CategoryBudget[]) => {
    setBudgets(updated);
    showToast('Monthly budgets saved.');
  };

  const handleResetBudgets = () => {
    setBudgets(resetDefaultBudgets());
    showToast('Budgets reset to defaults.');
  };

  const handleResetSampleDataset = () => {
    setTransactions(SAMPLE_TRANSACTIONS);
    setBudgets(resetDefaultBudgets());
    setSourceBatch(DEFAULT_SOURCE_BATCH);
    setSelectedMonth('ALL');
    setSelectedCategory('ALL');
    setEntryFilter('ALL');
    showToast('Sample data restored.');
  };

  const navItems: { id: ActiveTab; label: string; icon: React.ReactNode; count?: number }[] = [
    { id: 'overview', label: 'Dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
    {
      id: 'ledger',
      label: 'Transactions',
      icon: <ListOrdered className="w-4 h-4" />,
      count: uncategorisedCount > 0 ? uncategorisedCount : undefined,
    },
    { id: 'reconciliation', label: 'Reconciliation', icon: <Scale className="w-4 h-4" /> },
    { id: 'deliverables', label: 'Analytics Docs', icon: <FileCode2 className="w-4 h-4" /> },
  ];

  const sectionTitleMap: Record<ActiveTab, string> = {
    overview: 'Dashboard',
    ledger: 'Transactions',
    reconciliation: 'Reconciliation',
    deliverables: 'Analytics Docs',
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex transition-colors duration-150">
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/50 dark:bg-black/70 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Left Sidebar Navigation */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-[240px] bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex flex-col justify-between transition-transform duration-150 lg:static lg:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div>
          <div className="h-16 px-6 flex items-center justify-between border-b border-slate-200 dark:border-slate-800">
            <span className="text-base font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap">
              Budget Tracker
            </span>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="lg:hidden p-1 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
              aria-label="Close menu"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <nav className="p-4 space-y-1">
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    isActive
                      ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  <span className="inline-flex items-center gap-2.5">
                    {item.icon}
                    {item.label}
                  </span>
                  {item.count !== undefined && (
                    <span className="text-xs font-mono tabular-nums text-amber-700 dark:text-amber-400 font-semibold">
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-slate-200 dark:border-slate-800 space-y-2">
          <button
            type="button"
            onClick={() => setBudgetModalOpen(true)}
            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            Set Budget Limits
          </button>

          <button
            type="button"
            onClick={handleResetSampleDataset}
            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Sample Data
          </button>
        </div>
      </aside>

      {/* Main Content Workspace */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 sm:px-8 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="Open menu"
            >
              <Menu className="w-4 h-4" />
            </button>
            <h1 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100 truncate">
              {sectionTitleMap[activeTab]}
            </h1>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              aria-label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
            >
              {theme === 'light' ? (
                <>
                  <Moon className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Dark</span>
                </>
              ) : (
                <>
                  <Sun className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Light</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setCsvModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Upload CSV</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setEditingTxn(null);
                setTxnModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Entry
            </button>
          </div>
        </header>

        {toastMessage && (
          <div className="mx-4 sm:mx-8 mt-4 px-4 py-2.5 bg-slate-900 dark:bg-slate-800 text-white text-xs rounded-lg border border-slate-800 dark:border-slate-700 flex items-center justify-between gap-4">
            <span>{toastMessage}</span>
            <button
              type="button"
              onClick={() => setToastMessage(null)}
              className="text-slate-400 hover:text-white cursor-pointer"
              aria-label="Dismiss notification"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        <main className="flex-1 p-4 sm:p-8 max-w-[1400px] w-full mx-auto">
          {activeTab === 'overview' && (
            <OverviewView
              transactions={transactions}
              budgets={budgets}
              monthlyRows={monthlyRows}
              selectedMonth={selectedMonth}
              selectedCategory={selectedCategory}
              entryFilter={entryFilter}
              onSelectMonth={setSelectedMonth}
              onSelectCategory={setSelectedCategory}
              onChangeEntryFilter={setEntryFilter}
              onAutoCategorise={handleAutoCategorise}
              onOpenBudgetModal={() => setBudgetModalOpen(true)}
              onOpenLedgerForCategory={(cat) => {
                setSelectedCategory(cat);
                setActiveTab('ledger');
              }}
            />
          )}

          {activeTab === 'ledger' && (
            <LedgerView
              transactions={transactions}
              selectedMonth={selectedMonth}
              selectedCategory={selectedCategory}
              onSelectMonth={setSelectedMonth}
              onSelectCategory={setSelectedCategory}
              onUpdateCategory={handleUpdateCategory}
              onEditTransaction={(txn) => {
                setEditingTxn(txn);
                setTxnModalOpen(true);
              }}
              onDeleteTransaction={handleDeleteTransaction}
              onAutoCategorise={handleAutoCategorise}
              onOpenNewModal={() => {
                setEditingTxn(null);
                setTxnModalOpen(true);
              }}
              onResetSample={handleResetSampleDataset}
            />
          )}

          {activeTab === 'reconciliation' && (
            <ReconciliationView
              transactions={transactions}
              budgets={budgets}
              monthlyRows={monthlyRows}
              sourceBatch={sourceBatch}
              onUpdateBudget={handleUpdateBudget}
              onResetBudgets={handleResetBudgets}
            />
          )}

          {activeTab === 'deliverables' && <DeliverablesView />}
        </main>
      </div>

      <TransactionModal
        isOpen={txnModalOpen}
        editingTransaction={editingTxn}
        onClose={() => {
          setTxnModalOpen(false);
          setEditingTxn(null);
        }}
        onSave={handleSaveTransaction}
      />

      <CsvUploadModal
        isOpen={csvModalOpen}
        onClose={() => setCsvModalOpen(false)}
        onImport={handleCsvImport}
      />

      <BudgetModal
        isOpen={budgetModalOpen}
        budgets={budgets}
        onClose={() => setBudgetModalOpen(false)}
        onSave={handleSaveBudgets}
      />
    </div>
  );
}
