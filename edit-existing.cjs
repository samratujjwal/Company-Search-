const fs = require('fs');

function replaceOnce(path, oldText, newText) {
  const content = fs.readFileSync(path, 'utf8');
  const count = content.split(oldText).length - 1;
  if (count !== 1) {
    throw new Error(`${path}: expected 1 match, found ${count} for: ${oldText.slice(0, 80)}`);
  }
  fs.writeFileSync(path, content.replace(oldText, newText));
  console.log(`edited ${path}`);
}

replaceOnce(
  'src/search/searchCompanies.ts',
  `export function searchCompanies(companies: Company[], query: string): SearchOutcome {`,
  `function isSuggested(company: Company, queryWords: string[]): boolean {
  const words = [
    ...normalizeText(company.name).split(' '),
    ...(company.oldName !== null ? normalizeText(company.oldName).split(' ') : []),
  ].filter((word) => word !== '');
  return queryWords.some((queryWord) =>
    words.some((word) => editDistance(queryWord, word) <= 2),
  );
}

export function searchCompanies(companies: Company[], query: string): SearchOutcome {`,
);

replaceOnce(
  'src/search/searchCompanies.ts',
  `  const suggestions = companies
    .map((company) => suggestionFor(company, queryWords))`,
  `  const suggestions = companies
    .filter((company) => isSuggested(company, queryWords))
    .map((company) => suggestionFor(company, queryWords))`,
);

replaceOnce(
  'src/search/searchCompanies.test.ts',
  `  it('returns no results and up to five suggestions for gibberish', () => {
    const { results, suggestions } = searchCompanies(dummyCompanies, 'zzzzqq');
    expect(results).toEqual([]);
    expect(suggestions).toHaveLength(5);
  });`,
  `  it('returns no results and no suggestions for gibberish', () => {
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
  });`,
);

replaceOnce(
  'src/index.css',
  `.results-header {
  display: flex;
  align-items: baseline;
  font-size: 14px;
  color: var(--muted);
  margin: 0 0 var(--space-3);
}`,
  `.results-header {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  min-width: 0;
  font-size: 14px;
  color: var(--muted);
  margin: 0;
}

.header-suffix {
  min-width: 0;
  overflow-wrap: anywhere;
}`,
);

replaceOnce(
  'src/index.css',
  `.query-text {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}`,
  `.query-text {
  flex: 0 1 auto;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}`,
);

const newCss = `.search-hint {
  color: var(--muted);
  font-size: 14px;
  margin: var(--space-2) 0 0;
}

.filters {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: var(--space-4) var(--space-5);
  margin-bottom: var(--space-6);
}

.filter-group-status {
  flex: 1 1 300px;
  min-width: 0;
}

.filter-group-state {
  flex: 0 1 240px;
  min-width: 0;
}

.filter-label {
  display: block;
  font-size: 14px;
  font-weight: 600;
  margin-bottom: var(--space-2);
}

.chip-row {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
}

.chip {
  min-height: 44px;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  color: var(--ink);
  font-family: var(--sans);
  font-size: 14px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  padding: var(--space-2) var(--space-3);
  cursor: pointer;
}

.chip:hover {
  border-color: #cfc8b4;
}

.chip-selected {
  color: var(--accent);
  background: var(--accent-surface);
  border-color: var(--accent);
}

.chip:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}

.state-select {
  width: 100%;
  min-height: 44px;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  color: var(--ink);
  font-family: var(--sans);
  font-size: 15px;
  font-variant-numeric: tabular-nums;
  padding: var(--space-2) var(--space-3);
  cursor: pointer;
}

.state-select:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}

.secondary-button {
  min-height: 44px;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  color: var(--ink);
  font-family: var(--sans);
  font-size: 15px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  padding: var(--space-2) var(--space-4);
  cursor: pointer;
}

.secondary-button:hover:not(:disabled) {
  border-color: #cfc8b4;
  background: var(--paper);
}

.secondary-button:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}

.secondary-button:disabled {
  color: var(--muted);
  background: var(--paper);
  cursor: not-allowed;
}

.results-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2) var(--space-4);
}

.download-helper {
  color: var(--muted);
  font-size: 14px;
  margin: var(--space-2) 0 var(--space-3);
}

.show-more-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-3);
  margin-top: var(--space-4);
}

.show-more-count {
  color: var(--muted);
  font-size: 14px;
  font-variant-numeric: tabular-nums;
}

.no-results-filter-note {
  margin-top: var(--space-3);
}

.no-results-action {
  margin-top: var(--space-4);
}

`;

replaceOnce('src/index.css', '@media (max-width: 639px) {', `${newCss}@media (max-width: 639px) {`);

replaceOnce(
  'src/index.css',
  `  .company-meta {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}`,
  `  .company-meta {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .filter-group-state {
    flex-basis: 100%;
  }
}`,
);

replaceOnce(
  'src/index.css',
  `.no-results-hint {
  color: var(--muted);
  margin: 0;
}`,
  `.no-results-hint {
  color: var(--muted);
  margin: 0;
  overflow-wrap: anywhere;
}`,
);

console.log('all edits applied');
