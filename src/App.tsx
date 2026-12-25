import { useEffect, useRef, useState } from 'react';
import CompanyCard from './components/CompanyCard';
import { buildCsv } from './csv';
import { dummyCompanies } from './data/dummyCompanies';
import { filterCompanies } from './search/filterCompanies';
import { normalizeText } from './search/normalize';
import { searchCompanies } from './search/searchCompanies';

const PAGE_SIZE = 50;

interface FilterOption {
  value: string;
  count: number;
}

function countOptions(values: string[]): FilterOption[] {
  const counts = new Map<string, number>();
  for (const value of values) {
    counts.set(value, (counts.get(value) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([value, count]) => ({ value, count }))
    .sort((a, b) => a.value.localeCompare(b.value));
}

const statusOptions = countOptions(dummyCompanies.map((company) => company.status));
const stateOptions = countOptions(dummyCompanies.map((company) => company.state));

function initialParam(name: string): string | null {
  return new URLSearchParams(window.location.search).get(name);
}

function validOption(value: string | null, options: FilterOption[]): string | null {
  if (value !== null && options.some((option) => option.value === value)) {
    return value;
  }
  return null;
}

export default function App() {
  const [query, setQuery] = useState(() => initialParam('q') ?? '');
  const [stateFilter, setStateFilter] = useState<string | null>(() =>
    validOption(initialParam('state'), stateOptions),
  );
  const [statusFilter, setStatusFilter] = useState<string | null>(() =>
    validOption(initialParam('status'), statusOptions),
  );
  const [shown, setShown] = useState({ key: '', count: PAGE_SIZE });
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (window.matchMedia('(pointer: fine) and (min-width: 768px)').matches) {
      inputRef.current?.focus();
    }
  }, []);

  useEffect(() => {
    const params = new URLSearchParams();
    if (query !== '') params.set('q', query);
    if (stateFilter !== null) params.set('state', stateFilter);
    if (statusFilter !== null) params.set('status', statusFilter);
    const search = params.toString();
    const url = `${window.location.pathname}${search === '' ? '' : `?${search}`}${window.location.hash}`;
    window.history.replaceState(null, '', url);
  }, [query, stateFilter, statusFilter]);

  const trimmedQuery = query.trim();
  const isSearching = normalizeText(query) !== '';
  const showPunctuationHint = !isSearching && trimmedQuery !== '';
  const { results: unfilteredResults, suggestions } = searchCompanies(
    dummyCompanies,
    isSearching ? query : '',
  );
  const results = filterCompanies(unfilteredResults, {
    state: stateFilter,
    status: statusFilter,
  });
  const filtersActive = stateFilter !== null || statusFilter !== null;
  const filterDescription = [stateFilter, statusFilter]
    .filter((value): value is string => value !== null)
    .join(' · ');
  const filtersNarrowedToNone = filtersActive && unfilteredResults.length > 0;
  const shownKey = JSON.stringify([query, stateFilter, statusFilter]);
  if (shown.key !== shownKey) {
    setShown({ key: shownKey, count: PAGE_SIZE });
  }
  const visibleCount = shown.key === shownKey ? shown.count : PAGE_SIZE;
  const visibleResults = results.slice(0, visibleCount);

  function clearQuery() {
    setQuery('');
    inputRef.current?.focus();
  }

  function clearFilters() {
    setStateFilter(null);
    setStatusFilter(null);
  }

  function selectSuggestion(name: string) {
    setQuery(name);
    clearFilters();
  }

  function downloadCsv() {
    const blob = new Blob([buildCsv(results.map((result) => result.company))], {
      type: 'text/csv;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'company-search-results.csv';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="page">
      <header className="top-bar">
        <div className="top-bar-inner">
          <span className="wordmark">FileSure</span>
          <span className="top-bar-section">Company Search</span>
        </div>
      </header>
      <main className="content">
        <h1 className="page-heading">Find a company</h1>
        <p className="page-intro">
          Search by company name, former name or company number — spelling
          mistakes are okay.
        </p>
        <div className="search-field">
          <label className="search-label" htmlFor="company-search">
            Search companies
          </label>
          <div className="search-box">
            <svg
              className="search-icon"
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <circle cx="11" cy="11" r="7" />
              <line x1="16.5" y1="16.5" x2="21" y2="21" />
            </svg>
            <input
              ref={inputRef}
              id="company-search"
              className="search-input"
              type="text"
              value={query}
              placeholder="Try a name, former name or company number"
              autoComplete="off"
              aria-describedby={showPunctuationHint ? 'search-hint' : undefined}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Escape' && query !== '') {
                  event.preventDefault();
                  clearQuery();
                }
              }}
            />
            {query !== '' && (
              <button
                type="button"
                className="clear-button"
                aria-label="Clear search"
                onClick={clearQuery}
              >
                ×
              </button>
            )}
          </div>
          {showPunctuationHint && (
            <p className="search-hint" id="search-hint">
              Type a company name, former name or company number
            </p>
          )}
        </div>
        <div className="filters">
          <div className="filter-group filter-group-status">
            <span className="filter-label" id="status-filter-label">
              Status
            </span>
            <div
              className="chip-row"
              role="group"
              aria-labelledby="status-filter-label"
            >
              <button
                type="button"
                className={
                  statusFilter === null ? 'chip chip-selected' : 'chip'
                }
                aria-pressed={statusFilter === null}
                onClick={() => setStatusFilter(null)}
              >
                All ({dummyCompanies.length})
              </button>
              {statusOptions.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  className={
                    statusFilter === option.value ? 'chip chip-selected' : 'chip'
                  }
                  aria-pressed={statusFilter === option.value}
                  onClick={() => setStatusFilter(option.value)}
                >
                  {option.value} ({option.count})
                </button>
              ))}
            </div>
          </div>
          <div className="filter-group filter-group-state">
            <label className="filter-label" htmlFor="state-filter">
              State
            </label>
            <select
              id="state-filter"
              className="state-select"
              value={stateFilter ?? ''}
              onChange={(event) =>
                setStateFilter(event.target.value === '' ? null : event.target.value)
              }
            >
              <option value="">All states</option>
              {stateOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.value} ({option.count})
                </option>
              ))}
            </select>
          </div>
          {filtersActive && (
            <button
              type="button"
              className="secondary-button"
              onClick={clearFilters}
            >
              Clear filters
            </button>
          )}
        </div>
        <div className="results-row">
          <p className="results-header" aria-live="polite">
            {isSearching ? (
              <>
                <span>
                  {results.length} {results.length === 1 ? 'result' : 'results'}{' '}
                  for &lsquo;
                </span>
                <span className="query-text">{trimmedQuery}</span>
                <span className="header-suffix">
                  &rsquo;
                  {filterDescription !== '' && ` · ${filterDescription}`}
                </span>
              </>
            ) : filtersActive ? (
              <span className="header-suffix">
                {results.length}{' '}
                {results.length === 1 ? 'company' : 'companies'} ·{' '}
                {filterDescription}
              </span>
            ) : (
              <>
                <span>All companies</span>
                <span className="results-count">
                  {results.length}{' '}
                  {results.length === 1 ? 'company' : 'companies'}
                </span>
              </>
            )}
          </p>
          <button
            type="button"
            className="secondary-button"
            disabled={results.length === 0}
            onClick={downloadCsv}
          >
            Download CSV ({results.length})
          </button>
        </div>
        <p className="download-helper">
          Downloads the companies matching your search and filters.
        </p>
        {results.length > 0 ? (
          <>
            <ul className="results-list">
              {visibleResults.map((result) => (
                <li key={result.company.companyNumber}>
                  <CompanyCard result={result} />
                </li>
              ))}
            </ul>
            {results.length > visibleCount && (
              <div className="show-more-row">
                <button
                  type="button"
                  className="secondary-button"
                  onClick={() =>
                    setShown({ key: shownKey, count: visibleCount + PAGE_SIZE })
                  }
                >
                  Show more
                </button>
                <span className="show-more-count">
                  Showing {visibleResults.length} of {results.length}
                </span>
              </div>
            )}
          </>
        ) : (
          <section className="no-results">
            {filtersNarrowedToNone ? (
              <>
                <h2 className="no-results-heading">
                  No results with these filters
                </h2>
                <p className="no-results-hint">
                  {isSearching ? (
                    <>
                      {unfilteredResults.length}{' '}
                      {unfilteredResults.length === 1 ? 'result' : 'results'}{' '}
                      for &lsquo;{trimmedQuery}&rsquo; before filters (
                      {filterDescription}). Clear the filters to see them.
                    </>
                  ) : (
                    <>
                      No companies match {filterDescription}. Clear the filters
                      to see all companies.
                    </>
                  )}
                </p>
                <button
                  type="button"
                  className="secondary-button no-results-action"
                  onClick={clearFilters}
                >
                  Clear filters
                </button>
              </>
            ) : (
              <>
                <h2 className="no-results-heading">
                  <span>No company matches &lsquo;</span>
                  <span className="query-text">{trimmedQuery}</span>
                  <span>&rsquo;</span>
                </h2>
                {suggestions.length > 0 && (
                  <div className="suggestions">
                    <p className="suggestions-label">Did you mean:</p>
                    <ul className="suggestions-list">
                      {suggestions.map((suggestion) => (
                        <li key={suggestion.company.companyNumber}>
                          <button
                            type="button"
                            className="suggestion-button"
                            onClick={() =>
                              selectSuggestion(suggestion.company.name)
                            }
                          >
                            {suggestion.company.name}
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                <p className="no-results-hint">
                  Check the spelling, or try the former name or the company
                  number.
                </p>
                {filtersActive && (
                  <>
                    <p className="no-results-hint no-results-filter-note">
                      Your filters ({filterDescription}) are also active.
                    </p>
                    <button
                      type="button"
                      className="secondary-button no-results-action"
                      onClick={clearFilters}
                    >
                      Clear filters
                    </button>
                  </>
                )}
              </>
            )}
          </section>
        )}
      </main>
    </div>
  );
}
