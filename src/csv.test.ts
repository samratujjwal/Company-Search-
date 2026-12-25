import { describe, expect, it } from 'vitest';
import { buildCsv } from './csv';
import type { Company } from './data/company';

const company: Company = {
  companyNumber: 'U01100MH2016PTC000001',
  name: 'Aaranya Agro Private Limited',
  oldName: 'Aaranya Farms Pvt Ltd',
  state: 'Maharashtra',
  status: 'Active',
  incorporatedOn: '2016-04-12',
  paidUpCapitalInr: 1000000,
};

describe('buildCsv', () => {
  it('writes the exact header and raw values', () => {
    const lines = buildCsv([company]).split('\n');
    expect(lines[0]).toBe(
      'company_number,name,old_name,state,status,incorporated,paid_up_capital_inr',
    );
    expect(lines[1]).toBe(
      'U01100MH2016PTC000001,Aaranya Agro Private Limited,Aaranya Farms Pvt Ltd,Maharashtra,Active,2016-04-12,1000000',
    );
  });

  it('quotes a name containing a comma and a quote, doubling the quote', () => {
    const tricky: Company = { ...company, name: 'Acme, "Best" Limited' };
    const lines = buildCsv([tricky]).split('\n');
    expect(lines[1]).toBe(
      'U01100MH2016PTC000001,"Acme, ""Best"" Limited",Aaranya Farms Pvt Ltd,Maharashtra,Active,2016-04-12,1000000',
    );
  });

  it('writes an empty field for a missing old name', () => {
    const noOldName: Company = { ...company, oldName: null };
    const lines = buildCsv([noOldName]).split('\n');
    expect(lines[1]).toBe(
      'U01100MH2016PTC000001,Aaranya Agro Private Limited,,Maharashtra,Active,2016-04-12,1000000',
    );
  });

  it('quotes a field containing a newline', () => {
    const multiline: Company = { ...company, name: 'Acme\nLimited' };
    expect(buildCsv([multiline])).toContain('"Acme\nLimited"');
  });

  it('writes only the header for no companies', () => {
    expect(buildCsv([])).toBe(
      'company_number,name,old_name,state,status,incorporated,paid_up_capital_inr\n',
    );
  });
});
