import { useState } from 'react';
import { MIN_MEMBERS, validateExpenseInput } from '../utils/calculations';

function getTodayDateString() {
  return new Date().toISOString().slice(0, 10);
}

export default function ExpenseForm({ members, isLoading, onAddExpense }) {
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [paidBy, setPaidBy] = useState('');
  const [date, setDate] = useState(getTodayDateString);
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isGroupReady = members.length >= MIN_MEMBERS;
  const effectivePaidBy = members.some((m) => m.id === paidBy)
    ? paidBy
    : members[0]?.id || '';

  async function handleSubmit(event) {
    event.preventDefault();

    const validation = validateExpenseInput({
      description,
      amount,
      paidBy: effectivePaidBy,
      members,
    });

    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }

    setIsSubmitting(true);
    setErrors({});
    try {
      await onAddExpense({
        description: validation.normalizedDescription,
        amount: validation.parsedAmount,
        paidBy: effectivePaidBy,
        date,
      });
      setDescription('');
      setAmount('');
      setDate(getTodayDateString());
    } catch (err) {
      setErrors({ general: err.message || 'Failed to save expense.' });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className="panel" aria-labelledby="add-expense-heading">
      <div className="panel-header">
        <div>
          <h2 id="add-expense-heading" className="panel-title">
            Add Expense
          </h2>
          <p className="panel-subtitle">
            Record who paid and SplitEasy splits it equally across the group.
          </p>
        </div>
      </div>

      {!isLoading && !isGroupReady && (
        <div className="notice-banner" role="status">
          Add at least {MIN_MEMBERS} members in Group Members before adding expenses.
        </div>
      )}

      <form className="expense-form" onSubmit={handleSubmit} noValidate>
        <div className="form-field">
          <label htmlFor="expense-description" className="field-label">
            Description
          </label>
          <input
            id="expense-description"
            type="text"
            className={`text-input ${errors.description ? 'input-error' : ''}`}
            placeholder="e.g., Dinner at Mainland China"
            value={description}
            onChange={(e) => {
              setDescription(e.target.value);
              if (errors.description)
                setErrors((prev) => ({ ...prev, description: '' }));
            }}
            disabled={!isGroupReady || isSubmitting || isLoading}
            maxLength={80}
          />
          {errors.description && <p className="form-error">{errors.description}</p>}
        </div>

        <div className="form-row-two">
          <div className="form-field">
            <label htmlFor="expense-amount" className="field-label">
              Amount (₹)
            </label>
            <input
              id="expense-amount"
              type="number"
              inputMode="decimal"
              step="0.01"
              min="0.01"
              className={`text-input ${errors.amount ? 'input-error' : ''}`}
              placeholder="0"
              value={amount}
              onChange={(e) => {
                setAmount(e.target.value);
                if (errors.amount) setErrors((prev) => ({ ...prev, amount: '' }));
              }}
              disabled={!isGroupReady || isSubmitting || isLoading}
            />
            {errors.amount && <p className="form-error">{errors.amount}</p>}
          </div>

          <div className="form-field">
            <label htmlFor="expense-paid-by" className="field-label">
              Paid By
            </label>
            <select
              id="expense-paid-by"
              className={`select-input ${errors.paidBy ? 'input-error' : ''}`}
              value={effectivePaidBy}
              onChange={(e) => {
                setPaidBy(e.target.value);
                if (errors.paidBy) setErrors((prev) => ({ ...prev, paidBy: '' }));
              }}
              disabled={!isGroupReady || isSubmitting || isLoading}
            >
              {members.length === 0 ? (
                <option value="">No members yet</option>
              ) : (
                members.map((member) => (
                  <option key={member.id} value={member.id}>
                    {member.name}
                  </option>
                ))
              )}
            </select>
            {errors.paidBy && <p className="form-error">{errors.paidBy}</p>}
          </div>
        </div>

        <div className="form-field">
          <label htmlFor="expense-date" className="field-label">
            Date
          </label>
          <input
            id="expense-date"
            type="date"
            className="text-input"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            disabled={!isGroupReady || isSubmitting || isLoading}
          />
        </div>

        {errors.general && (
          <p className="form-error" role="alert">
            {errors.general}
          </p>
        )}

        <button
          type="submit"
          className="btn btn-primary btn-full"
          disabled={!isGroupReady || isSubmitting || isLoading}
        >
          {isSubmitting ? 'Saving Expense...' : 'Add Expense'}
        </button>
      </form>
    </section>
  );
}
