import type { SearchResult } from './searchCompanies';

export interface CompanyFilters {
  state: string | null;
  status: string | null;
}

export function filterCompanies(
  results: SearchResult[],
  filters: CompanyFilters,
): SearchResult[] {
  return results.filter(
    (result) =>
      (filters.state === null || result.company.state === filters.state) &&
      (filters.status === null || result.company.status === filters.status),
  );
}
