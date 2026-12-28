import { useState } from 'react';
import { MAX_MEMBERS } from '../utils/calculations';

export default function Header({
  memberCount,
  expenseCount,
  isBusy,
  onResetAll,
}) {
  const [confirmingReset, setConfirmingReset] = useState(false);
  const hasData = memberCount > 0 || expenseCount > 0;

  async function handleResetClick() {
    if (!confirmingReset) {
      setConfirmingReset(true);
      return;
    }
    await onResetAll();
    setConfirmingReset(false);
  }

  return (
    <header className="app-header">
      <div className="brand-group">
        <div className="brand-logo" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
            <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
          </svg>
        </div>
        <div>
          <div className="brand-title-row">
            <h1 className="brand-title">SplitEasy</h1>
            <span className="brand-pill">Group Expense Splitter</span>
          </div>
          <p className="brand-subtitle">
            Track shared bills, split equally, and persist everything in MongoDB Atlas.
          </p>
        </div>
      </div>

      <div className="header-actions">
        <div className="member-meter" aria-label={`Group size ${memberCount} of ${MAX_MEMBERS}`}>
          <span className="member-meter-dot" data-ready={memberCount >= 2} />
          <span>
            {memberCount} / {MAX_MEMBERS} members
          </span>
        </div>

        {hasData && (
          <div className="reset-controls">
            {confirmingReset ? (
              <>
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  onClick={handleResetClick}
                  disabled={isBusy}
                >
                  {isBusy ? 'Resetting...' : 'Confirm Reset'}
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setConfirmingReset(false)}
                  disabled={isBusy}
                >
                  Cancel
                </button>
              </>
            ) : (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={handleResetClick}
                disabled={isBusy}
              >
                Reset All
              </button>
            )}
          </div>
        )}
      </div>
    </header>
  );
}
