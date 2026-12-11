import { useState } from 'react';
import { Activity, ArrowRight, ClipboardCheck, Factory, ShieldCheck } from 'lucide-react';
import { api, message } from './api.js';
import { Brand, Field, Notice } from './ui.jsx';

export default function Login({ onLogin }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      const { data } = await api.post('/auth/login', Object.fromEntries(new FormData(event.currentTarget)));
      onLogin(data);
    } catch (error) { setError(message(error)); }
    finally { setBusy(false); }
  }
  return <div className="login-page">
    <main className="login">
      <section className="login-story">
        <Brand/>
        <div className="login-copy">
          <div className="login-symbol"><Factory size={34}/></div>
          <h1>Rejection Tracker</h1>
          <p>Record defects on the shop floor and review rejection trends across your production areas.</p>
          <ul><li><ClipboardCheck size={18}/> Structured production and defect entry</li><li><Activity size={18}/> Live reporting and Excel export</li></ul>
        </div>
      </section>
      <section className="login-panel" aria-labelledby="sign-in-heading">
        <form className="login-form" onSubmit={submit}>
          <div className="section-icon login-lock"><ShieldCheck size={21} aria-hidden="true"/></div>
          <div className="login-intro">
            <h2 id="sign-in-heading">Sign in</h2>
            <p>Use your assigned work account to access your portal.</p>
          </div>
          <Field label="Email address"><input name="email" type="email" placeholder="you@company.com" autoComplete="username" required/></Field>
          <Field label="Password"><input name="password" type="password" placeholder="Enter your password" autoComplete="current-password" required/></Field>
          {error && <Notice>{error}</Notice>}
          <button className="button primary w-full" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}<ArrowRight size={18} aria-hidden="true"/></button>
        </form>
      </section>
    </main>
    <footer className="login-footer">© {new Date().getFullYear()} Gencor Pacific</footer>
  </div>;
}
