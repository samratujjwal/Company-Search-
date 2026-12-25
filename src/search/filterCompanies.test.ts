import { describe, expect, it } from 'vitest';
import { dummyCompanies } from '../data/dummyCompanies';
import { filterCompanies } from './filterCompanies';
import { searchCompanies } from './searchCompanies';

const browseResults = searchCompanies(dummyCompanies, '').results;

function names(
  results: ReturnType<typeof filterCompanies>,
): string[] {
  return results.map((result) => result.company.name);
}

describe('filterCompanies', () => {
  it('filters by state only', () => {
    const filtered = filterCompanies(browseResults, {
      state: 'Maharashtra',
      status: null,
    });
    expect(names(filtered)).toEqual([
      'Aaranya Agro Private Limited',
      'Aaranya Agrotech Private Limited',
    ]);
  });

  it('filters by status only', () => {
    const filtered = filterCompanies(browseResults, {
      state: null,
      status: 'Active',
    });
    expect(names(filtered)).toEqual([
      'Aaranya Agro Limited',
      'Aaranya Agro Private Limited',
      'Bluepeak Logistics LLP',
      'Himalayan Food Processing Industries Limited',
      'Kaveri Solar Energy Private Limited',
    ]);
  });

  it('filters by state and status together', () => {
    const filtered = filterCompanies(browseResults, {
      state: 'Maharashtra',
      status: 'Strike Off',
    });
    expect(names(filtered)).toEqual(['Aaranya Agrotech Private Limited']);
  });

  it('returns everything in the same order when neither filter is set', () => {
    const filtered = filterCompanies(browseResults, {
      state: null,
      status: null,
    });
    expect(filtered).toEqual(browseResults);
  });

  it('returns nothing when the combination matches no company', () => {
    const filtered = filterCompanies(browseResults, {
      state: 'Maharashtra',
      status: 'Amalgamated',
    });
    expect(filtered).toEqual([]);
  });

  it('preserves ranked order and matchedOn from search', () => {
    const ranked = searchCompanies(dummyCompanies, 'aaranya').results;
    const filtered = filterCompanies(ranked, { state: null, status: 'Active' });
    expect(names(filtered)).toEqual([
      'Aaranya Agro Limited',
      'Aaranya Agro Private Limited',
    ]);
    expect(filtered.every((result) => result.matchedOn === 'name')).toBe(true);
  });
});
