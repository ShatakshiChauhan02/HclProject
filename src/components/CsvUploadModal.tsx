import React, { useRef, useState } from 'react';
import { Download, Upload, X } from 'lucide-react';
import rawSampleCsv from '../../python/sample_expenses_raw.csv?raw';
import { SourceBatchMeta, Transaction } from '../types/finance';
import { parseExpenseCsv } from '../utils/analyticsEngine';
import { formatInr } from '../utils/formatters';

interface CsvUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImport: (transactions: Transaction[], batchMeta: SourceBatchMeta, mode: 'replace' | 'append') => void;
}

export const CsvUploadModal: React.FC<CsvUploadModalProps> = ({ isOpen, onClose, onImport }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importMode, setImportMode] = useState<'replace' | 'append'>('replace');
  const [previewResult, setPreviewResult] = useState<ReturnType<typeof parseExpenseCsv> | null>(null);
  const [fileName, setFileName] = useState<string>('');

  if (!isOpen) return null;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setFileName(file.name);
    setPreviewResult(parseExpenseCsv(text, file.name));
  };

  const handleDownloadSample = () => {
    const blob = new Blob([rawSampleCsv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'sample_expenses_raw.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleConfirm = () => {
    if (!previewResult || previewResult.transactions.length === 0) return;
    onImport(previewResult.transactions, previewResult.batchMeta, importMode);
    setPreviewResult(null);
    setFileName('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 dark:bg-black/70 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="csv-modal-title"
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl w-full max-w-xl shadow-lg overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <h2
            id="csv-modal-title"
            className="text-base font-semibold text-slate-900 dark:text-slate-100"
          >
            Import Expense CSV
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

        <div className="p-6 space-y-4">
          <div className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            Columns: <span className="font-mono text-slate-800 dark:text-slate-200">timestamp</span>,{' '}
            <span className="font-mono text-slate-800 dark:text-slate-200">merchant</span>,{' '}
            <span className="font-mono text-slate-800 dark:text-slate-200">amount_inr</span> (optional:{' '}
            <span className="font-mono text-slate-800 dark:text-slate-200">entry_type</span>,{' '}
            <span className="font-mono text-slate-800 dark:text-slate-200">category</span>).
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex rounded-lg bg-slate-100 dark:bg-slate-800 p-1">
              <button
                type="button"
                onClick={() => setImportMode('replace')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                  importMode === 'replace'
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Replace Data
              </button>
              <button
                type="button"
                onClick={() => setImportMode('append')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                  importMode === 'append'
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Append Rows
              </button>
            </div>

            <button
              type="button"
              onClick={handleDownloadSample}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Sample CSV template
            </button>
          </div>

          <div
            onClick={() => fileInputRef.current?.click()}
            className="border border-dashed border-slate-300 dark:border-slate-700 hover:border-blue-500 dark:hover:border-blue-400 rounded-xl p-6 text-center cursor-pointer transition-colors bg-slate-50/70 dark:bg-slate-800/40"
          >
            <Upload className="w-6 h-6 text-slate-400 mx-auto mb-2" />
            <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
              {fileName ? fileName : 'Select a CSV file'}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Processed locally in your browser
            </p>
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,text/csv"
              onChange={handleFileChange}
              className="hidden"
            />
          </div>

          {previewResult && (
            <div className="border border-slate-200 dark:border-slate-700 rounded-lg p-4 space-y-2 bg-slate-50 dark:bg-slate-800/60">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-900 dark:text-slate-100">
                  {previewResult.transactions.length} valid row(s)
                </span>
                <span className="font-mono tabular-nums text-slate-700 dark:text-slate-300">
                  Net:{' '}
                  {formatInr(
                    Object.values(previewResult.batchMeta.expectedNetByMonth).reduce(
                      (a, b) => a + b,
                      0
                    )
                  )}
                </span>
              </div>
              {previewResult.errors.length > 0 && (
                <div className="text-xs text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-900 rounded p-2 max-h-24 overflow-y-auto">
                  {previewResult.errors.map((err, i) => (
                    <div key={i}>{err}</div>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={!previewResult || previewResult.transactions.length === 0}
              onClick={handleConfirm}
              className="px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-700 disabled:opacity-40 rounded-lg cursor-pointer"
            >
              Import
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
