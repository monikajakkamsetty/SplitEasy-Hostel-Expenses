import { formatAmount } from '../utils/splitLogic';

export default function TotalsSummary({
  totalSpent,
  equalSharePerPerson,
  personCount,
  expenseCount,
  hasCustomSplits,
  currency,
}) {
  return (
    <section className="card" aria-labelledby="totals-heading">
      <div className="card-header">
        <div>
          <h2 id="totals-heading" className="card-title">
            Totals
          </h2>
          <p className="card-caption">
            Recalculated live from {expenseCount}{' '}
            {expenseCount === 1 ? 'expense' : 'expenses'}.
          </p>
        </div>
      </div>

      <div className="totals-grid">
        <div className="stat-tile primary">
          <div className="stat-label">Total Spent</div>
          <div className="stat-value tabular-nums">
            {formatAmount(totalSpent, currency)}
          </div>
          <div className="stat-sub">
            Across {personCount} {personCount === 1 ? 'person' : 'people'}
          </div>
        </div>

        <div className="stat-tile">
          <div className="stat-label">Equal Share / Person</div>
          <div className="stat-value tabular-nums">
            {formatAmount(equalSharePerPerson, currency)}
          </div>
          <div className="stat-sub">
            {hasCustomSplits
              ? 'Group avg · custom splits below'
              : personCount > 0
                ? `Total ÷ ${personCount}`
                : 'Add people to split'}
          </div>
        </div>
      </div>
    </section>
  );
}
