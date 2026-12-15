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
  onAddMember,
  onRemoveMember,
}) {
  const [nameInput, setNameInput] = useState('');
  const [error, setError] = useState('');

  const summaryById = new Map(memberSummaries.map((item) => [item.id, item]));
  const isAtMax = members.length >= MAX_MEMBERS;
  const needsMoreMembers = members.length < MIN_MEMBERS;

  function handleSubmit(event) {
    event.preventDefault();
    const validation = validateMemberName(nameInput, members);
    if (!validation.valid) {
      setError(validation.error);
      return;
    }

    onAddMember(validation.normalizedName);
    setNameInput('');
    setError('');
  }

  function handleRemove(member) {
    const summary = summaryById.get(member.id);
    if (summary && summary.paid > 0) {
      setError(
        `Cannot remove ${member.name} while they have expenses (${formatINR(
          summary.paid
        )}). Delete their expenses first.`
      );
      return;
    }
    setError('');
    onRemoveMember(member.id);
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
            disabled={isAtMax}
            maxLength={35}
          />
        </div>
        <button type="submit" className="btn btn-primary" disabled={isAtMax}>
          Add Member
        </button>
      </form>

      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}

      {needsMoreMembers && (
        <div className="notice-banner" role="status">
          <span>
            {members.length === 0
              ? `Add at least ${MIN_MEMBERS} members to begin tracking expenses.`
              : `Add 1 more member (minimum ${MIN_MEMBERS}) to unlock expense splitting.`}
          </span>
        </div>
      )}

      {members.length === 0 ? (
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
                <button
                  type="button"
                  className="icon-btn"
                  onClick={() => handleRemove(member)}
                  aria-label={`Remove ${member.name}`}
                  title={`Remove ${member.name}`}
                >
                  ×
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
