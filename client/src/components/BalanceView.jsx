import { formatAmount } from '../utils/splitLogic';
import { getAvatarColor, getInitials } from '../utils/avatar';

export default function BalanceView({
  balances,
  settlements,
  currency,
  hasCustomSplits,
}) {
  return (
    <section className="card" aria-labelledby="balance-heading">
      <div className="card-header">
        <div>
          <h2 id="balance-heading" className="card-title">
            Balance View
          </h2>
          <p className="card-caption">
            {hasCustomSplits
              ? 'Paid minus each person’s share across their expenses.'
              : 'Paid minus equal share for each person.'}
          </p>
        </div>
      </div>

      {balances.length === 0 ? (
        <p className="card-caption">Add people in Group Setup to see balances.</p>
      ) : (
        <div className="balance-list">
          {balances.map((item, index) => {
            let badgeText = 'Settled up';
            if (item.status === 'owed') {
              badgeText = `Is owed ${formatAmount(item.absBalance, currency)}`;
            } else if (item.status === 'owes') {
              badgeText = `Owes ${formatAmount(item.absBalance, currency)}`;
            }

            return (
              <div key={item.name} className="balance-row">
                <div className="balance-person">
                  <span
                    className="avatar-dot"
                    style={{ backgroundColor: getAvatarColor(index) }}
                    aria-hidden="true"
                  >
                    {getInitials(item.name)}
                  </span>
                  <div style={{ minWidth: 0 }}>
                    <div className="balance-person-name">{item.name}</div>
                    <div className="balance-meta tabular-nums">
                      Paid {formatAmount(item.paid, currency)} · Share{' '}
                      {formatAmount(item.share, currency)}
                    </div>
                  </div>
                </div>

                <span className={`balance-pill ${item.status} tabular-nums`}>
                  {badgeText}
                </span>
              </div>
            );
          })}
        </div>
      )}

      {settlements.length > 0 && (
        <div className="settlements-box">
          <div className="settlements-title">Suggested Settlements</div>
          {settlements.map((transfer) => (
            <div
              key={`${transfer.from}-${transfer.to}`}
              className="settlement-item"
            >
              <span>
                <strong>{transfer.from}</strong>
                <span className="settlement-arrow" aria-hidden="true">
                  →
                </span>
                <strong>{transfer.to}</strong>
              </span>
              <strong className="tabular-nums">
                {formatAmount(transfer.amount, currency)}
              </strong>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
