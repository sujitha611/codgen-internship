import { useState } from 'react';
import {
  formatINR,
  MAX_MEMBERS,
  MIN_MEMBERS,
  validateMemberName,
} from '../utils/calculations';

function getInitials(name) {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export default function MemberManager({
  members,
  memberSummaries,
  isLoading,
  onAddMember,
  onRemoveMember,
}) {
  const [nameInput, setNameInput] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmRemoveId, setConfirmRemoveId] = useState(null);
  const [removingId, setRemovingId] = useState(null);

  const summaryById = new Map(memberSummaries.map((item) => [item.id, item]));
  const isAtMax = members.length >= MAX_MEMBERS;
  const needsMoreMembers = members.length < MIN_MEMBERS;

  async function handleSubmit(event) {
    event.preventDefault();
    const validation = validateMemberName(nameInput, members);
    if (!validation.valid) {
      setError(validation.error);
      return;
    }

    setIsSubmitting(true);
    setError('');
    try {
      await onAddMember(validation.normalizedName);
      setNameInput('');
    } catch (err) {
      setError(err.message || 'Failed to add member.');
    } finally {
      setIsSubmitting(false);
    }
  }

  async function executeRemove(memberId) {
    setRemovingId(memberId);
    setError('');
    try {
      await onRemoveMember(memberId);
      setConfirmRemoveId(null);
    } catch (err) {
      setError(err.message || 'Failed to remove member.');
    } finally {
      setRemovingId(null);
    }
  }

  function handleRemoveClick(member) {
    const summary = summaryById.get(member.id);
    if (summary && summary.paid > 0 && confirmRemoveId !== member.id) {
      setConfirmRemoveId(member.id);
      setError('');
      return;
    }
    executeRemove(member.id);
  }

  return (
    <section className="panel" aria-labelledby="members-heading">
      <div className="panel-header">
        <div>
          <h2 id="members-heading" className="panel-title">
            Group Members
          </h2>
          <p className="panel-subtitle">
            Add {MIN_MEMBERS} to {MAX_MEMBERS} people sharing expenses.
          </p>
        </div>
        <span className="count-badge">
          {members.length}/{MAX_MEMBERS}
        </span>
      </div>

      <form className="inline-form" onSubmit={handleSubmit} noValidate>
        <div className="input-group">
          <label htmlFor="member-name-input" className="sr-only">
            Member name
          </label>
          <input
            id="member-name-input"
            type="text"
            className={`text-input ${error ? 'input-error' : ''}`}
            placeholder={
              isAtMax ? 'Maximum 6 members reached' : 'Enter member name (e.g., Aman)'
            }
            value={nameInput}
            onChange={(e) => {
              setNameInput(e.target.value);
              if (error) setError('');
            }}
            disabled={isAtMax || isSubmitting || isLoading}
            maxLength={35}
          />
        </div>
        <button
          type="submit"
          className="btn btn-primary"
          disabled={isAtMax || isSubmitting || isLoading}
        >
          {isSubmitting ? 'Adding...' : 'Add Member'}
        </button>
      </form>

      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}

      {!isLoading && needsMoreMembers && (
        <div className="notice-banner" role="status">
          <span>
            {members.length === 0
              ? `Add at least ${MIN_MEMBERS} members to begin tracking expenses.`
              : `Add 1 more member (minimum ${MIN_MEMBERS}) to unlock expense splitting.`}
          </span>
        </div>
      )}

      {isLoading ? (
        <div className="empty-state">
          <p className="empty-state-title">Loading members...</p>
          <p className="empty-state-copy">Fetching group data from backend.</p>
        </div>
      ) : members.length === 0 ? (
        <div className="empty-state">
          <p className="empty-state-title">No members added yet</p>
          <p className="empty-state-copy">
            Start by adding your group members (e.g., Aman, Riya, Karan).
          </p>
        </div>
      ) : (
        <ul className="member-list">
          {members.map((member) => {
            const summary = summaryById.get(member.id);
            const paid = summary ? summary.paid : 0;
            const isConfirming = confirmRemoveId === member.id;
            const isRemoving = removingId === member.id;

            return (
              <li key={member.id} className="member-chip">
                <div className="member-info">
                  <span className="avatar" aria-hidden="true">
                    {getInitials(member.name)}
                  </span>
                  <div className="member-text">
                    <span className="member-name">{member.name}</span>
                    <span className="member-paid">Paid {formatINR(paid)}</span>
                  </div>
                </div>

                {isConfirming ? (
                  <div className="member-confirm-actions">
                    <button
                      type="button"
                      className="btn-delete"
                      onClick={() => executeRemove(member.id)}
                      disabled={isRemoving}
                      title="Delete member and their expenses"
                    >
                      {isRemoving ? '...' : 'Confirm'}
                    </button>
                    <button
                      type="button"
                      className="btn-cancel-sm"
                      onClick={() => setConfirmRemoveId(null)}
                      disabled={isRemoving}
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    className="icon-btn"
                    onClick={() => handleRemoveClick(member)}
                    aria-label={`Remove ${member.name}`}
                    title={
                      paid > 0
                        ? `Remove ${member.name} and delete their expenses`
                        : `Remove ${member.name}`
                    }
                    disabled={isRemoving}
                  >
                    ×
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
