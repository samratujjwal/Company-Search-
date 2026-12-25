import type { Company } from '../data/company';
import { normalizeText } from './normalize';

export interface SearchResult {
  company: Company;
  score: number;
  matchedOn: 'name' | 'oldName' | 'companyNumber' | null;
}

export interface SearchOutcome {
  results: SearchResult[];
  suggestions: SearchResult[];
}

interface FieldScores {
  exact: number;
  starts: number;
  wordPrefix: number;
  contains: number;
  fuzzy: number;
  merged: number;
}

const EXACT_NUMBER_SCORE = 1000;
const PREFIX_NUMBER_SCORE = 900;
const CONTAINS_NUMBER_SCORE = 850;

const NAME_SCORES: FieldScores = {
  exact: 800,
  starts: 700,
  wordPrefix: 600,
  contains: 500,
  fuzzy: 400,
  merged: 300,
};

const OLD_NAME_SCORES: FieldScores = {
  exact: 790,
  starts: 690,
  wordPrefix: 590,
  contains: 490,
  fuzzy: 390,
  merged: 290,
};

function editDistance(a: string, b: string): number {
  let previous = Array.from({ length: b.length + 1 }, (_, index) => index);
  for (let i = 1; i <= a.length; i += 1) {
    const current = [i];
    for (let j = 1; j <= b.length; j += 1) {
      const substitution = previous[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1);
      current[j] = Math.min(previous[j] + 1, current[j - 1] + 1, substitution);
    }
    previous = current;
  }
  return previous[b.length];
}

function maxEditDistance(word: string): number {
  if (word.length <= 3) return 0;
  if (word.length <= 6) return 1;
  return 2;
}

function wordMatchesFuzzy(queryWord: string, fieldWord: string): boolean {
  if (fieldWord.startsWith(queryWord)) return true;
  const allowed = maxEditDistance(queryWord);
  if (allowed === 0) return false;
  if (Math.abs(queryWord.length - fieldWord.length) > allowed) return false;
  return editDistance(queryWord, fieldWord) <= allowed;
}

function everyWordMatches(
  queryWords: string[],
  fieldWords: string[],
  matches: (queryWord: string, fieldWord: string) => boolean,
): boolean {
  return queryWords.every((queryWord) =>
    fieldWords.some((fieldWord) => matches(queryWord, fieldWord)),
  );
}

function fieldScore(
  field: string,
  query: string,
  queryWords: string[],
  mergedQuery: string,
  scores: FieldScores,
): number | null {
  if (field === query) return scores.exact;
  if (field.startsWith(query)) return scores.starts;
  const fieldWords = field.split(' ');
  if (everyWordMatches(queryWords, fieldWords, (q, f) => f.startsWith(q))) {
    return scores.wordPrefix;
  }
  if (field.includes(query)) return scores.contains;
  if (everyWordMatches(queryWords, fieldWords, wordMatchesFuzzy)) {
    return scores.fuzzy;
  }
  if (mergedQuery.length >= 4 && field.replace(/ /g, '').includes(mergedQuery)) {
    return scores.merged;
  }
  return null;
}

function numberScore(company: Company, queryNumber: string | null): number | null {
  if (queryNumber === null) return null;
  const companyNumber = company.companyNumber.toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (companyNumber === queryNumber) return EXACT_NUMBER_SCORE;
  if (companyNumber.startsWith(queryNumber)) return PREFIX_NUMBER_SCORE;
  if (queryNumber.length >= 4 && companyNumber.includes(queryNumber)) {
    return CONTAINS_NUMBER_SCORE;
  }
  return null;
}

function compareText(a: string, b: string): number {
  if (a < b) return -1;
  if (a > b) return 1;
  return 0;
}

function compareResults(a: SearchResult, b: SearchResult): number {
  return (
    b.score - a.score ||
    compareText(a.company.name, b.company.name) ||
    compareText(a.company.companyNumber, b.company.companyNumber)
  );
}

function matchCompany(
  company: Company,
  query: string,
  queryWords: string[],
  mergedQuery: string,
  queryNumber: string | null,
): SearchResult | null {
  const candidates: SearchResult[] = [];
  const byNumber = numberScore(company, queryNumber);
  if (byNumber !== null) {
    candidates.push({ company, score: byNumber, matchedOn: 'companyNumber' });
  }
  const byName = fieldScore(normalizeText(company.name), query, queryWords, mergedQuery, NAME_SCORES);
  if (byName !== null) {
    candidates.push({ company, score: byName, matchedOn: 'name' });
  }
  if (company.oldName !== null) {
    const byOldName = fieldScore(
      normalizeText(company.oldName),
      query,
      queryWords,
      mergedQuery,
      OLD_NAME_SCORES,
    );
    if (byOldName !== null) {
      candidates.push({ company, score: byOldName, matchedOn: 'oldName' });
    }
  }
  if (candidates.length === 0) return null;
  candidates.sort((a, b) => b.score - a.score);
  return candidates[0];
}

function fieldDistance(field: string, queryWords: string[]): number {
  const fieldWords = field.split(' ');
  return queryWords.reduce(
    (sum, queryWord) =>
      sum + Math.min(...fieldWords.map((fieldWord) => editDistance(queryWord, fieldWord))),
    0,
  );
}

function suggestionFor(company: Company, queryWords: string[]): SearchResult {
  const nameDistance = fieldDistance(normalizeText(company.name), queryWords);
  if (company.oldName !== null) {
    const oldNameDistance = fieldDistance(normalizeText(company.oldName), queryWords);
    if (oldNameDistance < nameDistance) {
      return { company, score: -oldNameDistance, matchedOn: 'oldName' };
    }
  }
  return { company, score: -nameDistance, matchedOn: 'name' };
}

function isSuggested(company: Company, queryWords: string[]): boolean {
  const words = [
    ...normalizeText(company.name).split(' '),
    ...(company.oldName !== null ? normalizeText(company.oldName).split(' ') : []),
  ].filter((word) => word !== '');
  return queryWords.some((queryWord) =>
    words.some((word) => editDistance(queryWord, word) <= 2),
  );
}

export function searchCompanies(companies: Company[], query: string): SearchOutcome {
  const normalizedQuery = normalizeText(query);
  if (normalizedQuery === '') {
    const results = companies
      .map((company): SearchResult => ({ company, score: 0, matchedOn: null }))
      .sort(compareResults);
    return { results, suggestions: [] };
  }
  const queryWords = normalizedQuery.split(' ');
  const mergedQuery = queryWords.join('');
  const trimmedQuery = query.trim();
  const alphanumeric = trimmedQuery.replace(/[^a-zA-Z0-9]/g, '');
  const queryNumber =
    !/\s/.test(trimmedQuery) &&
    alphanumeric.length >= 2 &&
    /[0-9]/.test(alphanumeric)
      ? alphanumeric.toUpperCase()
      : null;
  const results = companies
    .map((company) => matchCompany(company, normalizedQuery, queryWords, mergedQuery, queryNumber))
    .filter((result): result is SearchResult => result !== null)
    .sort(compareResults);
  if (results.length > 0) return { results, suggestions: [] };
  const suggestions = companies
    .filter((company) => isSuggested(company, queryWords))
    .map((company) => suggestionFor(company, queryWords))
    .sort(compareResults)
    .slice(0, 5);
  return { results, suggestions };
}
