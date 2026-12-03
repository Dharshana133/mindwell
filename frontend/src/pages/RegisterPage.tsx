import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Loader2, ShieldCheck } from 'lucide-react';
import { MindwellLogo } from '../components/MindwellLogo';
import { useAuth } from '../context/AuthContext';

export const RegisterPage: React.FC = () => {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!name.trim()) {
      setError('Please enter the name you would like Mindwell to greet you with.');
      return;
    }
    if (password.length < 8) {
      setError('Please choose a password of at least 8 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      await register(name.trim(), email.trim(), password);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create your account right now.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--mw-bg-main)] text-[var(--mw-text-primary)] flex flex-col justify-center px-6 py-12 relative overflow-hidden">
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 50% 15%, rgba(139, 207, 193, 0.1), transparent 48%)',
        }}
      />

      <div className="relative z-10 max-w-md w-full mx-auto">
        <div className="flex items-center justify-between mb-6">
          <Link to="/" aria-label="Mindwell home">
            <MindwellLogo size="md" showTagline />
          </Link>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs text-[var(--mw-text-secondary)] hover:text-[var(--mw-text-primary)] transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Home
          </Link>
        </div>

        <div className="mw-card rounded-3xl p-7">
          <h1 className="font-serif text-3xl font-semibold text-[var(--mw-text-primary)]">
            Create your space
          </h1>
          <p className="text-sm text-[var(--mw-text-secondary)] mt-1">
            A calm, personal place for everything you want to write down.
          </p>

          {error && (
            <div className="mt-4 p-3 rounded-2xl mw-surface text-sm text-[var(--mw-accent-rose)]">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
            <div>
              <label htmlFor="name" className="block text-xs font-medium text-[var(--mw-text-secondary)] mb-1">
                First name or nickname
              </label>
              <input
                id="name"
                type="text"
                autoComplete="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="How should we greet you?"
                className="w-full px-4 py-2 rounded-xl mw-input text-sm"
                required
              />
            </div>

            <div>
              <label htmlFor="email" className="block text-xs font-medium text-[var(--mw-text-secondary)] mb-1">
                Email
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full px-4 py-2 rounded-xl mw-input text-sm"
                required
              />
            </div>

            <div>
              <label htmlFor="password" className="block text-xs font-medium text-[var(--mw-text-secondary)] mb-1">
                Password
              </label>
              <input
                id="password"
                type="password"
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 8 characters"
                className="w-full px-4 py-2 rounded-xl mw-input text-sm"
                required
              />
            </div>

            <div>
              <label htmlFor="confirmPassword" className="block text-xs font-medium text-[var(--mw-text-secondary)] mb-1">
                Confirm password
              </label>
              <input
                id="confirmPassword"
                type="password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Repeat your password"
                className="w-full px-4 py-2 rounded-xl mw-input text-sm"
                required
              />
            </div>

            <div className="flex items-start gap-2.5 p-3 rounded-2xl mw-surface text-xs text-[var(--mw-accent-teal)]">
              <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                Your journal entries and letters belong solely to your account and are never scored or analyzed.
              </span>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full mt-2 py-2.5 rounded-full mw-btn-primary text-sm font-semibold hover:opacity-95 disabled:opacity-60 transition flex items-center justify-center gap-2 cursor-pointer"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              {submitting ? 'Setting up your space...' : 'Create space'}
            </button>
          </form>

          <p className="mt-5 text-center text-sm text-[var(--mw-text-secondary)]">
            Already have a space?{' '}
            <Link to="/login" className="text-[var(--mw-accent-primary)] font-medium hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};
