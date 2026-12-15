import React, { useState } from 'react';
import { MonthlyReconciliationRow } from '../types/finance';
import { formatInr } from '../utils/formatters';

interface MonthlySpendTrendChartProps {
  monthlyRows: MonthlyReconciliationRow[];
  selectedMonth: string;
  onSelectMonth: (monthKey: string) => void;
}

export const MonthlySpendTrendChart: React.FC<MonthlySpendTrendChartProps> = ({
  monthlyRows,
  selectedMonth,
  onSelectMonth,
}) => {
  const [hoveredMonth, setHoveredMonth] = useState<string | null>(null);

  if (monthlyRows.length === 0) {
    return (
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
        <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          Monthly Spend Trend
        </h3>
        <p className="text-sm text-slate-500 dark:text-slate-400 py-12 text-center">
          No monthly data available.
        </p>
      </div>
    );
  }

  const width = 560;
  const height = 240;
  const padLeft = 64;
  const padRight = 24;
  const padTop = 24;
  const padBottom = 38;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const maxBudget = Math.max(...monthlyRows.map((r) => r.totalBudgetInr), 1);
  const maxSpend = Math.max(...monthlyRows.map((r) => Math.max(r.grossSpendInr, r.netSpendInr)), 1);
  const yMax = (Math.ceil((Math.max(maxBudget, maxSpend) * 1.12) / 5000) * 5000) || 10000;

  const xForIndex = (idx: number) => {
    if (monthlyRows.length === 1) return padLeft + plotW / 2;
    return padLeft + (idx / (monthlyRows.length - 1)) * plotW;
  };

  const yForValue = (val: number) => padTop + plotH - (val / yMax) * plotH;

  const netPoints = monthlyRows.map((r, i) => ({
    x: xForIndex(i),
    y: yForValue(r.netSpendInr),
    row: r,
  }));

  const grossPoints = monthlyRows.map((r, i) => ({
    x: xForIndex(i),
    y: yForValue(r.grossSpendInr),
    row: r,
  }));

  const netLinePath = netPoints.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
  const grossLinePath = grossPoints.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');

  const areaPath =
    netPoints.length > 1
      ? `${netLinePath} L ${netPoints[netPoints.length - 1].x} ${padTop + plotH} L ${netPoints[0].x} ${padTop + plotH} Z`
      : '';

  const budgetRefValue = monthlyRows[monthlyRows.length - 1]?.totalBudgetInr || 0;
  const budgetY = yForValue(budgetRefValue);

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => Math.round(yMax * t));

  const activeRow =
    monthlyRows.find((r) => r.monthKey === hoveredMonth) ||
    monthlyRows.find((r) => r.monthKey === selectedMonth) ||
    monthlyRows[monthlyRows.length - 1];

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col justify-between">
      <div className="flex flex-wrap items-start justify-between gap-4 mb-3">
        <div>
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Monthly Spend Trend
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Net spend vs. monthly budget ({formatInr(budgetRefValue, true)})
          </p>
        </div>

        {activeRow && (
          <div className="text-right font-mono tabular-nums text-xs">
            <div className="font-medium text-slate-900 dark:text-slate-100">
              {activeRow.monthLabel}: {formatInr(activeRow.netSpendInr, true)} net
            </div>
            <div className="text-slate-500 dark:text-slate-400">
              Gross {formatInr(activeRow.grossSpendInr, true)} · Refunds{' '}
              {formatInr(activeRow.refundsInr, true)}
            </div>
          </div>
        )}
      </div>

      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto min-w-[360px]"
          role="img"
          aria-label="Monthly spend trend line chart"
        >
          {yTicks.map((tick) => {
            const y = yForValue(tick);
            return (
              <g key={tick}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  className="stroke-slate-200 dark:stroke-slate-800"
                  strokeWidth="1"
                />
                <text
                  x={padLeft - 8}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-slate-400 dark:fill-slate-500 text-[10px] font-mono"
                >
                  ₹{Math.round(tick / 1000)}k
                </text>
              </g>
            );
          })}

          {budgetRefValue > 0 && (
            <g>
              <line
                x1={padLeft}
                y1={budgetY}
                x2={width - padRight}
                y2={budgetY}
                stroke="#D97706"
                strokeWidth="1.5"
                strokeDasharray="5 4"
              />
              <text
                x={width - padRight}
                y={budgetY - 6}
                textAnchor="end"
                className="fill-amber-700 dark:fill-amber-400 text-[10px] font-medium"
              >
                Budget {formatInr(budgetRefValue, true)}
              </text>
            </g>
          )}

          {areaPath && (
            <path d={areaPath} className="fill-blue-700/10 dark:fill-blue-500/15" />
          )}

          {grossPoints.length > 1 && (
            <path
              d={grossLinePath}
              fill="none"
              className="stroke-slate-400 dark:stroke-slate-500"
              strokeWidth="1.75"
              strokeDasharray="3 3"
            />
          )}

          {netPoints.length > 1 && (
            <path
              d={netLinePath}
              fill="none"
              className="stroke-blue-700 dark:stroke-blue-400"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {netPoints.map((pt) => {
            const isSelected = selectedMonth === pt.row.monthKey;
            const isHovered = hoveredMonth === pt.row.monthKey;
            const overBudget = pt.row.netSpendInr > pt.row.totalBudgetInr;

            return (
              <g
                key={pt.row.monthKey}
                className="cursor-pointer"
                onMouseEnter={() => setHoveredMonth(pt.row.monthKey)}
                onMouseLeave={() => setHoveredMonth(null)}
                onClick={() =>
                  onSelectMonth(selectedMonth === pt.row.monthKey ? 'ALL' : pt.row.monthKey)
                }
              >
                <rect
                  x={pt.x - 24}
                  y={padTop}
                  width={48}
                  height={plotH + 28}
                  fill="transparent"
                />

                {(isSelected || isHovered) && (
                  <line
                    x1={pt.x}
                    y1={padTop}
                    x2={pt.x}
                    y2={padTop + plotH}
                    className="stroke-slate-300 dark:stroke-slate-700"
                    strokeWidth="1"
                  />
                )}

                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={isSelected || isHovered ? 6 : 4.5}
                  fill={overBudget ? '#DC2626' : '#2563EB'}
                  className="stroke-white dark:stroke-slate-900"
                  strokeWidth="2"
                />

                <text
                  x={pt.x}
                  y={height - 12}
                  textAnchor="middle"
                  className={`text-[11px] font-medium ${
                    isSelected
                      ? 'fill-blue-700 dark:fill-blue-400 font-semibold'
                      : 'fill-slate-600 dark:fill-slate-400'
                  }`}
                >
                  {pt.row.monthLabel}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <div className="flex flex-wrap items-center gap-6 pt-3 mt-1 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400">
        <span className="inline-flex items-center gap-2">
          <span className="w-3 h-0.5 bg-blue-700 dark:bg-blue-400 inline-block" />
          Net Spend
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="w-3 h-0.5 border-t-2 border-dashed border-slate-400 dark:border-slate-500 inline-block" />
          Gross Spend
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="w-3 h-0.5 border-t-2 border-dashed border-amber-600 dark:border-amber-400 inline-block" />
          Monthly Budget
        </span>
      </div>
    </div>
  );
};
