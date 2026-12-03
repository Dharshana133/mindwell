import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { MindwellLogo } from '../components/MindwellLogo';
import { useAuth } from '../context/AuthContext';

export const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname || '/dashboard';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!email.trim() || !password) {
      setError('Please enter both your email and password.');
      return;
    }

    setSubmitting(true);
    try {
      await login(email.trim(), password);
      navigate(from, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in. Please check your details.');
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
            'radial-gradient(circle at 50% 15%, rgba(184, 160, 245, 0.12), transparent 48%)',
        }}
      />

      <div className="relative z-10 max-w-md w-full mx-auto">
        <div className="flex items-center justify-between mb-8">
          <Link to="/" aria-label="Mindwell home">
            <MindwellLogo size="md" showTagline />
          </Link>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs text-[#B5B2C5] hover:text-[#F5F2FA] transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Home
          </Link>
        </div>

        <div className="mw-card rounded-3xl p-8">
          <h1 className="font-serif text-3xl font-semibold text-[#F5F2FA]">Welcome back</h1>
          <p className="text-sm text-[#B5B2C5] mt-1.5">
            Step back into your quiet space whenever you are ready.
          </p>

          {error && (
            <div className="mt-5 p-3.5 rounded-2xl bg-[#E4A6C8]/12 border border-[#E4A6C8]/30 text-sm text-[#E4A6C8]">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label htmlFor="email" className="block text-xs font-medium text-[#B5B2C5] mb-1.5">
                Email
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full px-4 py-2.5 rounded-xl bg-[var(--mw-bg-surface)] border border-[#B8A0F5]/20 text-sm text-[#F5F2FA] placeholder:text-[#84819B] focus:outline-none focus:border-[#B8A0F5]"
                required
              />
            </div>

            <div>
              <label htmlFor="password" className="block text-xs font-medium text-[#B5B2C5] mb-1.5">
                Password
              </label>
              <input
                id="password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Your password"
                className="w-full px-4 py-2.5 rounded-xl bg-[var(--mw-bg-surface)] border border-[#B8A0F5]/20 text-sm text-[#F5F2FA] placeholder:text-[#84819B] focus:outline-none focus:border-[#B8A0F5]"
                required
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full mt-2 py-3 rounded-full bg-gradient-to-r from-[#B8A0F5] to-[#E4A6C8] text-[#10111F] text-sm font-semibold hover:opacity-95 disabled:opacity-60 transition flex items-center justify-center gap-2 cursor-pointer"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              {submitting ? 'Opening your space...' : 'Sign in'}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-[#B5B2C5]">
            New to Mindwell?{' '}
            <Link to="/register" className="text-[#B8A0F5] font-medium hover:underline">
              Create your space
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};
