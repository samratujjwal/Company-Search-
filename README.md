# FileSure Company Search

A search page over 600 Indian companies. It finds the right company even when the name is typed differently from how it is registered.

Live: https://company-search-sandy.vercel.app/

Built as a take-home project for FileSure.

## What it does

- Search by company name, former name or company number, with spelling-mistake tolerance
- Near-twin companies are distinguishable on the card itself: company number, state, incorporation date, paid-up capital, status
- Filter by status and state, with counts
- Clear no-results state with "did you mean" suggestions
- Download the companies matching the current search and filters as CSV
- Shareable URL: search and filters live in the query string
- Works on mobile and desktop

## How search works

- Normalisation first: case, punctuation, extra spaces and abbreviations (Pvt = Private, Ltd = Limited) are treated as equivalent
- Ranking tiers, in order: exact company number, exact name, exact former name, starts-with, word-prefix, contains, fuzzy (edit distance), merged words
- Company number search works from the first 2 characters (prefix); partial numbers rank below exact
- Edit distance is hand-written; no fuzzy-search library, because 600 rows do not need one and every line stays explainable
- Suggestions appear only when a query word is genuinely close to a company word, never arbitrary

## Design decisions

- No backend: 600 rows search instantly in the browser, with the CSV loaded at runtime from public/companies.csv
- Registry-style design for CAs and lawyers: warm paper background, serif headings, restrained colour, status pills in muted colours
- A "Matched former name" badge explains why a result appeared when the searched name is not the current name
- Download exports the current search and filter result; with nothing applied, it exports the full list
- Dummy data was used during development; the real CSV was plugged in at the end without code changes

## Tech

Vite, React, TypeScript, plain CSS. Vitest for tests. No search library, no CSS framework.

## Run locally

```
npm install
npm run dev
npm test
npm run build
```

## Data

The app loads public/companies.csv at runtime. Expected columns: company_number, name, old_name, state, status, incorporated, paid_up_capital_inr. Common header aliases (cin, company_name, former_name) are also accepted. Replace the file to search a different list; no code change is needed.

## Project structure

```
src/
  App.tsx                  page state, search and filter wiring, URL sync
  main.tsx                 entry point
  index.css                all styles
  format.ts                Indian capital and date formatting
  csv.ts                   CSV parsing and CSV download building
  components/
    CompanyCard.tsx        one company result card
  data/
    company.ts             Company type
    dummyCompanies.ts      dummy rows used in development and tests
    loadCompanies.ts       loads and cleans public/companies.csv at runtime
  search/
    normalize.ts           query and name normalisation
    searchCompanies.ts     ranking tiers, edit distance, suggestions
    filterCompanies.ts     status and state filtering
```

Tests sit next to the code they cover: csv.test.ts, data/loadCompanies.test.ts, search/filterCompanies.test.ts and search/searchCompanies.test.ts (43 tests).

## Limitations and next steps

- Normalisation is ASCII-only
- Search runs over the full list on every keystroke; fine at 600 rows, would need an index at a much larger scale
- Results render 50 at a time with "Show more"
- Static CSV data; a real deployment would read from an API

## AI assistance

Built with AI assistance, phase by phase. The full unedited AI conversations are in the ai-chats folder.
