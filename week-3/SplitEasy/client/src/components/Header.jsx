export default function Header({ user, onLogout }) {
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
            <span className="brand-pill">Private Groups &amp; Auth</span>
          </div>
          <p className="brand-subtitle">
            Sign in to create expense groups and settle bills securely.
          </p>
        </div>
      </div>

      {user && (
        <div className="header-actions">
          <div className="user-pill" title={user.email}>
            <span className="user-avatar" aria-hidden="true">
              {user.name.trim().slice(0, 2).toUpperCase()}
            </span>
            <div className="user-meta">
              <span className="user-name">{user.name}</span>
              <span className="user-email">{user.email}</span>
            </div>
          </div>

          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onLogout}
          >
            Logout
          </button>
        </div>
      )}
    </header>
  );
}
