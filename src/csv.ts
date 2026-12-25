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

export function parseCsv(text: string): string[][] {
  const source = text.startsWith('\uFEFF') ? text.slice(1) : text;
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;
  let fieldStarted = false;

  function endField() {
    row.push(field);
    field = '';
    fieldStarted = false;
  }

  function endRow() {
    endField();
    rows.push(row);
    row = [];
  }

  for (let i = 0; i < source.length; i++) {
    const char = source[i];
    if (inQuotes) {
      if (char === '"') {
        if (source[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += char;
      }
    } else if (char === '"' && !fieldStarted) {
      inQuotes = true;
      fieldStarted = true;
    } else if (char === ',') {
      endField();
    } else if (char === '\n' || char === '\r') {
      if (char === '\r' && source[i + 1] === '\n') {
        i++;
      }
      endRow();
    } else {
      field += char;
      fieldStarted = true;
    }
  }
  if (fieldStarted || field !== '' || row.length > 0) {
    endRow();
  }
  return rows;
}
