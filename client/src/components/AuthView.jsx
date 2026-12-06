import React from 'react';
import { Wallet, AlertCircle, Sun, Moon } from 'lucide-react';

export default function AuthView({
  themeMode,
  onToggleTheme,
  authMode,
  setAuthMode,
  authName,
  setAuthName,
  authEmail,
  setAuthEmail,
  authPassword,
  setAuthPassword,
  authError,
  setAuthError,
  authLoading,
  onSubmit,
  onFillDemo,
}) {
  return (
    <div className="auth-page">
      <div className="auth-top-toggle">
        <button
          type="button"
          onClick={onToggleTheme}
          className="icon-pill-btn"
          aria-label="Toggle dark or light mode"
        >
          {themeMode === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
          <span>{themeMode === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>
        </button>
      </div>

      <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
        <div
          className="logo-icon"
          style={{ margin: '0 auto 0.85rem', width: '48px', height: '48px', borderRadius: '12px' }}
        >
          <Wallet size={24} />
        </div>
        <h1 style={{ fontSize: '1.75rem', fontWeight: 700, letterSpacing: '-0.025em' }}>
          SplitEasy
        </h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', marginTop: '0.2rem' }}>
          Private group expenses &amp; settlement ledger
        </p>
      </div>

      <div className="auth-card">
        <div
          style={{
            display: 'flex',
            borderBottom: '1px solid var(--border-color)',
            marginBottom: '1.5rem',
          }}
        >
          <button
            type="button"
            onClick={() => {
              setAuthMode('login');
              setAuthError('');
            }}
            className={`tab-btn ${authMode === 'login' ? 'active' : ''}`}
            style={{ flex: 1 }}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setAuthMode('register');
              setAuthError('');
            }}
            className={`tab-btn ${authMode === 'register' ? 'active' : ''}`}
            style={{ flex: 1 }}
          >
            Create Account
          </button>
        </div>

        {authError && (
          <div className="alert-box">
            <AlertCircle size={16} color="var(--primary)" style={{ flexShrink: 0 }} />
            <div>{authError}</div>
          </div>
        )}

        <form onSubmit={onSubmit}>
          {authMode === 'register' && (
            <div className="form-group">
              <label className="form-label">Full Name</label>
              <input
                type="text"
                placeholder="e.g. Aryaa Bhadane"
                value={authName}
                onChange={(e) => setAuthName(e.target.value)}
                className="input-text"
                required
              />
            </div>
          )}

          <div className="form-group">
            <label className="form-label">Email Address</label>
            <input
              type="email"
              placeholder="name@example.com"
              value={authEmail}
              onChange={(e) => setAuthEmail(e.target.value)}
              className="input-text"
              required
            />
          </div>

          <div className="form-group" style={{ marginBottom: '1.35rem' }}>
            <label className="form-label">Password</label>
            <input
              type="password"
              placeholder="Minimum 6 characters"
              value={authPassword}
              onChange={(e) => setAuthPassword(e.target.value)}
              className="input-text"
              minLength={6}
              required
            />
          </div>

          <button
            type="submit"
            disabled={authLoading}
            className="btn-primary"
            style={{ width: '100%', padding: '0.75rem', fontSize: '0.92rem' }}
          >
            {authLoading
              ? 'Please wait...'
              : authMode === 'login'
              ? 'Sign In'
              : 'Create Account'}
          </button>
        </form>

        <div
          style={{
            marginTop: '1.5rem',
            borderTop: '1px solid var(--border-color)',
            paddingTop: '1rem',
            textAlign: 'center',
          }}
        >
          <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
            Quick Demo Pre-fill:
          </span>
          <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'center', marginTop: '0.55rem' }}>
            <button type="button" onClick={() => onFillDemo('aryaa')} className="btn-demo">
              Aryaa (User 1)
            </button>
            <button type="button" onClick={() => onFillDemo('bob')} className="btn-demo">
              Bob (User 2)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
