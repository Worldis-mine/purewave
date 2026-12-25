import { AlertCircle, Droplets, Lock, Mail, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { Navigate } from 'react-router-dom';

import { useAuth } from '../context/AuthContext';

export function LoginPage() {
  const { isAdmin, isConfigured, authError, login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (isAdmin) {
    return <Navigate to="/" replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Enter your admin email and password.');
      return;
    }
    setSubmitting(true);
    try {
      await login(email, password);
    } catch (err) {
      setError(err?.message || 'Sign in failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const displayError = error || authError;

  return (
    <div className="flex min-h-screen bg-slate-50">
      <div className="hidden w-1/2 flex-col justify-between bg-gradient-to-br from-slate-900 via-sky-950 to-cyan-900 p-12 text-white lg:flex">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-sky-400 to-cyan-300 text-slate-950">
            <Droplets className="h-6 w-6" />
          </div>
          <div>
            <p className="text-2xl font-extrabold tracking-tight">
              PureWave<span className="text-cyan-400">.</span>
            </p>
            <p className="text-xs uppercase tracking-widest text-sky-200">
              Admin Operations Console
            </p>
          </div>
        </div>

        <div className="max-w-md space-y-4">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold text-cyan-200">
            <ShieldCheck className="h-4 w-4" />
            Role-Verified Access Only
          </div>
          <h1 className="text-4xl font-extrabold leading-tight tracking-tight">
            Monitor orders, dealers &amp; service live.
          </h1>
          <p className="text-sm leading-relaxed text-sky-100/80">
            Connected directly to the shared Firebase Firestore backend. Customer
            and dealer orders stream in real time without refreshing the browser.
          </p>
        </div>

        <p className="text-xs text-sky-200/60">
          PureWave · Saidapet, Chennai · Water Purifier E-Commerce Ecosystem
        </p>
      </div>

      <div className="flex flex-1 items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          <div className="mb-6 flex items-center gap-3 lg:hidden">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-600 text-white">
              <Droplets className="h-5 w-5" />
            </div>
            <p className="text-xl font-extrabold text-slate-900">
              PureWave<span className="text-cyan-500">.</span> Admin
            </p>
          </div>

          <h2 className="text-2xl font-bold text-slate-900">Admin Sign In</h2>
          <p className="mt-1 text-sm text-slate-500">
            Sign in with your Firestore account assigned{' '}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs font-semibold text-slate-700">
              role: &quot;admin&quot;
            </code>
          </p>

          {!isConfigured ? (
            <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
              Missing Firebase variables in <code>admin/.env</code>. Copy{' '}
              <code>admin/.env.example</code> and restart Vite.
            </div>
          ) : null}

          {displayError ? (
            <div className="mt-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{displayError}</span>
            </div>
          ) : null}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Admin Email
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@purewave.in"
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2.5 pl-10 pr-4 text-sm text-slate-900 outline-none transition focus:border-sky-500 focus:bg-white focus:ring-2 focus:ring-sky-500/20"
                  required
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2.5 pl-10 pr-4 text-sm text-slate-900 outline-none transition focus:border-sky-500 focus:bg-white focus:ring-2 focus:ring-sky-500/20"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={!isConfigured || submitting}
              className="flex w-full items-center justify-center rounded-xl bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? 'Verifying...' : 'Sign In to Dashboard'}
            </button>
          </form>

          <p className="mt-6 text-center text-xs text-slate-400">
            Customers and Dealers cannot sign in here.
          </p>
        </div>
      </div>
    </div>
  );
}
