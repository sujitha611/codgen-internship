import { useState } from 'react';
import { formatINR, validateExpenseInput } from '../utils/calculations';

function formatExpenseDate(isoString) {
  if (!isoString) return '';
  try {
    return new Intl.DateTimeFormat('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(new Date(isoString));
  } catch {
    return '';
  }
}

function toInputDate(isoString) {
  if (!isoString) return new Date().toISOString().slice(0, 10);
  try {
    return new Date(isoString).toISOString().slice(0, 10);
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

export default function ExpenseList({
  expenses,
  members,
  isLoading,
  onUpdateExpense,
  onDeleteExpense,
}) {
  const memberNameById = new Map(members.map((member) => [member.id, member.name]));

  const [editingId, setEditingId] = useState(null);
  const [editDescription, setEditDescription] = useState('');
  const [editAmount, setEditAmount] = useState('');
  const [editPaidBy, setEditPaidBy] = useState('');
  const [editDate, setEditDate] = useState('');
  const [editError, setEditError] = useState('');
  const [busyId, setBusyId] = useState(null);

  function startEdit(expense) {
    setEditingId(expense.id);
    setEditDescription(expense.description);
    setEditAmount(String(expense.amount));
    setEditPaidBy(expense.paidBy);
    setEditDate(toInputDate(expense.date || expense.createdAt));
    setEditError('');
  }

  function cancelEdit() {
    setEditingId(null);
    setEditError('');
  }

  async function saveEdit(event, expenseId) {
    event.preventDefault();
    const validation = validateExpenseInput({
      description: editDescription,
      amount: editAmount,
      paidBy: editPaidBy,
      members,
    });

    if (!validation.valid) {
      const firstErr =
        validation.errors.description ||
        validation.errors.amount ||
        validation.errors.paidBy ||
        validation.errors.general ||
        'Invalid expense details.';
      setEditError(firstErr);
      return;
    }

    setBusyId(expenseId);
    setEditError('');
    try {
      await onUpdateExpense(expenseId, {
        description: validation.normalizedDescription,
        amount: validation.parsedAmount,
        paidBy: editPaidBy,
        date: editDate,
      });
      setEditingId(null);
    } catch (err) {
      setEditError(err.message || 'Failed to update expense.');
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(expenseId) {
    setBusyId(expenseId);
    try {
      await onDeleteExpense(expenseId);
    } finally {
      setBusyId(null);
    }
  }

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

      {isLoading ? (
        <div className="empty-state">
          <p className="empty-state-title">Loading expenses...</p>
          <p className="empty-state-copy">Syncing expenses from MongoDB.</p>
        </div>
      ) : expenses.length === 0 ? (
        <div className="empty-state">
          <p className="empty-state-title">No expenses yet</p>
          <p className="empty-state-copy">
            Added expenses will appear here with payer details, edit, and delete controls.
          </p>
        </div>
      ) : (
        <ul className="expense-list">
          {expenses.map((expense) => {
            const payerName =
              memberNameById.get(expense.paidBy) || expense.paidByName || 'Unknown';
            const dateLabel = formatExpenseDate(expense.date || expense.createdAt);
            const isEditing = editingId === expense.id;
            const isBusy = busyId === expense.id;

            return (
              <li key={expense.id} className="expense-item">
                {isEditing ? (
                  <form
                    className="expense-edit-form"
                    onSubmit={(e) => saveEdit(e, expense.id)}
                    noValidate
                  >
                    <div className="form-row-two">
                      <input
                        type="text"
                        className="text-input"
                        value={editDescription}
                        onChange={(e) => setEditDescription(e.target.value)}
                        aria-label="Edit description"
                        maxLength={80}
                        disabled={isBusy}
                      />
                      <input
                        type="number"
                        step="0.01"
                        min="0.01"
                        className="text-input"
                        value={editAmount}
                        onChange={(e) => setEditAmount(e.target.value)}
                        aria-label="Edit amount"
                        disabled={isBusy}
                      />
                    </div>
                    <div className="form-row-two">
                      <select
                        className="select-input"
                        value={editPaidBy}
                        onChange={(e) => setEditPaidBy(e.target.value)}
                        aria-label="Edit payer"
                        disabled={isBusy}
                      >
                        {members.map((member) => (
                          <option key={member.id} value={member.id}>
                            {member.name}
                          </option>
                        ))}
                      </select>
                      <input
                        type="date"
                        className="text-input"
                        value={editDate}
                        onChange={(e) => setEditDate(e.target.value)}
                        aria-label="Edit date"
                        disabled={isBusy}
                      />
                    </div>
                    {editError && <p className="form-error">{editError}</p>}
                    <div className="expense-edit-actions">
                      <button
                        type="submit"
                        className="btn btn-primary btn-sm"
                        disabled={isBusy}
                      >
                        {isBusy ? 'Saving...' : 'Save'}
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={cancelEdit}
                        disabled={isBusy}
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="expense-main">
                    <div className="expense-details">
                      <span className="expense-description">{expense.description}</span>
                      <span className="expense-meta">
                        Paid by <strong>{payerName}</strong>
                        {dateLabel ? ` · ${dateLabel}` : ''}
                      </span>
                    </div>
                    <div className="expense-actions">
                      <span className="expense-amount">{formatINR(expense.amount)}</span>
                      <button
                        type="button"
                        className="btn-edit"
                        onClick={() => startEdit(expense)}
                        aria-label={`Edit expense ${expense.description}`}
                        disabled={isBusy}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="btn-delete"
                        onClick={() => handleDelete(expense.id)}
                        aria-label={`Delete expense ${expense.description}`}
                        disabled={isBusy}
                      >
                        {isBusy ? '...' : 'Delete'}
                      </button>
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
