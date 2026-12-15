import React, { useState } from 'react';
import { Check, Copy, Download } from 'lucide-react';
import pythonScript from '../../python/categorise_expenses.py?raw';
import sampleCsv from '../../python/sample_expenses_raw.csv?raw';
import oracleDdlSql from '../../sql/01_oracle_ddl_star_schema.sql?raw';
import oracleLoadSql from '../../sql/02_oracle_load_and_views.sql?raw';
import oraclePlsqlSql from '../../sql/03_plsql_budget_breach_check.sql?raw';

interface ScriptItem {
  id: string;
  label: string;
  fileName: string;
  category: 'Python & Data' | 'Oracle SQL & PL/SQL';
  mimeType: string;
  content: string;
}

const SCRIPTS: ScriptItem[] = [
  {
    id: 'python-script',
    label: 'Python Categorisation Script',
    fileName: 'python/categorise_expenses.py',
    category: 'Python & Data',
    mimeType: 'text/x-python',
    content: pythonScript,
  },
  {
    id: 'sample-csv',
    label: 'Sample Raw CSV (INR)',
    fileName: 'python/sample_expenses_raw.csv',
    category: 'Python & Data',
    mimeType: 'text/csv',
    content: sampleCsv,
  },
  {
    id: 'oracle-ddl',
    label: 'Oracle Star Schema DDL',
    fileName: 'sql/01_oracle_ddl_star_schema.sql',
    category: 'Oracle SQL & PL/SQL',
    mimeType: 'application/sql',
    content: oracleDdlSql,
  },
  {
    id: 'oracle-views',
    label: 'Oracle Data Load & BI Views',
    fileName: 'sql/02_oracle_load_and_views.sql',
    category: 'Oracle SQL & PL/SQL',
    mimeType: 'application/sql',
    content: oracleLoadSql,
  },
  {
    id: 'oracle-plsql',
    label: 'PL/SQL Budget Breach Check',
    fileName: 'sql/03_plsql_budget_breach_check.sql',
    category: 'Oracle SQL & PL/SQL',
    mimeType: 'application/sql',
    content: oraclePlsqlSql,
  },
];

export const DeliverablesView: React.FC = () => {
  const [activeId, setActiveId] = useState<string>(SCRIPTS[0].id);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const activeItem = SCRIPTS.find((d) => d.id === activeId) || SCRIPTS[0];

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activeItem.content);
      setCopiedId(activeItem.id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Clipboard blocked fallback
    }
  };

  const handleDownload = () => {
    const blob = new Blob([activeItem.content], { type: `${activeItem.mimeType};charset=utf-8;` });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = activeItem.fileName.split('/').pop() || 'script.txt';
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[280px_1fr] gap-6 items-start">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 space-y-1">
        <div className="px-3 py-2 text-xs font-semibold text-slate-900 dark:text-slate-100 border-b border-slate-100 dark:border-slate-800 mb-1">
          Python &amp; SQL Scripts
        </div>
        {SCRIPTS.map((item) => {
          const isActive = item.id === activeItem.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveId(item.id)}
              className={`w-full text-left px-3 py-2 rounded-lg transition-colors cursor-pointer ${
                isActive
                  ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300 font-medium'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60'
              }`}
            >
              <div className="text-xs truncate">{item.label}</div>
              <div className="text-[11px] font-mono text-slate-400 dark:text-slate-500 truncate mt-0.5">
                {item.fileName}
              </div>
            </button>
          );
        })}
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {activeItem.label}
            </h3>
            <p className="text-xs font-mono text-slate-500 dark:text-slate-400 mt-0.5">
              {activeItem.fileName} · {activeItem.category}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded-lg cursor-pointer"
            >
              {copiedId === activeItem.id ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  Copy
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-700 rounded-lg cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Download
            </button>
          </div>
        </div>

        <div className="p-6 bg-slate-50/50 dark:bg-slate-950/40 overflow-x-auto max-h-[620px]">
          <pre className="text-xs font-mono text-slate-800 dark:text-slate-200 leading-relaxed whitespace-pre-wrap break-words">
            {activeItem.content}
          </pre>
        </div>
      </div>
    </div>
  );
};
