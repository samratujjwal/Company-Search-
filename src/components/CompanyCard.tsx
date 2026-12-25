import { formatCapital, formatDate } from '../format';
import type { SearchResult } from '../search/searchCompanies';

const STATUS_CLASSES: Record<string, string> = {
  Active: 'status-active',
  'Strike Off': 'status-strike-off',
  'Under Liquidation': 'status-liquidation',
  Amalgamated: 'status-amalgamated',
};

export default function CompanyCard({ result }: { result: SearchResult }) {
  const { company, matchedOn } = result;
  const statusClass = STATUS_CLASSES[company.status] ?? 'status-unknown';

  return (
    <article className="company-card">
      <div className="company-card-header">
        <h2 className="company-name">{company.name}</h2>
        <span className={`status-pill ${statusClass}`}>
          <span className="status-dot" aria-hidden="true" />
          {company.status}
        </span>
      </div>
      {company.oldName !== null && (
        <p className="company-old-name">Formerly {company.oldName}</p>
      )}
      {matchedOn === 'oldName' && (
        <p className="match-badge">Matched former name</p>
      )}
      {matchedOn === 'companyNumber' && (
        <p className="match-badge">Matched company number</p>
      )}
      <dl className="company-meta">
        <div className="meta-item">
          <dt>Company number</dt>
          <dd className="meta-number">{company.companyNumber}</dd>
        </div>
        <div className="meta-item">
          <dt>State</dt>
          <dd>{company.state}</dd>
        </div>
        <div className="meta-item">
          <dt>Incorporated</dt>
          <dd className="meta-figures">{formatDate(company.incorporatedOn)}</dd>
        </div>
        <div className="meta-item">
          <dt>Paid-up capital</dt>
          <dd className="meta-figures">{formatCapital(company.paidUpCapitalInr)}</dd>
        </div>
      </dl>
    </article>
  );
}
