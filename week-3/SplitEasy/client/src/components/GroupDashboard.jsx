import { useState } from 'react';
import {
  MAX_MEMBERS,
  MIN_MEMBERS,
  validateMemberName,
} from '../utils/calculations';

export default function GroupDashboard({
  groups,
  isLoading,
  onCreateGroup,
  onOpenGroup,
  onDeleteGroup,
}) {
  const [groupName, setGroupName] = useState('');
  const [memberInput, setMemberInput] = useState('');
  const [draftMembers, setDraftMembers] = useState([]);
  const [formError, setFormError] = useState('');
  const [memberError, setMemberError] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  function handleAddDraftMember() {
    const validation = validateMemberName(memberInput, draftMembers);
    if (!validation.valid) {
      setMemberError(validation.error);
      return;
    }
    setDraftMembers((prev) => [...prev, validation.normalizedName]);
    setMemberInput('');
    setMemberError('');
    setFormError('');
  }

  function handleMemberKeyDown(event) {
    if (event.key === 'Enter') {
      event.preventDefault();
      handleAddDraftMember();
    }
  }

  function handleRemoveDraftMember(nameToRemove) {
    setDraftMembers((prev) => prev.filter((name) => name !== nameToRemove));
    setMemberError('');
  }

  async function handleCreateSubmit(event) {
    event.preventDefault();
    const trimmedGroup = groupName.trim().replace(/\s+/g, ' ');
    if (!trimmedGroup) {
      setFormError('Please enter a group name.');
      return;
    }
    if (draftMembers.length < MIN_MEMBERS || draftMembers.length > MAX_MEMBERS) {
      setFormError(
        `Add between ${MIN_MEMBERS} and ${MAX_MEMBERS} members to create a group.`
      );
      return;
    }

    setIsCreating(true);
    setFormError('');
    try {
      await onCreateGroup({ name: trimmedGroup, members: draftMembers });
      setGroupName('');
      setMemberInput('');
      setDraftMembers([]);
    } catch (err) {
      setFormError(err.message || 'Failed to create group.');
    } finally {
      setIsCreating(false);
    }
  }

  async function handleConfirmDelete(groupId) {
    setDeletingId(groupId);
    try {
      await onDeleteGroup(groupId);
      setConfirmDeleteId(null);
    } finally {
      setDeletingId(null);
    }
  }

  const isAtMaxMembers = draftMembers.length >= MAX_MEMBERS;

  return (
    <main className="dashboard-grid">
      <div className="dashboard-column">
        <section className="panel" aria-labelledby="create-group-heading">
          <div className="panel-header">
            <div>
              <h2 id="create-group-heading" className="panel-title">
                Create New Group
              </h2>
              <p className="panel-subtitle">
                Name your group and add {MIN_MEMBERS} to {MAX_MEMBERS} members.
              </p>
            </div>
            <span className="count-badge">
              {draftMembers.length}/{MAX_MEMBERS}
            </span>
          </div>

          <form className="expense-form" onSubmit={handleCreateSubmit} noValidate>
            <div className="form-field">
              <label htmlFor="group-name-input" className="field-label">
                Group Name
              </label>
              <input
                id="group-name-input"
                type="text"
                className="text-input"
                placeholder="e.g., Goa Weekend Trip"
                value={groupName}
                onChange={(e) => {
                  setGroupName(e.target.value);
                  if (formError) setFormError('');
                }}
                disabled={isCreating}
                maxLength={60}
              />
            </div>

            <div className="form-field">
              <label htmlFor="group-member-input" className="field-label">
                Add Members ({MIN_MEMBERS}–{MAX_MEMBERS})
              </label>
              <div className="inline-form">
                <div className="input-group">
                  <input
                    id="group-member-input"
                    type="text"
                    className={`text-input ${memberError ? 'input-error' : ''}`}
                    placeholder={
                      isAtMaxMembers
                        ? 'Maximum 6 members reached'
                        : 'Enter member name (e.g., Aman)'
                    }
                    value={memberInput}
                    onChange={(e) => {
                      setMemberInput(e.target.value);
                      if (memberError) setMemberError('');
                    }}
                    onKeyDown={handleMemberKeyDown}
                    disabled={isCreating || isAtMaxMembers}
                    maxLength={35}
                  />
                </div>
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={handleAddDraftMember}
                  disabled={isCreating || isAtMaxMembers}
                >
                  Add Member
                </button>
              </div>
              {memberError && (
                <p className="form-error" role="alert">
                  {memberError}
                </p>
              )}
            </div>

            {draftMembers.length > 0 && (
              <ul className="draft-chip-list">
                {draftMembers.map((name) => (
                  <li key={name} className="draft-chip">
                    <span>{name}</span>
                    <button
                      type="button"
                      className="icon-btn"
                      onClick={() => handleRemoveDraftMember(name)}
                      aria-label={`Remove ${name}`}
                      disabled={isCreating}
                    >
                      ×
                    </button>
                  </li>
                ))}
              </ul>
            )}

            {formError && (
              <p className="form-error" role="alert">
                {formError}
              </p>
            )}

            <button
              type="submit"
              className="btn btn-primary btn-full"
              disabled={isCreating}
            >
              {isCreating ? 'Creating Group...' : 'Create Group'}
            </button>
          </form>
        </section>
      </div>

      <div className="dashboard-column">
        <section className="panel" aria-labelledby="groups-list-heading">
          <div className="panel-header">
            <div>
              <h2 id="groups-list-heading" className="panel-title">
                Your Groups
              </h2>
              <p className="panel-subtitle">
                Only groups owned by your account are shown here.
              </p>
            </div>
            <span className="count-badge">{groups.length}</span>
          </div>

          {isLoading ? (
            <div className="empty-state">
              <p className="empty-state-title">Loading your groups...</p>
              <p className="empty-state-copy">Fetching data from MongoDB Atlas.</p>
            </div>
          ) : groups.length === 0 ? (
            <div className="empty-state">
              <p className="empty-state-title">No groups yet</p>
              <p className="empty-state-copy">
                Create your first group on the left to start tracking shared expenses.
              </p>
            </div>
          ) : (
            <ul className="group-list">
              {groups.map((group) => {
                const isConfirming = confirmDeleteId === group.id;
                const isDeleting = deletingId === group.id;

                return (
                  <li key={group.id} className="group-card">
                    <div className="group-card-top">
                      <div>
                        <h3 className="group-card-title">{group.name}</h3>
                        <p className="group-card-meta">
                          {group.members.length} members:{' '}
                          {group.members.join(', ')}
                        </p>
                      </div>
                    </div>

                    <div className="group-card-actions">
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => onOpenGroup(group)}
                        disabled={isDeleting}
                      >
                        Open Group
                      </button>

                      {isConfirming ? (
                        <div className="member-confirm-actions">
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            onClick={() => handleConfirmDelete(group.id)}
                            disabled={isDeleting}
                          >
                            {isDeleting ? 'Deleting...' : 'Confirm Delete'}
                          </button>
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            onClick={() => setConfirmDeleteId(null)}
                            disabled={isDeleting}
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          className="btn-delete"
                          onClick={() => setConfirmDeleteId(group.id)}
                          disabled={isDeleting}
                        >
                          Delete Group
                        </button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
}
