import { describe, expect, it } from 'vitest';
import { dummyCompanies } from '../data/dummyCompanies';
import { normalizeText } from './normalize';
import { searchCompanies } from './searchCompanies';

function names(query: string): string[] {
  return searchCompanies(dummyCompanies, query).results.map((result) => result.company.name);
}

describe('normalizeText', () => {
  it('expands abbreviations and ampersand, removes punctuation', () => {
    expect(normalizeText('  Pvt. & Ltd. ')).toBe('private and limited');
  });
});

describe('searchCompanies', () => {
  it('puts the exact full name first, near-twin below', () => {
    const { results, suggestions } = searchCompanies(
      dummyCompanies,
      'Kaveri Solar Private Limited',
    );
    expect(results[0].company.name).toBe('Kaveri Solar Private Limited');
    expect(results[0].matchedOn).toBe('name');
    expect(names('Kaveri Solar Private Limited')).toContain(
      'Kaveri Solar Energy Private Limited',
    );
    expect(results[0].score).toBeGreaterThan(results[1].score);
    expect(suggestions).toEqual([]);
  });

  it('finds a company by its old name', () => {
    const { results } = searchCompanies(dummyCompanies, 'aaranya farms');
    expect(results[0].company.name).toBe('Aaranya Agro Private Limited');
    expect(results[0].matchedOn).toBe('oldName');
  });

  it('treats Pvt Ltd as Private Limited', () => {
    const { results } = searchCompanies(dummyCompanies, 'Aaranya Agro Pvt Ltd');
    expect(results[0].company.name).toBe('Aaranya Agro Private Limited');
    expect(results[0].matchedOn).toBe('name');
  });

  it('finds Aaranya companies despite a typo', () => {
    expect(names('aranya agro').sort()).toEqual([
      'Aaranya Agro Limited',
      'Aaranya Agro Private Limited',
      'Aaranya Agrotech Private Limited',
    ]);
  });

  it('finds both Kaveri companies despite a typo', () => {
    expect(names('kaveri soler').sort()).toEqual([
      'Kaveri Solar Energy Private Limited',
      'Kaveri Solar Private Limited',
    ]);
  });

  it('finds Bluepeak Logistics by its old name', () => {
    const { results } = searchCompanies(dummyCompanies, 'bluepeak transport');
    expect(results[0].company.name).toBe('Bluepeak Logistics LLP');
    expect(results[0].matchedOn).toBe('oldName');
  });

  it('finds a company by a partial company number', () => {
    const { results } = searchCompanies(dummyCompanies, 'U63000DL');
    expect(results[0].company.companyNumber).toBe('U63000DL2020LLP000004');
    expect(results[0].matchedOn).toBe('companyNumber');
  });

  it('finds a company by exact number ignoring case and hyphens', () => {
    const { results } = searchCompanies(dummyCompanies, 'u63000-dl2020llp000004');
    expect(results[0].company.name).toBe('Bluepeak Logistics LLP');
    expect(results[0].matchedOn).toBe('companyNumber');
  });

  it('finds companies by the first two or three characters of the number', () => {
    const { results } = searchCompanies(dummyCompanies, 'U6');
    expect(results.map((result) => result.company.companyNumber).sort()).toEqual([
      'U63000DL2020LLP000004',
      'U63000HR2018PTC000005',
    ]);
    expect(results.every((result) => result.matchedOn === 'companyNumber')).toBe(true);
    expect(names('U63').sort()).toEqual([
      'Bluepeak Logistics LLP',
      'Bluepeak Logistix Private Limited',
    ]);
  });

  it('does not match a two-character query inside a number away from the start', () => {
    const { results } = searchCompanies(dummyCompanies, '16');
    expect(results.filter((result) => result.matchedOn === 'companyNumber')).toEqual([]);
  });

  it('ranks a number prefix above a number containing the query', () => {
    const synthetic = [
      {
        companyNumber: 'XXU01100AA2000PTC000002',
        name: 'Contains Example Limited',
        oldName: null,
        state: 'Delhi',
        status: 'Active',
        incorporatedOn: '2000-01-01',
        paidUpCapitalInr: 100000,
      },
      {
        companyNumber: 'U01100AA2000PTC000001',
        name: 'Prefix Example Limited',
        oldName: null,
        state: 'Delhi',
        status: 'Active',
        incorporatedOn: '2000-01-01',
        paidUpCapitalInr: 100000,
      },
    ];
    const { results } = searchCompanies(synthetic, 'U011');
    expect(results.map((result) => result.company.name)).toEqual([
      'Prefix Example Limited',
      'Contains Example Limited',
    ]);
    expect(results.every((result) => result.matchedOn === 'companyNumber')).toBe(true);
    expect(results[0].score).toBeGreaterThan(results[1].score);
  });

  it('never matches a number for a single character', () => {
    const { results } = searchCompanies(dummyCompanies, 'U');
    expect(results.length).toBeGreaterThan(0);
    expect(results.every((result) => result.matchedOn !== 'companyNumber')).toBe(true);
  });

  it('never matches a number for a query with spaces', () => {
    const { results } = searchCompanies(dummyCompanies, 'aaranya 2016');
    expect(results.every((result) => result.matchedOn !== 'companyNumber')).toBe(true);
  });

  it('finds a company by merged words', () => {
    expect(names('bluepeaklogistics')).toEqual(['Bluepeak Logistics LLP']);
  });

  it('returns all companies sorted by name for an empty query', () => {
    const { results, suggestions } = searchCompanies(dummyCompanies, '');
    expect(results).toHaveLength(8);
    expect(results.map((result) => result.company.name)).toEqual([
      'Aaranya Agro Limited',
      'Aaranya Agro Private Limited',
      'Aaranya Agrotech Private Limited',
      'Bluepeak Logistics LLP',
      'Bluepeak Logistix Private Limited',
      'Himalayan Food Processing Industries Limited',
      'Kaveri Solar Energy Private Limited',
      'Kaveri Solar Private Limited',
    ]);
    expect(results.every((result) => result.score === 0 && result.matchedOn === null)).toBe(true);
    expect(suggestions).toEqual([]);
  });

  it('returns no results and no suggestions for gibberish', () => {
    const { results, suggestions } = searchCompanies(dummyCompanies, 'zzzzqq');
    expect(results).toEqual([]);
    expect(suggestions).toEqual([]);
  });

  it('suggests close companies when one query word matches nothing', () => {
    const { results, suggestions } = searchCompanies(
      dummyCompanies,
      'kaveri banana',
    );
    expect(results).toEqual([]);
    expect(
      suggestions.map((suggestion) => suggestion.company.name).sort(),
    ).toEqual([
      'Kaveri Solar Energy Private Limited',
      'Kaveri Solar Private Limited',
    ]);
  });

  it('ignores extra spaces, capitals and punctuation', () => {
    const plain = searchCompanies(dummyCompanies, 'Aaranya Agro Pvt Ltd').results;
    const messy = searchCompanies(dummyCompanies, '  AARANYA,   Agro!! Pvt. Ltd. ').results;
    expect(messy).toEqual(plain);
  });

  it('does not mutate the input order', () => {
    const input = [...dummyCompanies].reverse();
    const before = input.map((company) => company.companyNumber);
    searchCompanies(input, '');
    searchCompanies(input, 'aaranya');
    expect(input.map((company) => company.companyNumber)).toEqual(before);
  });
});
