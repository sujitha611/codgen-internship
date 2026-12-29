import { useState } from 'react';
import { loginUser, registerUser } from '../utils/api';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function AuthPage({ noticeMessage, onAuthSuccess }) {
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isRegister = mode === 'register';

  function switchMode(nextMode) {
    setMode(nextMode);
    setError('');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');

    const trimmedEmail = email.trim().toLowerCase();
    const trimmedName = name.trim().replace(/\s+/g, ' ');

    if (isRegister && !trimmedName) {
      setError('Please enter your name.');
      return;
    }
    if (!trimmedEmail || !EMAIL_REGEX.test(trimmedEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!password) {
      setError('Please enter your password.');
      return;
    }
    if (isRegister && password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setIsSubmitting(true);
    try {
      const result = isRegister
        ? await registerUser({ name: trimmedName, email: trimmedEmail, password })
        : await loginUser({ email: trimmedEmail, password });
      onAuthSuccess(result);
    } catch (err) {
      setError(err.message || 'Authentication failed.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className="auth-wrapper" aria-labelledby="auth-heading">
      <div className="panel auth-card">
        <div className="auth-tabs" role="tablist" aria-label="Authentication mode">
          <button
            type="button"
            role="tab"
            aria-selected={!isRegister}
            className={`auth-tab ${!isRegister ? 'auth-tab-active' : ''}`}
            onClick={() => switchMode('login')}
            disabled={isSubmitting}
          >
            Login
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={isRegister}
            className={`auth-tab ${isRegister ? 'auth-tab-active' : ''}`}
            onClick={() => switchMode('register')}
            disabled={isSubmitting}
          >
            Register
          </button>
        </div>

        <div className="auth-header">
          <h2 id="auth-heading" className="panel-title">
            {isRegister ? 'Create your SplitEasy account' : 'Welcome back'}
          </h2>
          <p className="panel-subtitle">
            {isRegister
              ? 'Sign up to manage your own private expense groups.'
              : 'Log in to access your groups and shared expenses.'}
          </p>
        </div>

        {noticeMessage && (
          <div className="notice-banner" role="status">
            {noticeMessage}
          </div>
        )}

        <form className="expense-form" onSubmit={handleSubmit} noValidate>
          {isRegister && (
            <div className="form-field">
              <label htmlFor="auth-name" className="field-label">
                Full Name
              </label>
              <input
                id="auth-name"
                type="text"
                className="text-input"
                placeholder="e.g., Aman Sharma"
                value={name}
                onChange={(e) => setName(e.target.value)}
                disabled={isSubmitting}
                maxLength={50}
              />
            </div>
          )}

          <div className="form-field">
            <label htmlFor="auth-email" className="field-label">
              Email Address
            </label>
            <input
              id="auth-email"
              type="email"
              className="text-input"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={isSubmitting}
              autoComplete="email"
            />
          </div>

          <div className="form-field">
            <label htmlFor="auth-password" className="field-label">
              Password
            </label>
            <input
              id="auth-password"
              type="password"
              className="text-input"
              placeholder={isRegister ? 'At least 6 characters' : 'Enter password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={isSubmitting}
              autoComplete={isRegister ? 'new-password' : 'current-password'}
            />
          </div>

          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}

          <button
            type="submit"
            className="btn btn-primary btn-full"
            disabled={isSubmitting}
          >
            {isSubmitting
              ? isRegister
                ? 'Creating Account...'
                : 'Logging In...'
              : isRegister
              ? 'Create Account'
              : 'Login'}
          </button>
        </form>
      </div>
    </section>
  );
}
