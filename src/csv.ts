import type { Company } from './data/company';

const HEADER =
  'company_number,name,old_name,state,status,incorporated,paid_up_capital_inr';

function escapeField(value: string): string {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function buildCsv(companies: Company[]): string {
  const rows = companies.map((company) =>
    [
      company.companyNumber,
      company.name,
      company.oldName ?? '',
      company.state,
      company.status,
      company.incorporatedOn,
      String(company.paidUpCapitalInr),
    ]
      .map(escapeField)
      .join(','),
  );
  return [HEADER, ...rows].join('\n') + '\n';
}
