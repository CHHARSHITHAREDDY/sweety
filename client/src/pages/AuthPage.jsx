import { useState } from 'react';
import {
  Droplet,
  Eye,
  EyeOff,
  AlertCircle,
  ShieldCheck,
  BarChart3,
  Clock,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function AuthPage() {
  const { login, register } = useAuth();
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [topError, setTopError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function switchMode(nextMode) {
    setMode(nextMode);
    setFieldErrors({});
    setTopError('');
  }

  function fillDemo() {
    setMode('login');
    setEmail('demo@sweety.app');
    setPassword('Sweety@123');
    setFieldErrors({});
    setTopError('');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setTopError('');
    const errors = {};

    if (mode === 'register' && !name.trim()) {
      errors.name = 'Please enter your name.';
    }
    if (!email.trim()) {
      errors.email = 'Please enter your email address.';
    }
    if (!password) {
      errors.password = 'Please enter your password.';
    } else if (mode === 'register' && password.length < 6) {
      errors.password = 'Password must be at least 6 characters.';
    }

    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSubmitting(true);
    try {
      if (mode === 'register') {
        await register({ name: name.trim(), email: email.trim(), password });
      } else {
        await login({ email: email.trim(), password });
      }
    } catch (err) {
      if (err.errors) setFieldErrors(err.errors);
      setTopError(err.message || 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="auth-page">
      <section className="auth-hero">
        <div className="auth-hero-brand">
          <span className="brand-mark">
            <Droplet size={20} strokeWidth={2.4} />
          </span>
          <span>Sweety</span>
        </div>

        <div>
          <h1>Track your daily glucose with clarity.</h1>
          <p>
            Log up to 4 daily readings in seconds, spot patterns over time, and review
            clear daily, month-to-date, and monthly summaries.
          </p>

          <div className="auth-features">
            <div className="auth-feature">
              <Clock size={18} />
              <span>4 structured daily slots: fasting to post-dinner</span>
            </div>
            <div className="auth-feature">
              <BarChart3 size={18} />
              <span>Instant daily, month-to-date, and monthly reports with charts</span>
            </div>
            <div className="auth-feature">
              <ShieldCheck size={18} />
              <span>Private by default with hashed passwords and per-user isolation</span>
            </div>
          </div>
        </div>

        <div style={{ fontSize: '0.82rem', color: 'rgba(255,255,255,0.72)' }}>
          Sweety · Blood Glucose Tracker
        </div>
      </section>

      <section className="auth-panel">
        <div className="auth-card">
          <div style={{ marginBottom: 20 }}>
            <h2 style={{ margin: '0 0 6px', fontSize: '1.45rem', letterSpacing: '-0.02em' }}>
              {mode === 'login' ? 'Welcome back' : 'Create your account'}
            </h2>
            <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.92rem' }}>
              {mode === 'login'
                ? 'Sign in to view and record your glucose readings.'
                : 'Start tracking your daily readings in under a minute.'}
            </p>
          </div>

          <div className="auth-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              className={`auth-tab ${mode === 'login' ? 'active' : ''}`}
              onClick={() => switchMode('login')}
            >
              Log in
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'register'}
              className={`auth-tab ${mode === 'register' ? 'active' : ''}`}
              onClick={() => switchMode('register')}
            >
              Sign up
            </button>
          </div>

          {topError && (
            <div className="alert alert-error" role="alert">
              <AlertCircle size={17} style={{ flexShrink: 0, marginTop: 1 }} />
              <span>{topError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate>
            {mode === 'register' && (
              <div className="form-group">
                <label htmlFor="auth-name" className="form-label">
                  Full name
                </label>
                <input
                  id="auth-name"
                  type="text"
                  autoComplete="name"
                  placeholder="e.g. Aarav Sharma"
                  className={`form-input ${fieldErrors.name ? 'has-error' : ''}`}
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    setFieldErrors((prev) => ({ ...prev, name: undefined }));
                  }}
                />
                {fieldErrors.name && <span className="form-error">{fieldErrors.name}</span>}
              </div>
            )}

            <div className="form-group">
              <label htmlFor="auth-email" className="form-label">
                Email address
              </label>
              <input
                id="auth-email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                className={`form-input ${fieldErrors.email ? 'has-error' : ''}`}
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setFieldErrors((prev) => ({ ...prev, email: undefined }));
                }}
              />
              {fieldErrors.email && <span className="form-error">{fieldErrors.email}</span>}
            </div>

            <div className="form-group">
              <label htmlFor="auth-password" className="form-label">
                Password
              </label>
              <div className="password-wrapper">
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  placeholder={mode === 'register' ? 'At least 6 characters' : 'Enter your password'}
                  className={`form-input ${fieldErrors.password ? 'has-error' : ''}`}
                  style={{ paddingRight: 40 }}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setFieldErrors((prev) => ({ ...prev, password: undefined }));
                  }}
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
              {fieldErrors.password && <span className="form-error">{fieldErrors.password}</span>}
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              style={{ width: '100%', padding: '11px 16px', marginTop: 4 }}
              disabled={submitting}
            >
              {submitting
                ? mode === 'login'
                  ? 'Logging in...'
                  : 'Creating account...'
                : mode === 'login'
                  ? 'Log in'
                  : 'Create account'}
            </button>
          </form>

          {mode === 'login' && (
            <div className="demo-box">
              <div>
                <div style={{ fontWeight: 600, color: 'var(--text)', marginBottom: 2 }}>
                  Demo account
                </div>
                <div>
                  <code>demo@sweety.app</code> / <code>Sweety@123</code>
                </div>
              </div>
              <button type="button" className="btn btn-secondary btn-sm" onClick={fillDemo}>
                Fill
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
