import { formatINR, formatSignedINR, MIN_MEMBERS } from '../utils/calculations';

export default function SettlementSummary({
  memberSummaries,
  receivers,
  payers,
  settlements,
  totalExpenses,
}) {
  const hasEnoughMembers = memberSummaries.length >= MIN_MEMBERS;

  return (
    <section className="panel" aria-labelledby="balances-heading">
      <div className="panel-header">
        <div>
          <h2 id="balances-heading" className="panel-title">
            Balances &amp; Settlement Plan
          </h2>
          <p className="panel-subtitle">
            Balance = Total Paid − Equal Share. See who receives and who pays.
          </p>
        </div>
      </div>

      {!hasEnoughMembers ? (
        <div className="empty-state">
          <p className="empty-state-title">Waiting for group members</p>
          <p className="empty-state-copy">
            Add at least {MIN_MEMBERS} members to calculate equal shares and balances.
          </p>
        </div>
      ) : (
        <div className="settlement-stack">
          <div className="balance-table-wrapper">
            <table className="balance-table">
              <thead>
                <tr>
                  <th>Member</th>
                  <th className="num-col">Paid</th>
                  <th className="num-col">Share</th>
                  <th className="num-col">Balance</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {memberSummaries.map((member) => (
                  <tr key={member.id} data-testid={`member-row-${member.name}`}>
                    <td className="member-col">{member.name}</td>
                    <td className="num-col">{formatINR(member.paid)}</td>
                    <td className="num-col">{formatINR(member.equalShare)}</td>
                    <td
                      className={`num-col balance-cell balance-${member.status}`}
                      data-testid={`balance-${member.name}`}
                    >
                      {formatSignedINR(member.balance)}
                    </td>
                    <td>
                      {member.status === 'receive' && (
                        <span className="status-pill status-receive">
                          Should receive {formatINR(member.balance)}
                        </span>
                      )}
                      {member.status === 'pay' && (
                        <span className="status-pill status-pay">
                          Should pay {formatINR(Math.abs(member.balance))}
                        </span>
                      )}
                      {member.status === 'settled' && (
                        <span className="status-pill status-settled">Settled</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="settlement-columns">
            <div className="subpanel">
              <h3 className="subpanel-title">Who Should Receive</h3>
              {receivers.length === 0 ? (
                <p className="subpanel-empty">No one is owed money right now.</p>
              ) : (
                <ul className="role-list">
                  {receivers.map((member) => (
                    <li key={member.id} className="role-item role-item-receive">
                      <span>{member.name}</span>
                      <strong>+{formatINR(member.balance)}</strong>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="subpanel">
              <h3 className="subpanel-title">Who Should Pay</h3>
              {payers.length === 0 ? (
                <p className="subpanel-empty">No one owes money right now.</p>
              ) : (
                <ul className="role-list">
                  {payers.map((member) => (
                    <li key={member.id} className="role-item role-item-pay">
                      <span>{member.name}</span>
                      <strong>{formatINR(Math.abs(member.balance))}</strong>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          <div className="subpanel">
            <h3 className="subpanel-title">Suggested Transfers</h3>
            {totalExpenses === 0 ? (
              <p className="subpanel-empty">
                Record expenses to see exact transfer instructions.
              </p>
            ) : settlements.length === 0 ? (
              <p className="subpanel-empty settled-banner">
                Everyone paid equally — no transfers needed!
              </p>
            ) : (
              <ul className="transfer-list">
                {settlements.map((item) => (
                  <li
                    key={`${item.fromId}-${item.toId}`}
                    className="transfer-item"
                    data-testid="settlement-transfer"
                  >
                    <div className="transfer-route">
                      <span className="transfer-from">{item.fromName}</span>{' '}
                      <span className="transfer-arrow" aria-label="pays">
                        →
                      </span>{' '}
                      <span className="transfer-to">{item.toName}</span>
                    </div>
                    <strong className="transfer-amount">{formatINR(item.amount)}</strong>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
