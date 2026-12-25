import { parseCsv } from '../csv';
import type { Company } from './company';

type CompanyField =
  | 'companyNumber'
  | 'name'
  | 'oldName'
  | 'state'
  | 'status'
  | 'incorporatedOn'
  | 'paidUpCapitalInr';

const FIELD_ALIASES: Record<CompanyField, string[]> = {
  companyNumber: ['company_number', 'cin', 'llpin'],
  name: ['name', 'company_name'],
  oldName: ['old_name', 'former_name', 'previous_name'],
  state: ['state'],
  status: ['status', 'company_status'],
  incorporatedOn: ['incorporated', 'incorporation_date', 'date_of_incorporation'],
  paidUpCapitalInr: ['paid_up_capital_inr', 'paid_up_capital'],
};

const REQUIRED_FIELDS: { field: CompanyField; label: string }[] = [
  { field: 'companyNumber', label: 'company number' },
  { field: 'name', label: 'name' },
  { field: 'state', label: 'state' },
  { field: 'status', label: 'status' },
];

function normalizeHeader(header: string): string {
  return header.trim().toLowerCase().replace(/\s+/g, '_');
}

function columnIndex(headers: string[], field: CompanyField): number {
  for (const alias of FIELD_ALIASES[field]) {
    const index = headers.indexOf(alias);
    if (index !== -1) {
      return index;
    }
  }
  return -1;
}

function parseCapital(value: string): number {
  const cleaned = value.replace(/[₹,\s]/g, '');
  if (cleaned === '') {
    return 0;
  }
  const amount = Number(cleaned);
  if (!Number.isFinite(amount) || amount < 0) {
    return 0;
  }
  return amount;
}

function isRealDate(year: number, month: number, day: number): boolean {
  if (month < 1 || month > 12 || day < 1) {
    return false;
  }
  const leapYear = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  const daysInMonth = [31, leapYear ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return day <= daysInMonth[month - 1];
}

function formatDateParts(year: string, month: string, day: string): string {
  if (!isRealDate(Number(year), Number(month), Number(day))) {
    return '';
  }
  return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
}

function parseDate(value: string): string {
  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (iso !== null) {
    return formatDateParts(iso[1], iso[2], iso[3]);
  }
  const dayFirst = /^(\d{1,2})([-/])(\d{1,2})\2(\d{4})$/.exec(value);
  if (dayFirst !== null) {
    return formatDateParts(dayFirst[4], dayFirst[3], dayFirst[1]);
  }
  return '';
}

export function parseCompaniesCsv(text: string): Company[] {
  const rows = parseCsv(text).filter((row) =>
    row.some((cell) => cell.trim() !== ''),
  );
  const headers = (rows[0] ?? []).map(normalizeHeader);
  const columns = {} as Record<CompanyField, number>;
  for (const field of Object.keys(FIELD_ALIASES) as CompanyField[]) {
    columns[field] = columnIndex(headers, field);
  }
  const missing = REQUIRED_FIELDS.filter(
    ({ field }) => columns[field] === -1,
  ).map(({ label }) => label);
  if (missing.length > 0) {
    const found = headers.length > 0 ? headers.join(', ') : '(none)';
    throw new Error(
      `Missing required column(s): ${missing.join(', ')}. Headers found: ${found}.`,
    );
  }

  function cell(row: string[], field: CompanyField): string {
    const index = columns[field];
    if (index === -1) {
      return '';
    }
    return (row[index] ?? '').trim();
  }

  const companies = rows.slice(1).map((row) => {
    const oldName = cell(row, 'oldName');
    return {
      companyNumber: cell(row, 'companyNumber'),
      name: cell(row, 'name'),
      oldName: oldName === '' ? null : oldName,
      state: cell(row, 'state'),
      status: cell(row, 'status'),
      incorporatedOn: parseDate(cell(row, 'incorporatedOn')),
      paidUpCapitalInr: parseCapital(cell(row, 'paidUpCapitalInr')),
    };
  });
  if (companies.length === 0) {
    throw new Error('No company rows found in the CSV file.');
  }
  return companies;
}

export async function loadCompanies(): Promise<Company[]> {
  let response: Response;
  try {
    response = await fetch(`${import.meta.env.BASE_URL}companies.csv`);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'network error';
    throw new Error(`Failed to load companies.csv: ${message}.`);
  }
  if (!response.ok) {
    throw new Error(`Failed to load companies.csv (HTTP ${response.status}).`);
  }
  return parseCompaniesCsv(await response.text());
}
