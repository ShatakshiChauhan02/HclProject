const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const inrCompactFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

export function formatInr(amount: number, compact = false): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return compact ? inrCompactFormatter.format(safe) : inrFormatter.format(safe);
}

export function formatSignedInr(signedAmount: number): string {
  if (signedAmount < 0) {
    return `-${inrFormatter.format(Math.abs(signedAmount))}`;
  }
  return inrFormatter.format(signedAmount);
}

export function formatMonthLabel(monthKey: string): string {
  const [yearStr, monthStr] = monthKey.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);
  if (!year || !month) return monthKey;
  const date = new Date(year, month - 1, 1);
  return date.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' });
}

export function formatTimestampDisplay(timestamp: string): { datePart: string; timePart: string } {
  const [dateRaw, timeRaw = '00:00:00'] = timestamp.split('T');
  const [y, m, d] = dateRaw.split('-');
  const timePart = timeRaw.slice(0, 5);
  return {
    datePart: `${d}/${m}/${y}`,
    timePart,
  };
}
