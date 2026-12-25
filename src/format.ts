const MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

function trimDecimals(value: number): string {
  return Number(value.toFixed(2)).toString();
}

export function formatCapital(amountInr: number): string {
  if (!Number.isFinite(amountInr) || amountInr <= 0) return '—';
  if (amountInr >= 10000000) return `₹${trimDecimals(amountInr / 10000000)} crore`;
  if (amountInr >= 100000) return `₹${trimDecimals(amountInr / 100000)} lakh`;
  return `₹${amountInr.toLocaleString('en-IN')}`;
}

export function formatDate(isoDate: string): string {
  const parts = isoDate.split('-');
  if (parts.length !== 3) return '—';
  const year = Number(parts[0]);
  const month = Number(parts[1]);
  const day = Number(parts[2]);
  if (
    !Number.isInteger(year) ||
    !Number.isInteger(month) ||
    !Number.isInteger(day) ||
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > 31
  ) {
    return '—';
  }
  return `${day} ${MONTH_NAMES[month - 1]} ${year}`;
}
