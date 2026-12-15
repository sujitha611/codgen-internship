import { formatINR } from '../utils/calculations';

function formatTimestamp(isoString) {
  if (!isoString) return '';
  try {
    return new Intl.DateTimeFormat('en-IN', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(isoString));
  } catch {
    return '';
  }
}

export default function ExpenseList({ expenses, members, onDeleteExpense }) {
  const memberNameById = new Map(members.map((member) => [member.id, member.name]));

  return (
    <section className="panel" aria-labelledby="expenses-heading">
      <div className="panel-header">
        <div>
          <h2 id="expenses-heading" className="panel-title">
            Expense History
          </h2>
          <p className="panel-subtitle">All recorded group payments.</p>
        </div>
        <span className="count-badge">{expenses.length}</span>
      </div>

      {expenses.length === 0 ? (
        <div className="empty-state">
          <p className="empty-state-title">No expenses yet</p>
          <p className="empty-state-copy">
            Added expenses will appear here with payer details and a quick delete option.
          </p>
        </div>
      ) : (
        <ul className="expense-list">
          {expenses.map((expense) => {
            const payerName = memberNameById.get(expense.paidBy) || 'Unknown';
            const timeLabel = formatTimestamp(expense.createdAt);

            return (
              <li key={expense.id} className="expense-item">
                <div className="expense-main">
                  <div className="expense-details">
                    <span className="expense-description">{expense.description}</span>
                    <span className="expense-meta">
                      Paid by <strong>{payerName}</strong>
                      {timeLabel ? ` · ${timeLabel}` : ''}
                    </span>
                  </div>
                  <div className="expense-actions">
                    <span className="expense-amount">{formatINR(expense.amount)}</span>
                    <button
                      type="button"
                      className="btn-delete"
                      onClick={() => onDeleteExpense(expense.id)}
                      aria-label={`Delete expense ${expense.description}`}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
