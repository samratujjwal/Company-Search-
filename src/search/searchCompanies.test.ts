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

  it('finds a company by exact number ignoring case, spaces and hyphens', () => {
    const { results } = searchCompanies(dummyCompanies, 'u63000-dl2020 llp000004');
    expect(results[0].company.name).toBe('Bluepeak Logistics LLP');
    expect(results[0].matchedOn).toBe('companyNumber');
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
