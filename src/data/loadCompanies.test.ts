import { describe, expect, it } from 'vitest';
import { parseCompaniesCsv } from './loadCompanies';

const HEADER =
  'company_number,name,old_name,state,status,incorporated,paid_up_capital_inr';

describe('parseCompaniesCsv', () => {
  it('parses a quoted name containing a comma and an escaped quote', () => {
    const text = `${HEADER}\nU000001,"Acme, ""Best"" Limited",,Delhi,Active,2020-01-15,100000\n`;
    const companies = parseCompaniesCsv(text);
    expect(companies).toHaveLength(1);
    expect(companies[0].name).toBe('Acme, "Best" Limited');
  });

  it('handles CRLF, a UTF-8 BOM and a blank line at the end', () => {
    const text = `\uFEFF${HEADER}\r\nU000001,Acme Limited,,Delhi,Active,2020-01-15,100000\r\n\r\n`;
    const companies = parseCompaniesCsv(text);
    expect(companies).toHaveLength(1);
    expect(companies[0].companyNumber).toBe('U000001');
    expect(companies[0].name).toBe('Acme Limited');
  });

  it('maps header aliases cin, company_name and former_name', () => {
    const text =
      'cin,company_name,former_name,state,company_status,incorporation_date,paid_up_capital\n' +
      'U000001,Acme Limited,Acme Old,Delhi,Active,2020-01-15,100000\n';
    const companies = parseCompaniesCsv(text);
    expect(companies[0].companyNumber).toBe('U000001');
    expect(companies[0].name).toBe('Acme Limited');
    expect(companies[0].oldName).toBe('Acme Old');
    expect(companies[0].status).toBe('Active');
    expect(companies[0].incorporatedOn).toBe('2020-01-15');
    expect(companies[0].paidUpCapitalInr).toBe(100000);
  });

  it('throws naming the missing required column and the headers found', () => {
    const text = 'company_number,name,status\nU000001,Acme Limited,Active\n';
    expect(() => parseCompaniesCsv(text)).toThrow(/state/);
    expect(() => parseCompaniesCsv(text)).toThrow(/company_number, name, status/);
  });

  it('parses capital with Indian commas and treats empty capital as 0', () => {
    const text =
      `${HEADER}\n` +
      'U000001,Acme Limited,,Delhi,Active,2020-01-15,"1,00,000"\n' +
      'U000002,Beta Limited,,Delhi,Active,2020-01-15,\n' +
      'U000003,Gamma Limited,,Delhi,Active,2020-01-15,"₹ 2,50,000"\n';
    const companies = parseCompaniesCsv(text);
    expect(companies[0].paidUpCapitalInr).toBe(100000);
    expect(companies[1].paidUpCapitalInr).toBe(0);
    expect(companies[2].paidUpCapitalInr).toBe(250000);
  });

  it('converts DD-MM-YYYY and DD/MM/YYYY dates to YYYY-MM-DD', () => {
    const text =
      `${HEADER}\n` +
      'U000001,Acme Limited,,Delhi,Active,15-01-2020,100000\n' +
      'U000002,Beta Limited,,Delhi,Active,03/08/2019,100000\n' +
      'U000003,Gamma Limited,,Delhi,Active,31-02-2020,100000\n';
    const companies = parseCompaniesCsv(text);
    expect(companies[0].incorporatedOn).toBe('2020-01-15');
    expect(companies[1].incorporatedOn).toBe('2019-08-03');
    expect(companies[2].incorporatedOn).toBe('');
  });

  it('stores an empty old name as null and trims fields', () => {
    const text = `${HEADER}\n U000001 , Acme Limited , , Delhi , Active ,2020-01-15,100000\n`;
    const companies = parseCompaniesCsv(text);
    expect(companies[0].companyNumber).toBe('U000001');
    expect(companies[0].name).toBe('Acme Limited');
    expect(companies[0].oldName).toBeNull();
    expect(companies[0].state).toBe('Delhi');
  });

  it('defaults absent optional columns and skips blank rows', () => {
    const text =
      'company_number,name,state,status\n' +
      'U000001,Acme Limited,Delhi,Active\n' +
      '\n' +
      'U000002,Beta Limited,Goa,Active\n';
    const companies = parseCompaniesCsv(text);
    expect(companies).toHaveLength(2);
    expect(companies[0].oldName).toBeNull();
    expect(companies[0].incorporatedOn).toBe('');
    expect(companies[0].paidUpCapitalInr).toBe(0);
  });

  it('throws when there are no company rows', () => {
    expect(() => parseCompaniesCsv(`${HEADER}\n`)).toThrow(/No company rows/);
  });
});
