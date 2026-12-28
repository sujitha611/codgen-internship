import { formatINR, MIN_MEMBERS } from '../utils/calculations';

export default function SummaryCards({
  totalExpenses,
  equalShare,
  memberCount,
  expenseCount,
  settlementsCount,
}) {
  const isGroupReady = memberCount >= MIN_MEMBERS;

  let statusTitle = 'Add Members';
  let statusHint = `Need at least ${MIN_MEMBERS} members`;

  if (isGroupReady && expenseCount === 0) {
    statusTitle = 'Ready to Split';
    statusHint = 'Add your first expense below';
  } else if (isGroupReady && settlementsCount === 0) {
    statusTitle = 'All Settled';
    statusHint = 'Everyone has paid their fair share';
  } else if (isGroupReady && settlementsCount > 0) {
    statusTitle = `${settlementsCount} ${settlementsCount === 1 ? 'Transfer' : 'Transfers'}`;
    statusHint = 'Needed to settle all balances';
  }

  return (
    <section className="summary-grid" aria-label="Expense overview">
      <article className="stat-card stat-card-primary">
        <span className="stat-label">Total Expenses</span>
        <strong className="stat-value" data-testid="total-expenses">
          {formatINR(totalExpenses)}
        </strong>
        <span className="stat-meta">
          {expenseCount} {expenseCount === 1 ? 'expense' : 'expenses'} recorded
        </span>
      </article>

      <article className="stat-card">
        <span className="stat-label">Equal Share / Person</span>
        <strong className="stat-value" data-testid="equal-share">
          {isGroupReady ? formatINR(equalShare) : '—'}
        </strong>
        <span className="stat-meta">
          {isGroupReady
            ? `Split equally across ${memberCount} members`
            : `Requires ${MIN_MEMBERS}–6 members`}
        </span>
      </article>

      <article className="stat-card">
        <span className="stat-label">Settlement Status</span>
        <strong className="stat-value stat-value-text" data-testid="settlement-status">
          {statusTitle}
        </strong>
        <span className="stat-meta">{statusHint}</span>
      </article>
    </section>
  );
}
