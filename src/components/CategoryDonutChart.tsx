import React, { useState } from 'react';
import { CATEGORY_COLORS } from '../data/sampleTransactions';
import { CategoryBudgetEvaluation, ExpenseCategory } from '../types/finance';
import { formatInr } from '../utils/formatters';

interface CategoryDonutChartProps {
  evaluations: CategoryBudgetEvaluation[];
  selectedCategory: ExpenseCategory | 'ALL';
  onSelectCategory: (category: ExpenseCategory | 'ALL') => void;
}

export const CategoryDonutChart: React.FC<CategoryDonutChartProps> = ({
  evaluations,
  selectedCategory,
  onSelectCategory,
}) => {
  const [hoveredCategory, setHoveredCategory] = useState<ExpenseCategory | null>(null);

  const positiveRows = evaluations
    .filter((e) => e.netSpendInr > 0)
    .sort((a, b) => b.netSpendInr - a.netSpendInr);

  const totalNet = positiveRows.reduce((sum, r) => sum + r.netSpendInr, 0);

  const size = 220;
  const center = size / 2;
  const radius = 80;
  const strokeWidth = 28;
  const circumference = 2 * Math.PI * radius;

  let cumulativeOffset = 0;
  const segments = positiveRows.map((row) => {
    const fraction = totalNet > 0 ? row.netSpendInr / totalNet : 0;
    const dashLength = fraction * circumference;
    const segment = {
      ...row,
      fraction,
      dashArray: `${dashLength} ${circumference - dashLength}`,
      dashOffset: -cumulativeOffset,
      color: CATEGORY_COLORS[row.category],
    };
    cumulativeOffset += dashLength;
    return segment;
  });

  const activeItem =
    segments.find((s) => s.category === hoveredCategory) ||
    segments.find((s) => s.category === selectedCategory) ||
    null;

  if (positiveRows.length === 0) {
    return (
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col justify-between">
        <div>
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Category Breakdown
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Net spend by category</p>
        </div>
        <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">
          No expenses match the selected filter.
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col justify-between">
      <div className="flex items-start justify-between gap-4 mb-4">
        <div>
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Category Breakdown
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Click a slice to filter transactions
          </p>
        </div>
        {selectedCategory !== 'ALL' && (
          <button
            type="button"
            onClick={() => onSelectCategory('ALL')}
            className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Clear filter
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-[220px_1fr] gap-6 items-center">
        <div className="relative mx-auto w-[220px] h-[220px] flex items-center justify-center">
          <svg
            viewBox={`0 0 ${size} ${size}`}
            className="w-full h-full -rotate-90"
            role="img"
            aria-label="Category expense distribution donut chart"
          >
            <circle
              cx={center}
              cy={center}
              r={radius}
              fill="none"
              className="stroke-slate-100 dark:stroke-slate-800"
              strokeWidth={strokeWidth}
            />
            {segments.map((seg) => {
              const isSelected = selectedCategory === seg.category;
              const isDimmed =
                (selectedCategory !== 'ALL' && !isSelected) ||
                (hoveredCategory !== null && hoveredCategory !== seg.category);

              return (
                <circle
                  key={seg.category}
                  cx={center}
                  cy={center}
                  r={radius}
                  fill="none"
                  stroke={seg.color}
                  strokeWidth={
                    isSelected || hoveredCategory === seg.category ? strokeWidth + 4 : strokeWidth
                  }
                  strokeDasharray={seg.dashArray}
                  strokeDashoffset={seg.dashOffset}
                  className="transition-opacity duration-150 cursor-pointer"
                  style={{ opacity: isDimmed ? 0.35 : 1 }}
                  onMouseEnter={() => setHoveredCategory(seg.category)}
                  onMouseLeave={() => setHoveredCategory(null)}
                  onClick={() =>
                    onSelectCategory(selectedCategory === seg.category ? 'ALL' : seg.category)
                  }
                />
              );
            })}
          </svg>

          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none px-4 text-center">
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate max-w-[120px]">
              {activeItem ? activeItem.category : 'Total Net'}
            </span>
            <span className="text-base font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-100 mt-0.5">
              {formatInr(activeItem ? activeItem.netSpendInr : totalNet, true)}
            </span>
            {activeItem && (
              <span className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                {(activeItem.fraction * 100).toFixed(1)}%
              </span>
            )}
          </div>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-[240px] overflow-y-auto pr-1">
          {segments.map((seg) => {
            const isSelected = selectedCategory === seg.category;
            return (
              <button
                key={seg.category}
                type="button"
                onMouseEnter={() => setHoveredCategory(seg.category)}
                onMouseLeave={() => setHoveredCategory(null)}
                onClick={() =>
                  onSelectCategory(selectedCategory === seg.category ? 'ALL' : seg.category)
                }
                className={`w-full flex items-center justify-between gap-3 py-2 px-2 rounded-md text-left transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-blue-50/80 dark:bg-blue-950/60'
                    : 'hover:bg-slate-50 dark:hover:bg-slate-800/60'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className="w-2.5 h-2.5 rounded-sm shrink-0"
                    style={{ backgroundColor: seg.color }}
                  />
                  <span className="text-xs font-medium text-slate-800 dark:text-slate-200 truncate">
                    {seg.category}
                  </span>
                </div>
                <div className="flex items-center gap-3 shrink-0 font-mono tabular-nums text-xs">
                  <span className="text-slate-500 dark:text-slate-400 w-11 text-right">
                    {(seg.fraction * 100).toFixed(1)}%
                  </span>
                  <span className="font-medium text-slate-900 dark:text-slate-100 w-22 text-right">
                    {formatInr(seg.netSpendInr, true)}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
