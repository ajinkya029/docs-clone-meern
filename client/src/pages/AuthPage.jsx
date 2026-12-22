import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FileText, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

export default function AuthPage({ mode }) {
  const isRegister = mode === 'register';
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const update = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (isRegister) await register(form);
      else await login(form.email, form.password);
      navigate('/');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="blob blob-1" />
      <div className="blob blob-2" />
      <div className="blob blob-3" />

      <div className="auth-card">
        <div className="brand-mark"><FileText size={22} /></div>
        <h1>{isRegister ? 'Create your account' : 'Welcome back'}</h1>
        <p className="muted">
          {isRegister ? 'Start writing and collaborating in seconds.' : 'Sign in to pick up where you left off.'}
        </p>

        <form onSubmit={submit} className="stack">
          {isRegister && (
            <label className="field">
              <span>Full name</span>
              <input className="input" value={form.name} onChange={update('name')} placeholder="Ada Lovelace" required />
            </label>
          )}
          <label className="field">
            <span>Email</span>
            <input className="input" type="email" value={form.email} onChange={update('email')} placeholder="you@example.com" required />
          </label>
          <label className="field">
            <span>Password</span>
            <input className="input" type="password" value={form.password} onChange={update('password')} placeholder={isRegister ? 'At least 6 characters' : '••••••••'} required />
          </label>

          {error && <div className="banner error">{error}</div>}

          <button className="btn btn-primary btn-block" disabled={busy}>
            {busy ? 'Please wait…' : isRegister ? 'Create account' : 'Sign in'}
          </button>
        </form>

        <p className="muted center-text">
          {isRegister ? 'Already have an account? ' : 'New here? '}
          <Link to={isRegister ? '/login' : '/register'} className="link">
            {isRegister ? 'Sign in' : 'Create an account'}
          </Link>
        </p>

        {!isRegister && (
          <div className="demo-hint">
            <Sparkles size={15} />
            <span>Demo: <code>alice@example.com</code> / <code>password123</code></span>
          </div>
        )}
      </div>
    </div>
  );
}
